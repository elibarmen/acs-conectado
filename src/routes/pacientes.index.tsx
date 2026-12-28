import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Search, ChevronRight, AlertTriangle, UserPlus, FileSpreadsheet } from "lucide-react";
import { PecImportModal } from "@/components/PecImportModal";
import {
  afastamentoConsultaStatus,
  allCategories,
  isChild024,
  isGestante40Mais,
  isRN,
  ageLabel,
  ativos,
  computeAlerts,
  gestWeeks,
  groupLabel,
  hasGroup,
  matchPatientQuery,
  useAcs,
  visibleGroups,
  type GroupKey,
} from "@/lib/acs";

export const Route = createFileRoute("/pacientes/")({
  validateSearch: (s: Record<string, unknown>): { cat?: string | undefined } => ({
    cat: typeof s["cat"] === "string" ? s["cat"] : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Pacientes — ACS Conectado" },
      { name: "description", content: "Lista de pacientes da microárea com filtros por grupo prioritário." },
      { property: "og:title", content: "Pacientes — ACS Conectado" },
      { property: "og:description", content: "Lista de pacientes da microárea com filtros por grupo prioritário." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Pacientes,
});

function Pacientes() {
  const s = useAcs();
  const { cat } = Route.useSearch();
  const nav = useNavigate({ from: "/pacientes/" });
  const [q, setQ] = useState("");
  const [importOpen, setImportOpen] = useState(false);
  const [importMsg, setImportMsg] = useState<string | null>(null);
  const alertIds = new Set(computeAlerts(s).filter((a) => a.nivel === "critico").map((a) => a.patientId));
  const list = ativos(s)
    .filter((p) => !cat || hasGroup(p, cat as GroupKey))
    .filter((p) => matchPatientQuery(p, q))
    .sort((a, b) => a.nome.localeCompare(b.nome));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Pacientes</h1>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setImportOpen(true)} className="btn-secondary px-3">
            <FileSpreadsheet className="h-4 w-4" /> Importar PEC
          </button>
          <Link to="/categorias" className="btn-outline px-3">
            Categorias
          </Link>
          <Link to="/historico" className="btn-outline px-3">
            Histórico
          </Link>
          <Link to="/pacientes/novo" className="btn-primary">
            <UserPlus className="h-4 w-4" /> Novo
          </Link>
        </div>
      </div>

      {importMsg && (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-success/40 bg-success-soft px-3 py-2 text-xs font-semibold text-success">
          <span>{importMsg}</span>
          <button type="button" onClick={() => setImportMsg(null)} className="underline">
            Fechar
          </button>
        </div>
      )}

      <div className="relative">
        <Search className="absolute left-3 top-3.5 h-4 w-4 text-muted-foreground" />
        <input
          className="input pl-9"
          placeholder="Buscar por nome, CPF (só números), Cartão SUS ou endereço"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </div>
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
        {[{ key: undefined, short: "Todos" }, ...allCategories(s)].map((g) => (
          <button
            key={g.key ?? "all"}
            onClick={() => nav({ search: { cat: g.key } })}
            className={`shrink-0 rounded-full border px-3 py-1.5 text-sm font-semibold ${
              cat === g.key ? "border-primary bg-primary text-primary-foreground" : "bg-card"
            }`}
          >
            {g.short}
          </button>
        ))}
      </div>
      <div className="space-y-2">
        {list.length === 0 && <div className="card text-sm text-muted-foreground">Nenhum paciente encontrado.</div>}
        {list.map((p) => {
          const pos40 = isGestante40Mais(p);
          const sem = pos40 ? gestWeeks(p) : null;
          const af = afastamentoConsultaStatus(s, p);
          const destaqueVermelho = pos40 || Boolean(af);
          return (
            <Link
              key={p.id}
              to="/pacientes/$id"
              params={{ id: p.id }}
              className={`card flex items-center gap-3 hover:border-primary ${
                destaqueVermelho ? "border-destructive/60 bg-danger-soft/40" : ""
              }`}
            >
              <div className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-info-soft font-bold text-info">
                {p.nome[0]}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="truncate font-semibold">{p.nome}</span>
                  {alertIds.has(p.id) && <AlertTriangle className="h-4 w-4 shrink-0 text-destructive" />}
                </div>
                <div className="text-xs text-muted-foreground">
                  {ageLabel(p.nascimento)} · CPF {p.cpf || "—"}
                  {p.sus ? ` · SUS ${p.sus}` : ""}
                </div>
                <div className="mt-1 flex flex-wrap gap-1">
                  {pos40 && (
                    <span className="chip bg-destructive font-bold text-destructive-foreground">
                      ⚠️ {sem} sem. · Verificar parto
                    </span>
                  )}
                  {af && (
                    <span className="chip bg-destructive font-bold text-destructive-foreground">
                      ⚠️ {af.label}
                    </span>
                  )}
                  {isRN(p) && <span className="chip bg-warning-soft text-warning">Recém-nascido</span>}
                  {isChild024(p) && !isRN(p) && <span className="chip bg-info-soft text-info">Criança 0–24m</span>}
                  {visibleGroups(p).map((g) => (
                    <span key={g} className="chip">
                      {groupLabel(g)}
                    </span>
                  ))}
                </div>
              </div>
              <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
            </Link>
          );
        })}
      </div>

      {importOpen && (
        <PecImportModal
          onClose={() => setImportOpen(false)}
          onImported={(msg) => setImportMsg(msg)}
        />
      )}
    </div>
  );
}
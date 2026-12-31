import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowUpDown,
  Check,
  ChevronRight,
  Copy,
  FileSpreadsheet,
  Filter,
  MapPin,
  Search,
  UserPlus,
  X,
} from "lucide-react";
import { PecImportModal } from "@/components/PecImportModal";
import {
  allCategories,
  ageLabel,
  ativos,
  fmtDate,
  groupLabel,
  hasGroup,
  isChild024,
  isRN,
  matchPatientQuery,
  useAcs,
  visibleGroups,
  type GroupKey,
} from "@/lib/acs";
import {
  computePatientFlags,
  copyText,
  gerarListaFiltradaTexto,
  getSubfiltersForCategory,
  sortWithFlags,
  type SortMode,
} from "@/lib/patientFilters";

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
  const [subFilter, setSubFilter] = useState<string | null>(null);
  const [sortMode, setSortMode] = useState<SortMode>("urgencia");
  const [importOpen, setImportOpen] = useState(false);
  const [importMsg, setImportMsg] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number | null>(null);

  function showToast(msg: string, key?: string) {
    setToast(msg);
    if (key) setCopiedKey(key);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => {
      setToast(null);
      setCopiedKey(null);
    }, 1800);
  }

  async function copiarCampo(e: React.MouseEvent, key: string, label: string, valor: string) {
    e.preventDefault();
    e.stopPropagation();
    const ok = await copyText(valor);
    if (ok) showToast(`${label} copiado: ${valor}`, key);
  }

  const baseItems = useMemo(() => {
    return ativos(s)
      .filter((p) => !cat || hasGroup(p, cat as GroupKey))
      .filter((p) => matchPatientQuery(p, q))
      .map((p) => ({ p, f: computePatientFlags(s, p) }));
  }, [s, cat, q]);

  const subfilters = useMemo(() => {
    const defs = getSubfiltersForCategory(cat);
    return defs
      .map((def) => ({
        ...def,
        count: baseItems.filter((item) => def.match(item.f)).length,
      }))
      .filter((d) => d.count > 0);
  }, [cat, baseItems]);

  const activeSubDef = subfilters.find((d) => d.key === subFilter) ?? null;

  const list = useMemo(() => {
    const filtered = activeSubDef ? baseItems.filter((item) => activeSubDef.match(item.f)) : baseItems;
    return sortWithFlags(filtered, sortMode);
  }, [baseItems, activeSubDef, sortMode]);

  async function copiarListaFiltrada() {
    if (!list.length) return;
    const texto = gerarListaFiltradaTexto(list, cat, activeSubDef?.label);
    const ok = await copyText(texto);
    if (ok) showToast(`Lista copiada (${list.length} paciente${list.length > 1 ? "s" : ""})!`, "lista_filtrada");
  }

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

      {/* Categorias principais */}
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
        {[{ key: undefined, short: "Todos" }, ...allCategories(s)].map((g) => (
          <button
            key={g.key ?? "all"}
            type="button"
            onClick={() => {
              setSubFilter(null);
              nav({ search: { cat: g.key } });
            }}
            className={`shrink-0 rounded-full border px-3 py-1.5 text-sm font-semibold transition ${
              cat === g.key ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:border-primary/40"
            }`}
          >
            {g.short}
          </button>
        ))}
      </div>

      {/* Subfiltros dinâmicos por restrição da categoria */}
      {subfilters.length > 0 && (
        <div className="space-y-2 rounded-2xl border bg-card/80 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-muted-foreground">
              <Filter className="h-3.5 w-3.5 text-primary" />
              Restrições {cat ? `em ${groupLabel(cat as GroupKey)}` : "gerais"}
            </span>
            {activeSubDef && (
              <button
                type="button"
                onClick={() => setSubFilter(null)}
                className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline"
              >
                <X className="h-3.5 w-3.5" /> Limpar subfiltro
              </button>
            )}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {subfilters.map((sf) => {
              const active = activeSubDef?.key === sf.key;
              const activeCls =
                sf.tone === "critico"
                  ? "border-destructive bg-destructive text-destructive-foreground"
                  : sf.tone === "aviso"
                    ? "border-warning bg-warning text-white"
                    : "border-primary bg-primary text-primary-foreground";
              const idleCls =
                sf.tone === "critico"
                  ? "border-destructive/30 bg-danger-soft/50 text-destructive hover:border-destructive"
                  : sf.tone === "aviso"
                    ? "border-warning/40 bg-warning-soft/60 text-warning hover:border-warning"
                    : "border-primary/30 bg-info-soft/50 text-info hover:border-primary";
              return (
                <button
                  key={sf.key}
                  type="button"
                  onClick={() => setSubFilter(active ? null : sf.key)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold transition ${
                    active ? activeCls : idleCls
                  }`}
                >
                  <span>{sf.label}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-extrabold ${
                      active ? "bg-white/20 text-current" : "bg-card/90 text-foreground"
                    }`}
                  >
                    {sf.count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Barra de contagem, ordenação e exportar/copiar lista */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="font-semibold text-muted-foreground">
          {list.length === baseItems.length
            ? `${list.length} paciente${list.length === 1 ? "" : "s"}`
            : `Exibindo ${list.length} de ${baseItems.length} paciente${baseItems.length === 1 ? "" : "s"}`}
          <span className="ml-2 hidden text-[11px] font-normal sm:inline">
            · Toque em CPF, SUS, nascimento ou endereço para copiar
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center rounded-xl border bg-card p-0.5">
            <span className="hidden items-center gap-1 px-2 text-[11px] font-semibold text-muted-foreground sm:inline-flex">
              <ArrowUpDown className="h-3 w-3" />
            </span>
            {(
              [
                { key: "urgencia", label: "Urgência" },
                { key: "az", label: "A–Z" },
                { key: "rua", label: "Por rua" },
              ] as { key: SortMode; label: string }[]
            ).map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => setSortMode(opt.key)}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                  sortMode === opt.key
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {list.length > 0 && (
            <button
              type="button"
              onClick={copiarListaFiltrada}
              className="inline-flex items-center gap-1 rounded-xl border bg-card px-2.5 py-1.5 text-[11px] font-bold text-primary hover:border-primary"
            >
              {copiedKey === "lista_filtrada" ? (
                <Check className="h-3.5 w-3.5 text-success" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              Copiar lista
            </button>
          )}
        </div>
      </div>

      {/* Lista de pacientes */}
      <div className="space-y-2">
        {list.length === 0 && (
          <div className="card text-sm text-muted-foreground">Nenhum paciente encontrado com este filtro.</div>
        )}
        {list.map(({ p, f }) => {
          const destaqueVermelho = f.pos40 || f.nuncaConsultou || f.mais2Anos || f.puerperalAtraso;
          const destaqueAmarelo = !destaqueVermelho && (f.periodicaVencida || f.periodicaVencendo || f.puerperio42);
          const nascStr = fmtDate(p.nascimento);
          return (
            <div
              key={p.id}
              onClick={() => nav({ to: "/pacientes/$id", params: { id: p.id } })}
              className={`card flex cursor-pointer items-center gap-3 transition hover:border-primary ${
                destaqueVermelho
                  ? "border-destructive/60 bg-danger-soft/40"
                  : destaqueAmarelo
                    ? "border-warning/50 bg-warning-soft/20"
                    : ""
              }`}
            >
              <div className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-info-soft font-bold text-info">
                {p.nome[0]}
              </div>
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex items-center gap-1.5">
                  <Link
                    to="/pacientes/$id"
                    params={{ id: p.id }}
                    onClick={(e) => e.stopPropagation()}
                    className="truncate font-semibold hover:text-primary"
                  >
                    {p.nome}
                  </Link>
                  <button
                    type="button"
                    title="Copiar nome completo"
                    aria-label={`Copiar nome de ${p.nome}`}
                    onClick={(e) => copiarCampo(e, `nome_${p.id}`, "Nome", p.nome)}
                    className="shrink-0 rounded-md p-1 text-muted-foreground/70 hover:bg-muted hover:text-primary"
                  >
                    {copiedKey === `nome_${p.id}` ? (
                      <Check className="h-3.5 w-3.5 text-success" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                  </button>
                  {f.temAlertaCritico && <AlertTriangle className="h-4 w-4 shrink-0 text-destructive" />}
                </div>

                {/* Campos principais copiáveis com 1 toque */}
                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  <button
                    type="button"
                    title="Toque para copiar data de nascimento"
                    onClick={(e) => copiarCampo(e, `nasc_${p.id}`, "Nascimento", nascStr)}
                    className="inline-flex items-center gap-1 rounded-md bg-muted/70 px-1.5 py-0.5 text-muted-foreground transition hover:bg-primary/10 hover:text-primary"
                  >
                    <span>
                      {ageLabel(p.nascimento)} ({nascStr})
                    </span>
                    {copiedKey === `nasc_${p.id}` && <Check className="h-3 w-3 text-success" />}
                  </button>

                  {p.cpf ? (
                    <button
                      type="button"
                      title="Toque para copiar CPF"
                      onClick={(e) => copiarCampo(e, `cpf_${p.id}`, "CPF", p.cpf)}
                      className="inline-flex items-center gap-1 rounded-md bg-muted/70 px-1.5 py-0.5 font-medium text-foreground transition hover:bg-primary/10 hover:text-primary"
                    >
                      <span>CPF {p.cpf}</span>
                      {copiedKey === `cpf_${p.id}` ? (
                        <Check className="h-3 w-3 text-success" />
                      ) : (
                        <Copy className="h-3 w-3 opacity-50" />
                      )}
                    </button>
                  ) : (
                    <span className="text-muted-foreground">CPF —</span>
                  )}

                  {p.sus && (
                    <button
                      type="button"
                      title="Toque para copiar Cartão SUS"
                      onClick={(e) => copiarCampo(e, `sus_${p.id}`, "Cartão SUS", p.sus!)}
                      className="inline-flex items-center gap-1 rounded-md bg-muted/70 px-1.5 py-0.5 font-medium text-foreground transition hover:bg-primary/10 hover:text-primary"
                    >
                      <span>SUS {p.sus}</span>
                      {copiedKey === `sus_${p.id}` ? (
                        <Check className="h-3 w-3 text-success" />
                      ) : (
                        <Copy className="h-3 w-3 opacity-50" />
                      )}
                    </button>
                  )}

                  {p.endereco && (
                    <button
                      type="button"
                      title="Toque para copiar endereço"
                      onClick={(e) => copiarCampo(e, `end_${p.id}`, "Endereço", p.endereco!)}
                      className="inline-flex max-w-full items-center gap-1 rounded-md bg-muted/70 px-1.5 py-0.5 text-muted-foreground transition hover:bg-primary/10 hover:text-primary"
                    >
                      <MapPin className="h-3 w-3 shrink-0" />
                      <span className="truncate">{p.endereco}</span>
                      {copiedKey === `end_${p.id}` ? (
                        <Check className="h-3 w-3 shrink-0 text-success" />
                      ) : (
                        <Copy className="h-3 w-3 shrink-0 opacity-50" />
                      )}
                    </button>
                  )}
                </div>

                {/* Etiquetas de pendência e grupos */}
                <div className="flex flex-wrap gap-1 pt-0.5">
                  {f.badges.map((b, idx) => (
                    <span
                      key={idx}
                      className={`chip font-bold ${
                        b.tone === "critico"
                          ? "bg-destructive text-destructive-foreground"
                          : b.tone === "aviso"
                            ? "bg-warning-soft text-warning"
                            : "bg-info-soft text-info"
                      }`}
                    >
                      {b.label}
                    </span>
                  ))}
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
            </div>
          );
        })}
      </div>

      {toast && (
        <div className="fixed bottom-20 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-full bg-foreground px-4 py-2 text-xs font-bold text-background shadow-lg sm:bottom-6">
          <Check className="h-4 w-4 text-success" />
          <span className="max-w-[75vw] truncate">{toast}</span>
        </div>
      )}

      {importOpen && (
        <PecImportModal
          onClose={() => setImportOpen(false)}
          onImported={(msg) => setImportMsg(msg)}
        />
      )}
    </div>
  );
}
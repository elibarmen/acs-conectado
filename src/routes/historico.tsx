import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { ChevronRight, ArrowLeft } from "lucide-react";
import { DESFECHO_LABEL, ageLabel, criancasEgressas, dataQueCompletou24m, fmtDate, useAcs } from "@/lib/acs";

export const Route = createFileRoute("/historico")({
  head: () => ({
    meta: [
      { title: "Histórico — ACS Conectado" },
      { name: "description", content: "Pacientes que se mudaram, crianças que saíram do acompanhamento de 0 a 24 meses e gestações encerradas." },
      { property: "og:title", content: "Histórico — ACS Conectado" },
      { property: "og:description", content: "Pacientes que se mudaram, crianças que saíram do acompanhamento de 0 a 24 meses e gestações encerradas." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Historico,
});

function Historico() {
  const s = useAcs();
  const [tab, setTab] = useState<"mudancas" | "criancas" | "gestacoes">("mudancas");
  const mud = s.patients.filter((p) => p.saida).sort((a, b) => b.saida!.data.localeCompare(a.saida!.data));
  const cri = criancasEgressas(s).sort((a, b) => b.nascimento.localeCompare(a.nascimento));
  const ges = s.patients.flatMap((p) => (p.gestacoesEncerradas ?? []).map((g) => ({ p, g }))).sort((a, b) => b.g.data.localeCompare(a.g.data));

  const Item = ({ id, nome, info }: { id: string; nome: string; info: string }) => (
    <Link to="/pacientes/$id" params={{ id }} className="card flex items-center gap-3 hover:border-primary">
      <div className="min-w-0 flex-1"><div className="truncate font-semibold">{nome}</div><div className="text-xs text-muted-foreground">{info}</div></div>
      <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
    </Link>
  );

  return (
    <div className="space-y-4">
      <Link to="/pacientes" className="inline-flex items-center gap-1 text-sm font-semibold text-muted-foreground"><ArrowLeft className="h-4 w-4" /> Pacientes</Link>
      <h1 className="text-2xl font-bold">Histórico</h1>
      <div className="grid grid-cols-3 gap-1 rounded-xl bg-muted p-1">
        {([["mudancas", `Mudaram (${mud.length})`], ["criancas", `Saíram de 0–24m (${cri.length})`], ["gestacoes", `Gestações (${ges.length})`]] as const).map(([k, l]) => (
          <button key={k} onClick={() => setTab(k)} className={`rounded-lg px-1 py-2 text-xs font-semibold sm:text-sm ${tab === k ? "bg-card shadow-sm" : "text-muted-foreground"}`}>{l}</button>
        ))}
      </div>
      <div className="space-y-2">
        {tab === "mudancas" && (mud.length ? mud.map((p) => <Item key={p.id} id={p.id} nome={p.nome} info={`Mudou-se em ${fmtDate(p.saida!.data)}${p.saida!.motivo ? ` — ${p.saida!.motivo}` : ""}`} />) : <Empty />)}
        {tab === "criancas" && (cri.length ? cri.map((p) => <Item key={p.id} id={p.id} nome={p.nome} info={`Hoje com ${ageLabel(p.nascimento)} · saiu do acompanhamento 0–24m em ${fmtDate(dataQueCompletou24m(p))}`} />) : <Empty />)}
        {tab === "gestacoes" && (ges.length ? ges.map(({ p, g }, i) => <Item key={p.id + i} id={p.id} nome={p.nome} info={`${DESFECHO_LABEL[g.tipo]} em ${fmtDate(g.data)}${g.semanas != null ? ` · ${g.semanas} sem.` : ""}${g.motivo ? ` — ${g.motivo}` : ""}`} />) : <Empty />)}
      </div>
    </div>
  );
}

const Empty = () => <p className="text-sm text-muted-foreground">Nenhum registro.</p>;

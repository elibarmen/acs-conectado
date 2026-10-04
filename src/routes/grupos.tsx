import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { CalendarDays, MapPin, MessageCircle, Trash2, Copy } from "lucide-react";
import { allCategories, ativos, hasGroup, fmtDate, groupLabel, onlyDigits, todayISO, uid, update, useAcs, waLink, type GroupKey, type Grupo } from "@/lib/acs";

export const Route = createFileRoute("/grupos")({
  head: () => ({
    meta: [
      { title: "Grupos operativos — ACS Conectado" },
      { name: "description", content: "Grupos operativos com datas, participantes e avisos rápidos por WhatsApp." },
      { property: "og:title", content: "Grupos operativos — ACS Conectado" },
      { property: "og:description", content: "Grupos operativos com datas, participantes e avisos rápidos por WhatsApp." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Grupos,
});

const msg = (g: Grupo, nome: string) =>
  `Olá, ${nome}! Lembrete do grupo "${g.nome}" no dia ${fmtDate(g.data)}${g.hora ? ` às ${g.hora}` : ""}${g.local ? `, local: ${g.local}` : ""}. Contamos com sua presença! — Seu ACS`;

function Grupos() {
  const s = useAcs();
  const [f, setF] = useState({ nome: "", categoria: "gestante" as GroupKey, data: todayISO(), hora: "", local: "" });
  const [buscas, setBuscas] = useState<Record<string, string>>({});

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Grupos operativos</h1>
      <form className="card space-y-3" onSubmit={(e) => {
        e.preventDefault();
        if (!f.nome.trim()) return;
        const participantes = ativos(s).filter((p) => hasGroup(p, f.categoria)).map((p) => p.id);
        update((st) => ({ ...st, grupos: [...st.grupos, { id: uid(), ...f, nome: f.nome.trim().slice(0, 100), participantes }] }));
        setF({ ...f, nome: "", hora: "", local: "" });
      }}>
        <input className="input" placeholder="Nome do grupo (ex: Hiperdia de março)" value={f.nome} maxLength={100} onChange={(e) => setF({ ...f, nome: e.target.value })} />
        <div className="grid gap-3 sm:grid-cols-4">
          <select className="input" value={f.categoria} onChange={(e) => setF({ ...f, categoria: e.target.value as GroupKey })}>
            {allCategories(s).map((g) => <option key={g.key} value={g.key}>{g.label}</option>)}
          </select>
          <input type="date" className="input" value={f.data} onChange={(e) => setF({ ...f, data: e.target.value })} />
          <input type="time" className="input" value={f.hora} onChange={(e) => setF({ ...f, hora: e.target.value })} />
          <input className="input" placeholder="Local" value={f.local} maxLength={100} onChange={(e) => setF({ ...f, local: e.target.value })} />
        </div>
        <button className="btn-primary w-full sm:w-auto">Criar grupo</button>
        <p className="text-xs text-muted-foreground">Os pacientes da categoria são adicionados automaticamente; ajuste abaixo.</p>
      </form>

      {s.grupos.map((g) => {
        const busca = buscas[g.id] ?? "";
        const termo = busca.trim().toLocaleLowerCase("pt-BR");
        const digits = onlyDigits(busca);
        const elegiveis = ativos(s).filter((p) => !termo || p.nome.toLocaleLowerCase("pt-BR").includes(termo) || (digits && (onlyDigits(p.cpf).includes(digits) || onlyDigits(p.sus).includes(digits))));
        return (
          <section key={g.id} className="card space-y-3">
            <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3">
              <div className="min-w-0">
                <span className="chip">{groupLabel(g.categoria)}</span>
                <h2 className="mt-1 text-lg font-bold">{g.nome}</h2>
                <div className="flex flex-wrap gap-x-4 text-sm text-muted-foreground">
                  <span className="flex items-center gap-1"><CalendarDays className="h-4 w-4" />{fmtDate(g.data)}{g.hora && ` · ${g.hora}`}</span>
                  {g.local && <span className="flex items-center gap-1"><MapPin className="h-4 w-4" />{g.local}</span>}
                </div>
              </div>
              <button aria-label="Excluir grupo" onClick={() => update((st) => ({ ...st, grupos: st.grupos.filter((x) => x.id !== g.id) }))} className="p-1 text-muted-foreground hover:text-destructive"><Trash2 className="h-4 w-4" /></button>
            </div>
            <button type="button" className="btn-outline w-full sm:w-auto" onClick={() => navigator.clipboard?.writeText(msg(g, "participante"))}>
              <Copy className="h-4 w-4" /> Copiar aviso geral
            </button>
            <div className="space-y-2 rounded-xl bg-muted p-3">
              <div className="label">Adicionar em lote por categoria</div>
              <div className="flex flex-wrap gap-2">{allCategories(s).map((cat) => (
                <button key={cat.key} type="button" className="rounded-full border bg-card px-3 py-1.5 text-xs font-semibold" onClick={() => update((st) => ({ ...st, grupos: st.grupos.map((x) => x.id !== g.id ? x : { ...x, participantes: [...new Set([...x.participantes, ...ativos(st).filter((p) => hasGroup(p, cat.key)).map((p) => p.id)])] }) }))}>{cat.short}</button>
              ))}</div>
            </div>
            <div><label className="label">Buscar participante</label><input className="input" value={busca} maxLength={120} placeholder="Nome, CPF ou CNS" onChange={(e) => setBuscas({ ...buscas, [g.id]: e.target.value })} /></div>
            <div className="divide-y rounded-xl border">
              {elegiveis.length === 0 && <p className="p-3 text-sm text-muted-foreground">Nenhum paciente encontrado.</p>}
              {elegiveis.map((p) => {
                const on = g.participantes.includes(p.id);
                return (
                  <div key={p.id} className="flex items-center gap-3 p-3">
                    <input type="checkbox" className="h-5 w-5 accent-primary" checked={on}
                      onChange={() => update((st) => ({ ...st, grupos: st.grupos.map((x) => (x.id === g.id ? { ...x, participantes: on ? x.participantes.filter((i) => i !== p.id) : [...x.participantes, p.id] } : x)) }))} />
                    <span className="min-w-0 flex-1 truncate text-sm font-semibold">{p.nome}</span>
                    {on && p.contato && (
                      <a href={waLink(p.contato, msg(g, p.nome.split(" ")[0] ?? p.nome))} target="_blank" rel="noreferrer" className="btn-whatsapp min-h-9 shrink-0 px-3 text-xs">
                        <MessageCircle className="h-4 w-4" /> Avisar
                      </a>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}

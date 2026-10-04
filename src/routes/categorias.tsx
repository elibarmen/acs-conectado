import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowLeft, Trash2, Lock } from "lucide-react";
import { allCategories, uid, update, useAcs, type GroupKey } from "@/lib/acs";

export const Route = createFileRoute("/categorias")({
  head: () => ({
    meta: [
      { title: "Categorias — ACS Conectado" },
      { name: "description", content: "Adicione ou remova categorias de acompanhamento dos cidadãos." },
      { property: "og:title", content: "Categorias — ACS Conectado" },
      { property: "og:description", content: "Adicione ou remova categorias de acompanhamento dos cidadãos." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Categorias,
});

function Categorias() {
  const s = useAcs();
  const [nome, setNome] = useState("");
  const cats = allCategories(s);
  return (
    <div className="space-y-4">
      <Link to="/pacientes" className="inline-flex items-center gap-1 text-sm font-semibold text-muted-foreground"><ArrowLeft className="h-4 w-4" /> Pacientes</Link>
      <h1 className="text-2xl font-bold">Categorias</h1>
      <form className="card flex gap-2" onSubmit={(e) => {
        e.preventDefault();
        const n = nome.trim().slice(0, 40);
        if (!n || cats.some((c) => c.short.toLowerCase() === n.toLowerCase())) return;
        const key = `c_${uid()}` as GroupKey;
        update((st) => ({ ...st, categorias: [...(st.categorias ?? []), { key, label: n, short: n }] }));
        setNome("");
      }}>
        <input className="input" placeholder="Nova categoria (ex: Tuberculose)" value={nome} maxLength={40} onChange={(e) => setNome(e.target.value)} />
        <button className="btn-primary shrink-0">Adicionar</button>
      </form>
      <div className="card divide-y p-0">
        {cats.map((c) => {
          const n = s.patients.filter((p) => p.grupos.includes(c.key)).length;
          return (
            <div key={c.key} className="flex items-center gap-3 p-3">
              <span className="min-w-0 flex-1 truncate font-semibold">{c.label}</span>
              <span className="text-xs text-muted-foreground">{n} paciente(s)</span>
              {c.custom ? (
                <button aria-label={`Remover ${c.label}`} className="p-1 text-muted-foreground hover:text-destructive" onClick={() => {
                  if (!confirm(`Remover a categoria "${c.label}"? Ela será retirada dos ${n} paciente(s).`)) return;
                  update((st) => ({
                    ...st,
                    categorias: (st.categorias ?? []).filter((x) => x.key !== c.key),
                    patients: st.patients.map((p) => ({ ...p, grupos: p.grupos.filter((g) => g !== c.key) })),
                  }));
                }}><Trash2 className="h-4 w-4" /></button>
              ) : <Lock className="h-4 w-4 text-muted-foreground" aria-label="Categoria padrão" />}
            </div>
          );
        })}
      </div>
      <p className="text-xs text-muted-foreground">Categorias padrão (com cadeado) têm regras automáticas e não podem ser removidas.</p>
    </div>
  );
}

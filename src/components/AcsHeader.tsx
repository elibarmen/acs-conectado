import { useEffect, useState } from "react";
import { HeartPulse, Pencil, Palette } from "lucide-react";
import { update, useAcs, type PerfilAcs } from "@/lib/acs";
import { TEMAS } from "@/lib/temas";

/** Card "ACS Conectado" com perfil do agente, relógio em tempo real e seletor de tema. */
export function AcsHeader({ resumo }: { resumo: string }) {
  const s = useAcs();
  const perfil = s.perfil ?? {};
  const [edit, setEdit] = useState(false);
  const [f, setF] = useState<PerfilAcs>(perfil);
  const [agora, setAgora] = useState<Date | null>(null);
  useEffect(() => {
    setAgora(new Date());
    const t = setInterval(() => setAgora(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  return (
    <header className="hero-bg rounded-3xl p-5 text-primary-foreground md:p-7">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm font-semibold opacity-90"><HeartPulse className="h-4 w-4" /> ACS Conectado</div>
        <div className="rounded-xl bg-card/15 px-3 py-1 text-right text-xs font-semibold tabular-nums">
          {agora ? <>{agora.toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit", month: "2-digit", year: "numeric" })}<br />{agora.toLocaleTimeString("pt-BR")}</> : <>&nbsp;<br />&nbsp;</>}
        </div>
      </div>

      {edit ? (
        <form className="mt-3 grid gap-2 rounded-2xl bg-card p-3 text-foreground sm:grid-cols-3" onSubmit={(e) => {
          e.preventDefault();
          update((st) => ({ ...st, perfil: { nome: f.nome?.trim().slice(0, 80), area: f.area?.trim().slice(0, 20), microarea: f.microarea?.trim().slice(0, 20) } }));
          setEdit(false);
        }}>
          <div><label className="label">Nome do ACS</label><input className="input" value={f.nome ?? ""} maxLength={80} onChange={(e) => setF({ ...f, nome: e.target.value })} /></div>
          <div><label className="label">Área</label><input className="input" value={f.area ?? ""} maxLength={20} onChange={(e) => setF({ ...f, area: e.target.value })} /></div>
          <div><label className="label">Microárea</label><input className="input" value={f.microarea ?? ""} maxLength={20} onChange={(e) => setF({ ...f, microarea: e.target.value })} /></div>
          <div className="flex gap-2 sm:col-span-3"><button className="btn-primary flex-1">Salvar</button><button type="button" className="btn-outline" onClick={() => setEdit(false)}>Cancelar</button></div>
        </form>
      ) : (
        <button onClick={() => { setF(perfil); setEdit(true); }} className="mt-2 flex items-center gap-2 text-left">
          <span>
            <span className="block font-display text-2xl font-bold md:text-3xl">{perfil.nome ? `Olá, ${perfil.nome.split(" ")[0]}` : "Sua microárea hoje"}</span>
            <span className="text-sm opacity-90">ACS: {perfil.nome || "toque para preencher"} · Área {perfil.area || "—"} · Microárea {perfil.microarea || "—"}</span>
          </span>
          <Pencil className="h-4 w-4 shrink-0 opacity-80" />
        </button>
      )}

      <p className="mt-2 text-sm opacity-90">{resumo}</p>

      <label className="mt-3 flex items-center gap-2 text-xs font-semibold">
        <Palette className="h-4 w-4 shrink-0" /> Tema
        <select aria-label="Tema" className="min-w-0 flex-1 rounded-lg bg-card px-2 py-1.5 text-sm text-foreground sm:flex-none" value={s.tema ?? "padrao"}
          onChange={(e) => update((st) => ({ ...st, tema: e.target.value }))}>
          {TEMAS.map((t) => <option key={t.id} value={t.id}>{t.nome}{t.causa ? ` — ${t.causa}` : ""}</option>)}
        </select>
      </label>
    </header>
  );
}

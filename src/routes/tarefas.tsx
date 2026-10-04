import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { CheckCircle2, Circle, Trash2, Bell } from "lucide-react";
import { ativos, fmtDate, onlyDigits, todayISO, uid, update, useAcs } from "@/lib/acs";

export const Route = createFileRoute("/tarefas")({
  head: () => ({
    meta: [
      { title: "Lembretes e tarefas — ACS Conectado" },
      { name: "description", content: "Lista de tarefas e lembretes de campo vinculados a pacientes." },
      { property: "og:title", content: "Lembretes e tarefas — ACS Conectado" },
      { property: "og:description", content: "Lista de tarefas e lembretes de campo vinculados a pacientes." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Tarefas,
});

function Tarefas() {
  const s = useAcs();
  const [titulo, setTitulo] = useState("");
  const [patientId, setPatientId] = useState("");
  const [buscaPaciente, setBuscaPaciente] = useState("");
  const [prazo, setPrazo] = useState(todayISO());
  const [hora, setHora] = useState("");
  const [filtro, setFiltro] = useState<"pendentes" | "concluidas">("pendentes");
  const today = todayISO();
  const list = s.tarefas.filter((t) => (filtro === "pendentes" ? !t.done : t.done)).sort((a, b) => (a.prazo ?? "9").localeCompare(b.prazo ?? "9"));
  const termo = buscaPaciente.trim().toLocaleLowerCase("pt-BR");
  const digits = onlyDigits(buscaPaciente);
  const pacientes = ativos(s).filter((p) => !termo || p.nome.toLocaleLowerCase("pt-BR").includes(termo) || (digits && (onlyDigits(p.cpf).includes(digits) || onlyDigits(p.sus).includes(digits))));

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Lembretes e tarefas</h1>
      <form className="card space-y-3" onSubmit={(e) => {
        e.preventDefault();
        if (!titulo.trim()) return;
        update((st) => ({ ...st, tarefas: [...st.tarefas, { id: uid(), titulo: titulo.trim().slice(0, 200), patientId: patientId || undefined, prazo: prazo || undefined, hora: hora || undefined, done: false }] }));
        setTitulo(""); setHora("");
      }}>
        <input className="input" placeholder="Ex: Solicitar exame de sangue do Seu João" value={titulo} maxLength={200} onChange={(e) => setTitulo(e.target.value)} />
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="space-y-2"><label className="label">Buscar paciente</label><input className="input" value={buscaPaciente} maxLength={120} placeholder="Nome, CPF ou CNS" onChange={(e) => setBuscaPaciente(e.target.value)} />
          <select aria-label="Paciente" className="input" value={patientId} onChange={(e) => setPatientId(e.target.value)}>
            <option value="">Geral da área</option>
            {pacientes.map((p) => <option key={p.id} value={p.id}>{p.nome} · {p.cpf}{p.sus ? ` · CNS ${p.sus}` : ""}</option>)}
          </select></div>
          <div><label className="label">Data</label><input type="date" className="input" value={prazo} onChange={(e) => setPrazo(e.target.value)} /></div>
          <div><label className="label">Hora</label><input type="time" className="input" value={hora} onChange={(e) => setHora(e.target.value)} /></div>
        </div>
        <button className="btn-primary w-full sm:w-auto"><Bell className="h-4 w-4" /> Adicionar lembrete</button>
      </form>

      <div className="grid grid-cols-2 gap-1 rounded-xl bg-muted p-1">
        {(["pendentes", "concluidas"] as const).map((f) => (
          <button key={f} onClick={() => setFiltro(f)} className={`rounded-lg py-2 text-sm font-semibold ${filtro === f ? "bg-card shadow-sm" : "text-muted-foreground"}`}>
            {f === "pendentes" ? "Pendentes" : "Concluídas"} ({s.tarefas.filter((t) => (f === "pendentes" ? !t.done : t.done)).length})
          </button>
        ))}
      </div>

      <div className="space-y-2">
        {list.length === 0 && <p className="text-sm text-muted-foreground">Nada por aqui.</p>}
        {list.map((t) => {
          const late = !t.done && t.prazo && t.prazo < today;
          const isToday = !t.done && t.prazo === today;
          const p = s.patients.find((x) => x.id === t.patientId);
          return (
            <div key={t.id} className={`card flex items-start gap-3 ${late ? "border-destructive/40 bg-danger-soft" : isToday ? "border-warning/40 bg-warning-soft" : ""}`}>
              <button aria-label="Alternar" onClick={() => update((st) => ({ ...st, tarefas: st.tarefas.map((x) => (x.id === t.id ? { ...x, done: !x.done } : x)) }))}>
                {t.done ? <CheckCircle2 className="h-6 w-6 text-success" /> : <Circle className="h-6 w-6 text-muted-foreground" />}
              </button>
              <div className="min-w-0 flex-1">
                <div className={`font-semibold ${t.done ? "text-muted-foreground line-through" : ""}`}>{t.titulo}</div>
                <div className="text-xs text-muted-foreground">
                  {fmtDate(t.prazo)}{t.hora ? ` · ${t.hora}` : ""} · {p ? p.nome : "Geral"}
                  {late && <span className="font-bold text-destructive"> · Vencida</span>}{isToday && <span className="font-bold text-warning"> · Hoje</span>}
                </div>
              </div>
              <button aria-label="Excluir" onClick={() => update((st) => ({ ...st, tarefas: st.tarefas.filter((x) => x.id !== t.id) }))} className="p-1 text-muted-foreground hover:text-destructive"><Trash2 className="h-4 w-4" /></button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

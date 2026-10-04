import { createFileRoute, Link } from "@tanstack/react-router";
import { AlertTriangle, AlertCircle, CheckCircle2, Circle, HeartPulse, ChevronRight } from "lucide-react";
import { AcsHeader } from "@/components/AcsHeader";
import { allCategories, ativos, hasGroup, isChild024, computeAlerts, fmtDate, todayISO, update, useAcs } from "@/lib/acs";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Painel — ACS Conectado" },
      { name: "description", content: "Indicadores, alertas críticos e tarefas de campo da sua microárea." },
      { property: "og:title", content: "Painel — ACS Conectado" },
      { property: "og:description", content: "Indicadores, alertas críticos e tarefas de campo da sua microárea." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Dashboard,
});

function Dashboard() {
  const s = useAcs();
  const alerts = computeAlerts(s);
  const pend = s.tarefas.filter((t) => !t.done).sort((a, b) => (a.prazo ?? "9").localeCompare(b.prazo ?? "9"));
  const today = todayISO();

  return (
    <div className="space-y-6">
      <AcsHeader resumo={`${ativos(s).length} pacientes · ${alerts.length} alertas · ${pend.length} tarefas pendentes`} />

      <section>
        <h2 className="mb-3 text-lg font-bold">Pacientes por categoria</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-5">
          {allCategories(s).map((g) => (
            <Link key={g.key} to="/pacientes" search={{ cat: g.key }} className="card p-3 transition hover:border-primary">
              <div className="font-display text-2xl font-bold text-primary">{ativos(s).filter((p) => hasGroup(p, g.key)).length}</div>
              <div className="text-xs font-semibold text-muted-foreground">{g.label}</div>
              {g.key === "crianca" && <div className="mt-2 border-t pt-2 text-xs font-bold text-secondary">{ativos(s).filter(isChild024).length} de 0 a 24 meses</div>}
            </Link>
          ))}
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section>
          <h2 className="mb-3 text-lg font-bold">Central de alertas</h2>
          <div className="space-y-2">
            {alerts.length === 0 && <div className="card text-sm text-muted-foreground">Nenhum alerta. Metas em dia! 🎉</div>}
            {alerts.map((a) => {
              const crit = a.nivel === "critico";
              const body = (
                <div className={`flex items-start gap-3 rounded-2xl border p-3 ${crit ? "border-destructive/30 bg-danger-soft" : "border-warning/30 bg-warning-soft"}`}>
                  {crit ? <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-destructive" /> : <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-warning" />}
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-bold">{a.titulo}</div>
                    <div className="truncate text-xs text-muted-foreground">{a.detalhe}</div>
                  </div>
                  {a.patientId && <ChevronRight className="h-4 w-4 shrink-0 self-center text-muted-foreground" />}
                </div>
              );
              return a.patientId ? <Link key={a.id} to="/pacientes/$id" params={{ id: a.patientId }} className="block">{body}</Link> : <div key={a.id}>{body}</div>;
            })}
          </div>
        </section>

        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-bold">Tarefas de campo</h2>
            <Link to="/tarefas" className="text-sm font-semibold text-primary">Ver todas</Link>
          </div>
          <div className="card divide-y p-0">
            {pend.length === 0 && <div className="p-4 text-sm text-muted-foreground">Sem pendências.</div>}
            {pend.slice(0, 6).map((t) => {
              const late = t.prazo && t.prazo < today;
              const p = s.patients.find((x) => x.id === t.patientId);
              return (
                <button key={t.id} onClick={() => update((st) => ({ ...st, tarefas: st.tarefas.map((x) => (x.id === t.id ? { ...x, done: true } : x)) }))}
                  className="flex w-full items-start gap-3 p-3 text-left hover:bg-muted">
                  <Circle className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" />
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold">{t.titulo}</div>
                    <div className={`text-xs ${late ? "font-semibold text-destructive" : "text-muted-foreground"}`}>
                      {fmtDate(t.prazo)}{t.hora ? ` · ${t.hora}` : ""}{p ? ` · ${p.nome}` : ""}{late ? " · vencida" : ""}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
          <p className="mt-2 flex items-center gap-1 text-xs text-muted-foreground"><CheckCircle2 className="h-3.5 w-3.5" /> Toque para marcar como concluída</p>
        </section>
      </div>
    </div>
  );
}

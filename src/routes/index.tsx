import { createFileRoute, Link } from "@tanstack/react-router";
import { useRef, useState } from "react";
import {
  AlertTriangle,
  AlertCircle,
  CheckCircle2,
  Circle,
  ChevronRight,
  Download,
  Upload,
  Trash2,
  Home,
  FileSpreadsheet,
  Database,
} from "lucide-react";
import { AcsHeader } from "@/components/AcsHeader";
import {
  TIPO_VISITA_LABEL,
  allCategories,
  ativos,
  computeAlerts,
  exportarBackupJson,
  exportarVisitasCsv,
  fmtDate,
  hasGroup,
  importarBackupJson,
  isChild024,
  limparDadosExemplo,
  resumoVisitasMes,
  temDadosExemplo,
  todayISO,
  update,
  useAcs,
  type TipoVisita,
} from "@/lib/acs";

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
  const [mes, setMes] = useState(() => today.slice(0, 7));
  const [feedback, setFeedback] = useState<{ ok: boolean; texto: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const resumoAtual = resumoVisitasMes(s);
  const resumoMes = resumoVisitasMes(s, mes);
  const possuiExemplo = temDadosExemplo(s);

  async function onImportarBackup(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!confirm("Restaurar este backup vai substituir todos os dados salvos neste navegador. Deseja continuar?")) {
      return;
    }
    const text = await file.text();
    const res = importarBackupJson(text);
    if (res.ok) {
      setFeedback({ ok: true, texto: `Backup restaurado com sucesso (${res.pacientes} paciente(s)).` });
    } else {
      setFeedback({ ok: false, texto: res.erro });
    }
  }

  function onLimparExemplo() {
    if (
      !confirm(
        "Remover os 5 pacientes fictícios de exemplo (Maria Aparecida, Davi, João Batista, Ana Clara e Francisca) e seus registros vinculados? Seus pacientes reais cadastrados serão mantidos.",
      )
    ) {
      return;
    }
    limparDadosExemplo();
    setFeedback({ ok: true, texto: "Pacientes de exemplo removidos com sucesso." });
  }

  return (
    <div className="space-y-6">
      <AcsHeader
        resumo={`${ativos(s).length} pacientes · ${alerts.length} alertas · ${pend.length} tarefas · ${resumoAtual.realizadas} visitas no mês`}
      />

      <section>
        <h2 className="mb-3 text-lg font-bold">Pacientes por categoria</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-5">
          {allCategories(s).map((g) => (
            <Link key={g.key} to="/pacientes" search={{ cat: g.key }} className="card p-3 transition hover:border-primary">
              <div className="font-display text-2xl font-bold text-primary">
                {ativos(s).filter((p) => hasGroup(p, g.key)).length}
              </div>
              <div className="text-xs font-semibold text-muted-foreground">{g.label}</div>
              {g.key === "crianca" && (
                <div className="mt-2 border-t pt-2 text-xs font-bold text-secondary">
                  {ativos(s).filter(isChild024).length} de 0 a 24 meses
                </div>
              )}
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
                <div
                  className={`flex items-start gap-3 rounded-2xl border p-3 ${
                    crit ? "border-destructive/30 bg-danger-soft" : "border-warning/30 bg-warning-soft"
                  }`}
                >
                  {crit ? (
                    <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-destructive" />
                  ) : (
                    <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-warning" />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-bold">{a.titulo}</div>
                    <div className="truncate text-xs text-muted-foreground">{a.detalhe}</div>
                  </div>
                  {a.patientId && <ChevronRight className="h-4 w-4 shrink-0 self-center text-muted-foreground" />}
                </div>
              );
              return a.patientId ? (
                <Link key={a.id} to="/pacientes/$id" params={{ id: a.patientId }} className="block">
                  {body}
                </Link>
              ) : (
                <div key={a.id}>{body}</div>
              );
            })}
          </div>
        </section>

        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-bold">Tarefas de campo</h2>
            <Link to="/tarefas" className="text-sm font-semibold text-primary">
              Ver todas
            </Link>
          </div>
          <div className="card divide-y p-0">
            {pend.length === 0 && <div className="p-4 text-sm text-muted-foreground">Sem pendências.</div>}
            {pend.slice(0, 6).map((t) => {
              const late = t.prazo && t.prazo < today;
              const p = s.patients.find((x) => x.id === t.patientId);
              return (
                <button
                  key={t.id}
                  onClick={() =>
                    update((st) => ({
                      ...st,
                      tarefas: st.tarefas.map((x) => (x.id === t.id ? { ...x, done: true } : x)),
                    }))
                  }
                  className="flex w-full items-start gap-3 p-3 text-left hover:bg-muted"
                >
                  <Circle className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" />
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold">{t.titulo}</div>
                    <div className={`text-xs ${late ? "font-semibold text-destructive" : "text-muted-foreground"}`}>
                      {fmtDate(t.prazo)}
                      {t.hora ? ` · ${t.hora}` : ""}
                      {p ? ` · ${p.nome}` : ""}
                      {late ? " · vencida" : ""}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
          <p className="mt-2 flex items-center gap-1 text-xs text-muted-foreground">
            <CheckCircle2 className="h-3.5 w-3.5" /> Toque para marcar como concluída
          </p>
        </section>
      </div>

      <section className="card space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Home className="h-5 w-5 text-primary" />
            <h2 className="text-lg font-bold">Visitas domiciliares (fechamento mensal)</h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="month"
              className="input w-auto py-1.5 text-sm"
              value={mes}
              onChange={(e) => e.target.value && setMes(e.target.value)}
              aria-label="Mês do fechamento"
            />
            <button
              type="button"
              className="btn-outline px-3 text-sm"
              disabled={resumoMes.total === 0}
              onClick={() => exportarVisitasCsv(s, mes)}
            >
              <FileSpreadsheet className="h-4 w-4" /> Exportar CSV
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl bg-muted/60 p-3">
            <div className="font-display text-2xl font-bold text-primary">{resumoMes.total}</div>
            <div className="text-xs font-semibold text-muted-foreground">Total registradas</div>
          </div>
          <div className="rounded-xl bg-success-soft p-3">
            <div className="font-display text-2xl font-bold text-success">{resumoMes.realizadas}</div>
            <div className="text-xs font-semibold text-muted-foreground">Realizadas</div>
          </div>
          <div className="rounded-xl bg-warning-soft p-3">
            <div className="font-display text-2xl font-bold text-warning">
              {resumoMes.ausentes + resumoMes.recusadas}
            </div>
            <div className="text-xs font-semibold text-muted-foreground">Ausentes / recusadas</div>
          </div>
          <div className="rounded-xl bg-info-soft p-3">
            <div className="font-display text-2xl font-bold text-info">{resumoMes.pacientesUnicos}</div>
            <div className="text-xs font-semibold text-muted-foreground">Pacientes visitados</div>
          </div>
        </div>

        {resumoMes.total > 0 ? (
          <div className="flex flex-wrap gap-2">
            {(Object.keys(TIPO_VISITA_LABEL) as TipoVisita[])
              .filter((k) => resumoMes.porTipo[k] > 0)
              .map((k) => (
                <span key={k} className="chip">
                  {TIPO_VISITA_LABEL[k]}: {resumoMes.porTipo[k]}
                </span>
              ))}
          </div>
        ) : (
          <p className="text-xs text-muted-foreground">
            Nenhuma visita registrada neste mês. Abra a ficha de um paciente e use a aba <strong>Visitas</strong> para
            lançar as visitas de campo.
          </p>
        )}
      </section>

      <section className="card space-y-3">
        <div className="flex items-center gap-2">
          <Database className="h-5 w-5 text-primary" />
          <h2 className="text-lg font-bold">Backup e dados do aparelho</h2>
        </div>
        <p className="text-xs text-muted-foreground">
          Os dados ficam salvos neste navegador. Exporte um backup em JSON regularmente para evitar perdas ou transferir
          para outro aparelho.
        </p>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className="btn-primary"
            onClick={() => {
              exportarBackupJson();
              setFeedback({ ok: true, texto: "Arquivo de backup (.json) baixado com sucesso." });
            }}
          >
            <Download className="h-4 w-4" /> Exportar backup (JSON)
          </button>
          <button type="button" className="btn-outline" onClick={() => fileInputRef.current?.click()}>
            <Upload className="h-4 w-4" /> Restaurar backup
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={onImportarBackup}
          />
          {possuiExemplo && (
            <button type="button" className="btn-outline text-destructive" onClick={onLimparExemplo}>
              <Trash2 className="h-4 w-4" /> Limpar 5 pacientes de exemplo
            </button>
          )}
        </div>
        {feedback && (
          <div
            className={`rounded-xl border px-3 py-2 text-xs font-semibold ${
              feedback.ok
                ? "border-success/40 bg-success-soft text-success"
                : "border-destructive/40 bg-danger-soft text-destructive"
            }`}
          >
            {feedback.texto}
          </div>
        )}
      </section>
    </div>
  );
}
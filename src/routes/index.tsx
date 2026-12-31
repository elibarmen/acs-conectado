import { createFileRoute, Link } from "@tanstack/react-router";
import { useRef, useState } from "react";
import {
  Activity,
  AlertTriangle,
  AlertCircle,
  Baby,
  Bed,
  Check,
  CheckCircle2,
  Circle,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  ClipboardList,
  Clock,
  Copy,
  Download,
  Eye,
  EyeOff,
  FileText,
  Heart,
  HeartHandshake,
  HeartPulse,
  Home,
  MapPin,
  MessageCircle,
  Plus,
  RotateCcw,
  Tag,
  Upload,
  Trash2,
  Database,
  Users,
  type LucideIcon,
} from "lucide-react";
import { AcsHeader } from "@/components/AcsHeader";
import { PatientPicker } from "@/components/PatientPicker";
import {
  ALERT_CATEGORIES,
  allCategories,
  ativos,
  computeAlerts,
  exportarBackupJson,
  fmtDate,
  hasGroup,
  importarBackupJson,
  isAlertaOculto,
  isChild024,
  limparDadosExemplo,
  ocultarAlerta,
  ocultarGrupoAlertas,
  restaurarAlerta,
  restaurarGrupoAlertas,
  restaurarTodosAlertas,
  temDadosExemplo,
  todayISO,
  uid,
  update,
  useAcs,
  waLink,
  type AlertCategory,
  type Alerta,
} from "@/lib/acs";
import { copyText } from "@/lib/patientFilters";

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

type CategoryVisual = {
  icon: LucideIcon;
  badge: string;
  bar: string;
  hoverBorder: string;
};

const CATEGORY_VISUALS: Record<string, CategoryVisual> = {
  gestante: {
    icon: HeartHandshake,
    badge: "bg-pink-500/10 text-pink-600",
    bar: "bg-pink-500",
    hoverBorder: "hover:border-pink-500/50",
  },
  puerpera: {
    icon: Heart,
    badge: "bg-rose-500/10 text-rose-600",
    bar: "bg-rose-500",
    hoverBorder: "hover:border-rose-500/50",
  },
  crianca: {
    icon: Baby,
    badge: "bg-sky-500/10 text-sky-600",
    bar: "bg-sky-500",
    hoverBorder: "hover:border-sky-500/50",
  },
  hipertenso: {
    icon: HeartPulse,
    badge: "bg-red-500/10 text-red-600",
    bar: "bg-red-500",
    hoverBorder: "hover:border-red-500/50",
  },
  diabetico: {
    icon: Activity,
    badge: "bg-amber-500/10 text-amber-600",
    bar: "bg-amber-500",
    hoverBorder: "hover:border-amber-500/50",
  },
  idoso: {
    icon: Users,
    badge: "bg-violet-500/10 text-violet-600",
    bar: "bg-violet-500",
    hoverBorder: "hover:border-violet-500/50",
  },
  acamado: {
    icon: Bed,
    badge: "bg-orange-500/10 text-orange-600",
    bar: "bg-orange-500",
    hoverBorder: "hover:border-orange-500/50",
  },
  domiciliado: {
    icon: Home,
    badge: "bg-teal-500/10 text-teal-600",
    bar: "bg-teal-500",
    hoverBorder: "hover:border-teal-500/50",
  },
};

const DEFAULT_VISUAL: CategoryVisual = {
  icon: Tag,
  badge: "bg-primary/10 text-primary",
  bar: "bg-primary",
  hoverBorder: "hover:border-primary/50",
};

function offsetDateISO(days: number) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

function Dashboard() {
  const s = useAcs();
  const today = todayISO();
  const tomorrow = offsetDateISO(1);
  const nextWeek = offsetDateISO(7);

  const allAlerts = computeAlerts(s);
  const visibleAlerts = allAlerts.filter((a) => !isAlertaOculto(s, a));
  const hiddenAlerts = allAlerts.filter((a) => isAlertaOculto(s, a));
  const gruposOcultos = s.gruposAlertasOcultos ?? [];

  const pend = s.tarefas
    .filter((t) => !t.done)
    .sort((a, b) => (a.prazo ?? "9").localeCompare(b.prazo ?? "9"));
  const vencidas = pend.filter((t) => t.prazo && t.prazo < today);
  const paraHoje = pend.filter((t) => t.prazo === today);

  // Estados da seção Tarefas de campo (criação rápida)
  const [novaTarefaOpen, setNovaTarefaOpen] = useState(false);
  const [tTitulo, setTTitulo] = useState("");
  const [tObs, setTObs] = useState("");
  const [tPrazo, setTPrazo] = useState(today);
  const [tHora, setTHora] = useState("");
  const [tPatientId, setTPatientId] = useState("");
  const [verTodasTarefas, setVerTodasTarefas] = useState(false);

  // Estados da Central de alertas
  const [filtroCat, setFiltroCat] = useState<AlertCategory | "todos">("todos");
  const [gruposRecolhidos, setGruposRecolhidos] = useState<Record<string, boolean>>({});
  const [gruposExpandidosLimite, setGruposExpandidosLimite] = useState<Record<string, boolean>>({});
  const [verOcultos, setVerOcultos] = useState(false);

  // Backup / feedback / autocópia
  const [feedback, setFeedback] = useState<{ ok: boolean; texto: string } | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const possuiExemplo = temDadosExemplo(s);

  const listaAtivos = ativos(s).sort((a, b) => a.nome.localeCompare(b.nome));
  const totalAtivos = listaAtivos.length;
  const totalCriancas024 = listaAtivos.filter(isChild024).length;

  async function copiarEndereco(key: string, valor: string) {
    const ok = await copyText(valor);
    if (!ok) return;
    setCopiedKey(key);
    setToast(`Endereço copiado: ${valor}`);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => {
      setCopiedKey(null);
      setToast(null);
    }, 1800);
  }

  function salvarNovaTarefa() {
    if (!tTitulo.trim()) return;
    update((st) => ({
      ...st,
      tarefas: [
        ...st.tarefas,
        {
          id: uid(),
          titulo: tTitulo.trim(),
          observacao: tObs.trim() || undefined,
          patientId: tPatientId || undefined,
          prazo: tPrazo || undefined,
          hora: tHora || undefined,
          done: false,
        },
      ],
    }));
    setTTitulo("");
    setTObs("");
    setTPrazo(today);
    setTHora("");
    setTPatientId("");
    setNovaTarefaOpen(false);
  }

  function transformarEmTarefa(a: Alerta) {
    update((st) => ({
      ...st,
      tarefas: [
        ...st.tarefas,
        {
          id: uid(),
          titulo: a.titulo,
          observacao: a.detalhe || undefined,
          patientId: a.patientId,
          prazo: today,
          done: false,
        },
      ],
      alertasOcultos: [...new Set([...(st.alertasOcultos ?? []), a.id])],
    }));
    setFeedback({ ok: true, texto: `Adicionado às Tarefas de campo e ocultado da central: "${a.titulo}".` });
  }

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

  const categoriasComVisiveis = ALERT_CATEGORIES.map((cat) => ({
    ...cat,
    itens: visibleAlerts.filter((a) => a.categoria === cat.key),
  })).filter((g) => g.itens.length > 0);

  const gruposExibidos =
    filtroCat === "todos"
      ? categoriasComVisiveis
      : categoriasComVisiveis.filter((g) => g.key === filtroCat);

  const tarefasMostradas = verTodasTarefas ? pend : pend.slice(0, 8);

  return (
    <div className="space-y-6">
      <AcsHeader
        resumo={`${totalAtivos} pacientes · ${pend.length} tarefas urgentes · ${visibleAlerts.length} alertas ativos`}
      />

      {feedback && (
        <div
          className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs font-semibold ${
            feedback.ok
              ? "border-success/40 bg-success-soft text-success"
              : "border-destructive/40 bg-danger-soft text-destructive"
          }`}
        >
          <span>{feedback.texto}</span>
          <button type="button" onClick={() => setFeedback(null)} className="underline">
            Fechar
          </button>
        </div>
      )}

      {/* 1. PACIENTES POR CATEGORIA */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-bold">Pacientes por categoria</h2>
            <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-bold text-primary">
              {totalAtivos} ativo{totalAtivos === 1 ? "" : "s"}
            </span>
          </div>
          <div className="flex items-center gap-3 text-xs font-bold">
            <Link to="/categorias" className="text-muted-foreground hover:text-primary">
              Categorias
            </Link>
            <Link to="/pacientes" className="inline-flex items-center gap-0.5 text-primary hover:underline">
              Ver todos <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {allCategories(s).map((g) => {
            const qtd = listaAtivos.filter((p) => hasGroup(p, g.key)).length;
            const pct = totalAtivos > 0 ? Math.round((qtd / totalAtivos) * 100) : 0;
            const visual = CATEGORY_VISUALS[g.key] ?? DEFAULT_VISUAL;
            const Icon = visual.icon;

            return (
              <Link
                key={g.key}
                to="/pacientes"
                search={{ cat: g.key }}
                className={`group relative flex flex-col justify-between overflow-hidden rounded-2xl border bg-card p-3.5 shadow-sm transition-all duration-150 hover:-translate-y-0.5 hover:shadow-md ${visual.hoverBorder} ${
                  qtd === 0 ? "opacity-75 hover:opacity-100" : ""
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${visual.badge}`}>
                    <Icon className="h-4 w-4" />
                  </div>
                  <ChevronRight className="h-4 w-4 text-muted-foreground/60 transition-transform group-hover:translate-x-0.5 group-hover:text-foreground" />
                </div>

                <div className="mt-3">
                  <div className="flex items-baseline gap-1.5">
                    <span className="font-display text-3xl font-extrabold tracking-tight text-foreground">
                      {qtd}
                    </span>
                    {totalAtivos > 0 && qtd > 0 && (
                      <span className="text-[11px] font-semibold text-muted-foreground">{pct}%</span>
                    )}
                  </div>
                  <div className="mt-0.5 text-xs font-bold leading-snug text-muted-foreground group-hover:text-foreground">
                    {g.label}
                  </div>
                </div>

                <div className="mt-3 space-y-2">
                  {g.key === "crianca" && (
                    <div className="inline-flex items-center rounded-full bg-sky-500/10 px-2 py-0.5 text-[11px] font-bold text-sky-600">
                      {totalCriancas024} de 0 a 24m
                    </div>
                  )}
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                    <div
                      className={`h-full rounded-full transition-all ${visual.bar}`}
                      style={{ width: `${qtd > 0 ? Math.max(8, pct) : 0}%` }}
                    />
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* 2. DESTAQUE: TAREFAS DE CAMPO */}
      <section className="rounded-2xl border-2 border-primary/40 bg-card p-4 shadow-sm sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground">
              <ClipboardList className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold leading-tight sm:text-xl">Tarefas de campo</h2>
              <p className="text-xs text-muted-foreground">
                Demandas prioritárias para resolver as pendências da microárea
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setNovaTarefaOpen((v) => !v)}
              className="btn-primary min-h-9 px-3 text-xs"
            >
              <Plus className="h-4 w-4" /> Nova tarefa
            </button>
            <Link to="/tarefas" className="btn-outline min-h-9 px-3 text-xs">
              Gerenciar todas
            </Link>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap gap-2 text-xs font-bold">
          <span className="rounded-full bg-primary/10 px-3 py-1 text-primary">
            {pend.length} pendente{pend.length === 1 ? "" : "s"}
          </span>
          {vencidas.length > 0 && (
            <span className="rounded-full bg-danger-soft px-3 py-1 text-destructive">
              {vencidas.length} vencida{vencidas.length === 1 ? "" : "s"}
            </span>
          )}
          {paraHoje.length > 0 && (
            <span className="rounded-full bg-warning-soft px-3 py-1 text-warning">
              {paraHoje.length} para hoje
            </span>
          )}
        </div>

        {novaTarefaOpen && (
          <div className="mt-4 space-y-3 rounded-xl border bg-muted/40 p-3">
            <div>
              <label className="label">Descrição da demanda *</label>
              <input
                className="input bg-card"
                value={tTitulo}
                maxLength={160}
                placeholder="Ex: Confirmar consulta da criança / Levar receita / Busca ativa"
                onChange={(e) => setTTitulo(e.target.value)}
              />
            </div>
            <div>
              <label className="label">Paciente (busca automática)</label>
              <PatientPicker patients={listaAtivos} value={tPatientId} onChange={setTPatientId} />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="label">Prazo</label>
                <input
                  type="date"
                  className="input bg-card"
                  value={tPrazo}
                  onChange={(e) => setTPrazo(e.target.value)}
                />
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { label: "Hoje", val: today },
                    { label: "Amanhã", val: tomorrow },
                    { label: "+7 dias", val: nextWeek },
                  ].map((opt) => (
                    <button
                      key={opt.label}
                      type="button"
                      onClick={() => setTPrazo(opt.val)}
                      className={`rounded-lg border px-2 py-0.5 text-[11px] font-bold transition ${
                        tPrazo === opt.val
                          ? "border-primary bg-primary/10 text-primary"
                          : "bg-card text-muted-foreground hover:border-primary/40"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="label">Hora (opcional)</label>
                <input
                  type="time"
                  className="input bg-card"
                  value={tHora}
                  onChange={(e) => setTHora(e.target.value)}
                />
              </div>
            </div>
            <div>
              <label className="label">Observação (opcional)</label>
              <input
                className="input bg-card"
                value={tObs}
                maxLength={300}
                placeholder="Ex: Só está em casa após 16h / levar receita"
                onChange={(e) => setTObs(e.target.value)}
              />
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={!tTitulo.trim()}
                onClick={salvarNovaTarefa}
                className="btn-primary flex-1"
              >
                Salvar tarefa
              </button>
              <button type="button" onClick={() => setNovaTarefaOpen(false)} className="btn-outline">
                Cancelar
              </button>
            </div>
          </div>
        )}

        <div className="mt-4 space-y-2">
          {pend.length === 0 && (
            <div className="rounded-xl border border-dashed p-4 text-center text-sm text-muted-foreground">
              Nenhuma tarefa pendente no momento. Use <strong>+ Nova tarefa</strong> ou clique em{" "}
              <strong>+ Tarefa</strong> em qualquer item da Central de alertas.
            </div>
          )}

          {tarefasMostradas.map((t) => {
            const late = Boolean(t.prazo && t.prazo < today);
            const isToday = t.prazo === today;
            const p = s.patients.find((x) => x.id === t.patientId);
            return (
              <div
                key={t.id}
                className={`flex items-start gap-3 rounded-xl border border-l-4 p-3 transition ${
                  late
                    ? "border-destructive/30 border-l-destructive bg-danger-soft/30"
                    : isToday
                      ? "border-primary/30 border-l-primary bg-info-soft/30"
                      : "border-border border-l-muted-foreground/40 bg-card"
                }`}
              >
                <button
                  type="button"
                  aria-label="Concluir tarefa"
                  onClick={() =>
                    update((st) => ({
                      ...st,
                      tarefas: st.tarefas.map((x) => (x.id === t.id ? { ...x, done: true } : x)),
                    }))
                  }
                  className="mt-0.5 shrink-0 text-muted-foreground hover:text-success"
                >
                  <Circle className="h-5 w-5" />
                </button>

                <div className="min-w-0 flex-1 space-y-1">
                  <div className="text-sm font-bold leading-snug">{t.titulo}</div>

                  {t.observacao && (
                    <div className="flex items-start gap-1.5 text-xs text-foreground/90">
                      <FileText className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                      <span className="whitespace-pre-wrap">{t.observacao}</span>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                    <span
                      className={`inline-flex items-center gap-1 font-semibold ${
                        late ? "text-destructive" : isToday ? "text-primary" : "text-muted-foreground"
                      }`}
                    >
                      <Clock className="h-3.5 w-3.5" />
                      {t.prazo ? fmtDate(t.prazo) : "Sem prazo"}
                      {t.hora ? ` · ${t.hora}` : ""}
                      {late ? " (vencida)" : isToday ? " (hoje)" : ""}
                    </span>
                    {p && (
                      <Link
                        to="/pacientes/$id"
                        params={{ id: p.id }}
                        className="inline-flex items-center gap-0.5 font-bold text-primary underline-offset-2 hover:underline"
                      >
                        · {p.nome}
                        <ChevronRight className="h-3.5 w-3.5" />
                      </Link>
                    )}
                    {p?.contato && (
                      <a
                        href={waLink(
                          p.contato,
                          `Olá, ${p.nome.split(" ")[0]}! Aqui é seu Agente Comunitário de Saúde. `,
                        )}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-md bg-success-soft px-1.5 py-0.5 text-[11px] font-bold text-success hover:opacity-85"
                      >
                        <MessageCircle className="h-3 w-3" /> WhatsApp
                      </a>
                    )}
                  </div>

                  {p?.endereco && (
                    <button
                      type="button"
                      title="Toque para copiar o endereço"
                      onClick={() => copiarEndereco(`dash_end_${t.id}`, p.endereco!)}
                      className="inline-flex max-w-full items-center gap-1 rounded-md bg-card/80 px-2 py-0.5 text-[11px] text-muted-foreground transition hover:bg-primary/10 hover:text-primary"
                    >
                      <MapPin className="h-3 w-3 shrink-0" />
                      <span className="truncate">
                        {p.endereco}
                        {p.microarea ? ` · MA ${p.microarea}` : ""}
                      </span>
                      {copiedKey === `dash_end_${t.id}` ? (
                        <Check className="h-3 w-3 shrink-0 text-success" />
                      ) : (
                        <Copy className="h-3 w-3 shrink-0 opacity-50" />
                      )}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
          <span className="flex items-center gap-1">
            <CheckCircle2 className="h-3.5 w-3.5" /> Toque no círculo para marcar como concluída
          </span>
          {pend.length > 8 && (
            <button
              type="button"
              onClick={() => setVerTodasTarefas((v) => !v)}
              className="font-bold text-primary"
            >
              {verTodasTarefas ? "Mostrar menos" : `Ver todas as ${pend.length} tarefas`}
            </button>
          )}
        </div>
      </section>

      {/* 3. CENTRAL DE ALERTAS */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold">
              Central de alertas{" "}
              <span className="text-sm font-semibold text-muted-foreground">
                ({visibleAlerts.length} ativo{visibleAlerts.length === 1 ? "" : "s"})
              </span>
            </h2>
            <p className="text-xs text-muted-foreground">
              Agrupados por prioridade. Oculte alertas resolvidos/agendados ou transforme em tarefa de campo.
            </p>
          </div>

          {(hiddenAlerts.length > 0 || gruposOcultos.length > 0) && (
            <button
              type="button"
              onClick={() => setVerOcultos((v) => !v)}
              className="btn-outline min-h-9 px-3 text-xs"
            >
              <Eye className="h-4 w-4" />
              {verOcultos ? "Fechar ocultos" : `Ocultos (${hiddenAlerts.length})`}
            </button>
          )}
        </div>

        {categoriasComVisiveis.length > 1 && (
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setFiltroCat("todos")}
              className={`rounded-full border px-3 py-1 text-xs font-bold transition ${
                filtroCat === "todos"
                  ? "border-primary bg-primary text-primary-foreground"
                  : "bg-card text-muted-foreground hover:border-primary/50"
              }`}
            >
              Todos ({visibleAlerts.length})
            </button>
            {categoriasComVisiveis.map((cat) => (
              <button
                key={cat.key}
                type="button"
                onClick={() => setFiltroCat(cat.key)}
                className={`rounded-full border px-3 py-1 text-xs font-bold transition ${
                  filtroCat === cat.key
                    ? "border-primary bg-primary text-primary-foreground"
                    : "bg-card text-muted-foreground hover:border-primary/50"
                }`}
              >
                {cat.short} ({cat.itens.length})
              </button>
            ))}
          </div>
        )}

        {verOcultos && (hiddenAlerts.length > 0 || gruposOcultos.length > 0) && (
          <div className="space-y-3 rounded-2xl border border-dashed bg-muted/40 p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
                Alertas e grupos ocultos
              </span>
              <button
                type="button"
                onClick={() => {
                  restaurarTodosAlertas();
                  setVerOcultos(false);
                }}
                className="inline-flex items-center gap-1 rounded-lg bg-card px-2.5 py-1 text-xs font-bold text-primary shadow-sm hover:bg-muted"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Restaurar tudo
              </button>
            </div>

            {gruposOcultos.length > 0 && (
              <div className="space-y-1.5">
                <div className="text-[11px] font-semibold text-muted-foreground">Grupos inteiros silenciados:</div>
                <div className="flex flex-wrap gap-1.5">
                  {gruposOcultos.map((catKey) => {
                    const info = ALERT_CATEGORIES.find((c) => c.key === catKey);
                    const qtd = allAlerts.filter((a) => a.categoria === catKey).length;
                    return (
                      <button
                        key={catKey}
                        type="button"
                        onClick={() => restaurarGrupoAlertas(catKey)}
                        className="inline-flex items-center gap-1.5 rounded-full border bg-card px-3 py-1 text-xs font-semibold hover:border-primary"
                      >
                        <Eye className="h-3.5 w-3.5 text-primary" />
                        Reexibir {info?.short ?? catKey} ({qtd})
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {hiddenAlerts.filter((a) => !gruposOcultos.includes(a.categoria)).length > 0 && (
              <div className="space-y-1.5">
                <div className="text-[11px] font-semibold text-muted-foreground">Alertas ocultados individualmente:</div>
                <div className="max-h-56 space-y-1.5 overflow-y-auto pr-1">
                  {hiddenAlerts
                    .filter((a) => !gruposOcultos.includes(a.categoria))
                    .map((a) => (
                      <div
                        key={a.id}
                        className="flex items-center justify-between gap-2 rounded-xl border bg-card px-3 py-2 text-xs"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="truncate font-semibold">{a.titulo}</div>
                          <div className="truncate text-[11px] text-muted-foreground">{a.detalhe}</div>
                        </div>
                        <button
                          type="button"
                          onClick={() => restaurarAlerta(a.id)}
                          className="shrink-0 rounded-lg border px-2 py-1 font-bold text-primary hover:bg-muted"
                        >
                          Restaurar
                        </button>
                      </div>
                    ))}
                </div>
              </div>
            )}
          </div>
        )}

        {gruposExibidos.length === 0 ? (
          <div className="card text-sm text-muted-foreground">
            {allAlerts.length === 0
              ? "Nenhum alerta ativo. Metas em dia!"
              : "Todos os alertas atuais estão ocultos. Clique em Ocultos acima se quiser revisá-los."}
          </div>
        ) : (
          <div className="space-y-3">
            {gruposExibidos.map((grupo) => {
              const recolhido = Boolean(gruposRecolhidos[grupo.key]);
              const expandido = Boolean(gruposExpandidosLimite[grupo.key]);
              const criticosCount = grupo.itens.filter((i) => i.nivel === "critico").length;
              const visiveisNoGrupo = expandido ? grupo.itens : grupo.itens.slice(0, 5);

              return (
                <div key={grupo.key} className="overflow-hidden rounded-2xl border bg-card">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-muted/40 px-3.5 py-2.5">
                    <button
                      type="button"
                      onClick={() =>
                        setGruposRecolhidos((prev) => ({ ...prev, [grupo.key]: !prev[grupo.key] }))
                      }
                      className="flex min-w-0 flex-1 items-center gap-2 text-left"
                    >
                      {recolhido ? (
                        <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />
                      ) : (
                        <ChevronUp className="h-4 w-4 shrink-0 text-muted-foreground" />
                      )}
                      <span className="truncate text-sm font-bold">{grupo.label}</span>
                      <span className="rounded-full bg-card px-2 py-0.5 text-xs font-bold text-foreground shadow-sm">
                        {grupo.itens.length}
                      </span>
                      {criticosCount > 0 && (
                        <span className="hidden rounded-full bg-danger-soft px-2 py-0.5 text-[11px] font-bold text-destructive sm:inline">
                          {criticosCount} crítico{criticosCount > 1 ? "s" : ""}
                        </span>
                      )}
                    </button>

                    <button
                      type="button"
                      title="Ocultar todo este grupo da central"
                      onClick={() => {
                        ocultarGrupoAlertas(grupo.key);
                        if (filtroCat === grupo.key) setFiltroCat("todos");
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border bg-card px-2.5 py-1 text-xs font-semibold text-muted-foreground hover:border-destructive/40 hover:text-destructive"
                    >
                      <EyeOff className="h-3.5 w-3.5" /> Ocultar grupo
                    </button>
                  </div>

                  {!recolhido && (
                    <div className="divide-y">
                      {visiveisNoGrupo.map((a) => {
                        const crit = a.nivel === "critico";
                        return (
                          <div
                            key={a.id}
                            className={`flex items-center gap-2.5 border-l-4 px-3.5 py-2.5 transition hover:bg-muted/30 ${
                              crit ? "border-l-destructive" : "border-l-warning"
                            }`}
                          >
                            {crit ? (
                              <AlertTriangle className="h-4 w-4 shrink-0 text-destructive" />
                            ) : (
                              <AlertCircle className="h-4 w-4 shrink-0 text-warning" />
                            )}

                            {a.patientId ? (
                              <Link
                                to="/pacientes/$id"
                                params={{ id: a.patientId }}
                                className="min-w-0 flex-1"
                              >
                                <div className="truncate text-sm font-semibold hover:text-primary">
                                  {a.titulo}
                                </div>
                                <div className="truncate text-xs text-muted-foreground">{a.detalhe}</div>
                              </Link>
                            ) : (
                              <div className="min-w-0 flex-1">
                                <div className="truncate text-sm font-semibold">{a.titulo}</div>
                                <div className="truncate text-xs text-muted-foreground">{a.detalhe}</div>
                              </div>
                            )}

                            <div className="flex shrink-0 items-center gap-1">
                              <button
                                type="button"
                                title="Mover para Tarefas de campo"
                                onClick={() => transformarEmTarefa(a)}
                                className="inline-flex items-center gap-1 rounded-lg border bg-card px-2 py-1 text-[11px] font-bold text-primary hover:border-primary hover:bg-info-soft/40"
                              >
                                <Plus className="h-3.5 w-3.5" />
                                <span className="hidden sm:inline">Tarefa</span>
                              </button>
                              <button
                                type="button"
                                title="Ocultar este alerta"
                                aria-label="Ocultar alerta"
                                onClick={() => ocultarAlerta(a.id)}
                                className="rounded-lg border bg-card p-1.5 text-muted-foreground hover:border-destructive/40 hover:text-destructive"
                              >
                                <EyeOff className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })}

                      {grupo.itens.length > 5 && (
                        <button
                          type="button"
                          onClick={() =>
                            setGruposExpandidosLimite((prev) => ({
                              ...prev,
                              [grupo.key]: !prev[grupo.key],
                            }))
                          }
                          className="w-full py-2 text-center text-xs font-bold text-primary hover:bg-muted/40"
                        >
                          {expandido
                            ? "Mostrar menos"
                            : `Mostrar mais ${grupo.itens.length - 5} alerta(s) deste grupo`}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* 4. BACKUP E DADOS DO APARELHO */}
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
      </section>

      {toast && (
        <div className="fixed bottom-20 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-full bg-foreground px-4 py-2 text-xs font-bold text-background shadow-lg sm:bottom-6">
          <Check className="h-4 w-4 text-success" />
          <span className="max-w-[75vw] truncate">{toast}</span>
        </div>
      )}
    </div>
  );
}
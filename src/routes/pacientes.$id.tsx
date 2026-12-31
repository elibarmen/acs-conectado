import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useRef, useState } from "react";
import {
  ArrowLeft,
  AlertTriangle,
  Baby,
  Bell,
  BellRing,
  Calendar,
  Check,
  CheckCircle2,
  ChevronRight,
  Circle,
  Copy,
  FileText,
  Heart,
  HeartHandshake,
  Link2,
  MapPin,
  MessageCircle,
  Pencil,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Stethoscope,
  Syringe,
  Trash2,
  UserCheck,
  X,
} from "lucide-react";
import { PatientCharts } from "@/components/PatientCharts";
import { PatientForm } from "@/components/PatientForm";
import { SimNao } from "@/components/SimNao";
import {
  PROF_LABEL,
  STATUS_LABEL,
  VACINAS,
  VACINAS_GESTANTE,
  DESFECHO_LABEL,
  EQUIPE_PUERPERIO,
  afastamentoConsultaStatus,
  ativos,
  consultaStats,
  encerrarPuerperio,
  equipePuerperioLabel,
  gestStats,
  ageLabel,
  ageMonths,
  fmtDate,
  formatCpf,
  formatPa,
  formatPaDisplay,
  gerarResumoWhatsApp,
  gestDpp,
  gestIG,
  groupLabel,
  igLabel,
  isChild024,
  isElderly,
  isGestante40Mais,
  isRN,
  periodicaStatus,
  puerperioStatus,
  todayISO,
  uid,
  update,
  useAcs,
  visibleGroups,
  waLink,
  EXAMES_GESTANTE,
  type Consulta,
  type DesfechoGestacao,
  type EquipePuerperio,
  type Patient,
  type Profissional,
  type StatusConsulta,
  type Tarefa,
} from "@/lib/acs";
import { copyText } from "@/lib/patientFilters";

export const Route = createFileRoute("/pacientes/$id")({
  head: () => ({
    meta: [
      { title: "Ficha do paciente — ACS Conectado" },
      { name: "description", content: "Histórico resumido, gráficos, lembretes, consultas e vacinas do paciente." },
      { property: "og:title", content: "Ficha do paciente — ACS Conectado" },
      { property: "og:description", content: "Histórico resumido, gráficos, lembretes, consultas e vacinas do paciente." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Ficha,
});

type EditTab = "consultas" | "vacinas" | "lembretes" | "dados";

function Ficha() {
  const { id } = Route.useParams();
  const s = useAcs();
  const nav = useNavigate();
  const p = s.patients.find((x) => x.id === id);
  const [modo, setModo] = useState<"historico" | "registrar">("historico");
  const [editCadastro, setEditCadastro] = useState(false);
  const [tab, setTab] = useState<EditTab>("consultas");
  const [copiado, setCopiado] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number | null>(null);

  if (!p)
    return (
      <div className="card">
        Paciente não encontrado.{" "}
        <Link to="/pacientes" className="font-semibold text-primary">
          Voltar
        </Link>
      </div>
    );

  const child = isChild024(p);
  const gest = p.grupos.includes("gestante") ? gestStats(s, p) : null;
  const isPuerpera = p.grupos.includes("puerpera") || Boolean(p.puerperio);
  const pu = puerperioStatus(p);
  const pos40 = isGestante40Mais(p);
  const afastamento = afastamentoConsultaStatus(s, p);
  const cs = s.consultas.filter((c) => c.patientId === p.id).sort((a, b) => b.data.localeCompare(a.data));
  const acompanhamento = consultaStats(s, p);
  const semConsultaMes = child && acompanhamento.clinicasMes === 0;
  const mae = p.maeId ? s.patients.find((x) => x.id === p.maeId) : undefined;
  const filho = p.filhoId ? s.patients.find((x) => x.id === p.filhoId) : undefined;
  const listaVac = [
    ...(child
      ? VACINAS.map((v) => ({
          id: v.id,
          nome: v.nome,
          info: v.meses === 0 ? "Ao nascer" : `${v.meses} meses`,
          devida: v.meses <= ageMonths(p.nascimento),
          bloqueada: false,
        }))
      : []),
    ...(gest
      ? VACINAS_GESTANTE.map((v) => ({
          id: v.id,
          nome: v.nome,
          info: v.quando,
          devida: v.id === "g_dtpa" && (gest.semanas ?? 0) >= 20,
          bloqueada: v.id === "g_dtpa" && (gest.semanas ?? 0) < 20,
        }))
      : []),
  ];
  const editTabs: EditTab[] = listaVac.length
    ? ["consultas", "vacinas", "lembretes", "dados"]
    : ["consultas", "lembretes", "dados"];

  async function copiarDado(key: string, label: string, valor?: string) {
    if (!valor?.trim()) return;
    const ok = await copyText(valor);
    if (!ok) return;
    setCopiedField(key);
    setToast(`${label} copiado: ${valor}`);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => {
      setCopiedField(null);
      setToast(null);
    }, 1800);
  }

  async function copiarResumo() {
    if (!p) return;
    const texto = gerarResumoWhatsApp(s, p);
    const ok = await copyText(texto);
    if (ok) {
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2500);
    } else {
      window.prompt("Copie o resumo formatado abaixo:", texto);
    }
  }

  function confirmarVoltarPublicoNormal() {
    if (!p) return;
    if (
      confirm(
        `Encerrar o puerpério de ${p.nome} e retornar ao público normal?\n\nO histórico de consultas, outros grupos (ex.: hipertensa/diabética) e o vínculo com o bebê serão mantidos.`,
      )
    ) {
      encerrarPuerperio(p.id);
    }
  }

  if (editCadastro)
    return (
      <div className="space-y-4">
        <button onClick={() => setEditCadastro(false)} className="btn-outline">
          <ArrowLeft className="h-4 w-4" /> Cancelar edição
        </button>
        <PatientForm
          initial={p}
          submitLabel="Salvar alterações"
          onSubmit={(d) => {
            update((st) => ({ ...st, patients: st.patients.map((x) => (x.id === p.id ? { ...x, ...d } : x)) }));
            setEditCadastro(false);
          }}
        />
      </div>
    );

  const nascStr = fmtDate(p.nascimento);

  return (
    <div className="space-y-4">
      <Link to="/pacientes" className="inline-flex items-center gap-1 text-sm font-semibold text-muted-foreground">
        <ArrowLeft className="h-4 w-4" /> Pacientes
      </Link>

      {pos40 && (
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border-2 border-destructive bg-danger-soft p-4">
          <AlertTriangle className="h-6 w-6 shrink-0 text-destructive" />
          <div className="min-w-0 flex-1">
            <div className="text-sm font-bold text-destructive">
              ATENÇÃO: Gestação com {igLabel(gestIG(p))} (40+ semanas)
            </div>
            <p className="text-xs text-foreground">
              A paciente atingiu ou ultrapassou 40 semanas. Verifique se o parto já aconteceu para converter para
              puérpera ou encaminhe avaliação imediata.
            </p>
          </div>
          {modo === "historico" && (
            <button
              type="button"
              className="btn bg-destructive px-3 text-xs font-bold text-destructive-foreground"
              onClick={() => {
                setModo("registrar");
                setTab("consultas");
              }}
            >
              Converter para puérpera
            </button>
          )}
        </div>
      )}

      {p.grupos.includes("puerpera") && pu?.encerramentoSugerido && !p.saida && (
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border-2 border-warning/60 bg-warning-soft p-4">
          <UserCheck className="h-6 w-6 shrink-0 text-warning" />
          <div className="min-w-0 flex-1">
            <div className="text-sm font-bold text-warning">
              Período puerperal concluído ({pu.diasPosParto} dias pós-parto)
            </div>
            <p className="text-xs text-foreground">
              Passou de 42 dias do parto ({fmtDate(p.puerperio?.parto)}). Sugestão: encerrar o puerpério e retornar a
              paciente ao público normal (o vínculo com o bebê e o histórico permanecem salvos).
            </p>
          </div>
          <button
            type="button"
            onClick={confirmarVoltarPublicoNormal}
            className="btn-primary min-h-9 px-3 text-xs font-bold"
          >
            <UserCheck className="h-4 w-4" /> Voltar ao público normal
          </button>
        </div>
      )}

      {afastamento && (
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border-2 border-destructive bg-danger-soft p-4">
          <AlertTriangle className="h-6 w-6 shrink-0 text-destructive" />
          <div className="min-w-0 flex-1">
            <div className="text-sm font-bold text-destructive">
              ATENÇÃO: {afastamento.label}
            </div>
            <p className="text-xs text-foreground">{afastamento.detalhe}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="btn bg-destructive px-3 text-xs font-bold text-destructive-foreground"
              onClick={() => {
                setModo("registrar");
                setTab("consultas");
              }}
            >
              Registrar consulta
            </button>
            <button
              type="button"
              className="btn-outline min-h-9 bg-card px-3 text-xs font-bold"
              onClick={() => {
                setModo("registrar");
                setTab("lembretes");
              }}
            >
              Criar lembrete
            </button>
          </div>
        </div>
      )}

      <header className="card space-y-3">
        <div className="min-w-0 space-y-2">
          <button
            type="button"
            onClick={() => copiarDado("nome", "Nome completo", p.nome)}
            title="Toque para copiar o nome completo"
            className="group inline-flex max-w-full items-center gap-2 rounded-lg text-left transition hover:text-primary"
          >
            <h1 className="text-xl font-bold md:text-2xl">{p.nome}</h1>
            {copiedField === "nome" ? (
              <Check className="h-4 w-4 shrink-0 text-success" />
            ) : (
              <Copy className="h-4 w-4 shrink-0 text-muted-foreground opacity-50 transition group-hover:opacity-100" />
            )}
          </button>

          {/* Dados principais com autocópia em 1 toque */}
          <div className="flex flex-wrap gap-1.5 text-xs">
            <button
              type="button"
              onClick={() => copiarDado("nasc", "Data de nascimento", nascStr)}
              title="Toque para copiar data de nascimento"
              className="inline-flex items-center gap-1.5 rounded-lg border bg-muted/50 px-2.5 py-1 font-medium text-foreground transition hover:border-primary hover:bg-primary/10 hover:text-primary"
            >
              <span>
                {ageLabel(p.nascimento)} · nasc. <strong>{nascStr}</strong>
              </span>
              {copiedField === "nasc" ? (
                <Check className="h-3.5 w-3.5 text-success" />
              ) : (
                <Copy className="h-3.5 w-3.5 opacity-50" />
              )}
            </button>

            {p.cpf && (
              <button
                type="button"
                onClick={() => copiarDado("cpf", "CPF", p.cpf)}
                title="Toque para copiar CPF"
                className="inline-flex items-center gap-1.5 rounded-lg border bg-muted/50 px-2.5 py-1 font-medium text-foreground transition hover:border-primary hover:bg-primary/10 hover:text-primary"
              >
                <span>
                  CPF <strong>{p.cpf}</strong>
                </span>
                {copiedField === "cpf" ? (
                  <Check className="h-3.5 w-3.5 text-success" />
                ) : (
                  <Copy className="h-3.5 w-3.5 opacity-50" />
                )}
              </button>
            )}

            {p.sus && (
              <button
                type="button"
                onClick={() => copiarDado("sus", "Cartão SUS", p.sus)}
                title="Toque para copiar Cartão SUS"
                className="inline-flex items-center gap-1.5 rounded-lg border bg-muted/50 px-2.5 py-1 font-medium text-foreground transition hover:border-primary hover:bg-primary/10 hover:text-primary"
              >
                <span>
                  SUS <strong>{p.sus}</strong>
                </span>
                {copiedField === "sus" ? (
                  <Check className="h-3.5 w-3.5 text-success" />
                ) : (
                  <Copy className="h-3.5 w-3.5 opacity-50" />
                )}
              </button>
            )}

            {p.endereco && (
              <button
                type="button"
                onClick={() => copiarDado("endereco", "Endereço", p.endereco)}
                title="Toque para copiar endereço"
                className="inline-flex max-w-full items-center gap-1.5 rounded-lg border bg-muted/50 px-2.5 py-1 font-medium text-foreground transition hover:border-primary hover:bg-primary/10 hover:text-primary"
              >
                <MapPin className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                <span className="truncate">{p.endereco}</span>
                {copiedField === "endereco" ? (
                  <Check className="h-3.5 w-3.5 shrink-0 text-success" />
                ) : (
                  <Copy className="h-3.5 w-3.5 shrink-0 opacity-50" />
                )}
              </button>
            )}
          </div>

          <p className="text-[11px] text-muted-foreground">
            Toque em nome, nascimento, CPF, SUS ou endereço para copiar automaticamente.
          </p>

          <div className="flex flex-wrap gap-1 pt-0.5">
            {pos40 && (
              <span className="chip bg-destructive font-bold text-destructive-foreground">40+ semanas</span>
            )}
            {afastamento && (
              <span className="chip bg-destructive font-bold text-destructive-foreground">
                ⚠️ {afastamento.label}
              </span>
            )}
            {p.grupos.includes("puerpera") && pu?.encerramentoSugerido && (
              <span className="chip bg-warning-soft font-bold text-warning">42+ dias pós-parto</span>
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

        <div className="flex flex-wrap gap-2 border-t pt-3">
          {p.contato && (
            <a
              href={waLink(p.contato, `Olá, ${p.nome.split(" ")[0]}! Aqui é seu Agente Comunitário de Saúde. `)}
              target="_blank"
              rel="noreferrer"
              className="btn-whatsapp flex-1 sm:flex-none"
            >
              <MessageCircle className="h-4 w-4" /> WhatsApp
            </a>
          )}
          <button type="button" onClick={copiarResumo} className="btn-outline flex-1 sm:flex-none">
            {copiado ? <Check className="h-4 w-4 text-success" /> : <Copy className="h-4 w-4" />}
            {copiado ? "Resumo copiado!" : "Copiar p/ WhatsApp"}
          </button>
          <button
            type="button"
            onClick={() => setModo(modo === "historico" ? "registrar" : "historico")}
            className={`flex-1 sm:flex-none ${modo === "historico" ? "btn-primary" : "btn-secondary"}`}
          >
            {modo === "historico" ? (
              <>
                <SlidersHorizontal className="h-4 w-4" /> Registrar / Editar
              </>
            ) : (
              <>
                <FileText className="h-4 w-4" /> Voltar ao Histórico
              </>
            )}
          </button>
        </div>
      </header>

      <section className={`card ${p.condicoes ? "border-warning/50 bg-warning-soft" : ""}`}>
        <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wide">
          <AlertTriangle className="h-4 w-4 text-warning" /> Condições especiais / alergias
        </h2>
        <p className="mt-1 whitespace-pre-wrap text-sm">{p.condicoes || "Nenhuma condição registrada."}</p>
      </section>

      {p.saida && (
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-info/30 bg-info-soft p-3 text-sm">
          <span className="min-w-0 flex-1 font-semibold text-info">
            Mudou-se da microárea em {fmtDate(p.saida.data)}
            {p.saida.motivo ? ` — ${p.saida.motivo}` : ""}. Está no histórico.
          </span>
          <button
            className="btn-outline min-h-9 text-xs"
            onClick={() =>
              update((st) => ({
                ...st,
                patients: st.patients.map((x) => (x.id === p.id ? { ...x, saida: undefined } : x)),
              }))
            }
          >
            Reativar
          </button>
        </div>
      )}

      {mae && <VinculoFamiliar paciente={mae} tipo="mae" />}
      {filho && <VinculoFamiliar paciente={filho} tipo="filho" />}

      {isPuerpera && !filho && !p.saida && <RecemNascidoPendenteCard mae={p} />}

      {semConsultaMes && (
        <div className="flex items-center gap-3 rounded-2xl border border-destructive/30 bg-danger-soft p-3 text-sm font-semibold text-destructive">
          <AlertTriangle className="h-5 w-5 shrink-0" /> Sem consulta realizada neste mês (meta: 1 por mês).
        </div>
      )}

      {modo === "historico" ? (
        <div className="space-y-4">
          <LembretesPaciente patient={p} gest={gest} />

          <ResumoClinicoCard
            p={p}
            gest={gest}
            listaVac={listaVac}
            onAbrirRegistro={(t) => {
              setTab(t);
              setModo("registrar");
            }}
          />

          <PatientCharts consultas={cs} />

          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-bold">Histórico de consultas ({cs.length})</h2>
              <button
                type="button"
                className="btn-secondary px-3 text-xs"
                onClick={() => {
                  setTab("consultas");
                  setModo("registrar");
                }}
              >
                <Plus className="h-4 w-4" /> Registrar consulta
              </button>
            </div>
            {cs.length === 0 ? (
              <div className="card text-sm text-muted-foreground">Nenhuma consulta registrada ainda.</div>
            ) : (
              cs.map((c) => <ConsultaCard key={c.id} c={c} patient={p} consultas={cs} />)
            )}
          </section>
        </div>
      ) : (
        <div className="space-y-4">
          {gest && <GestanteCard p={p} />}
          {isPuerpera && <PuerperioCard p={p} onEncerrar={confirmarVoltarPublicoNormal} />}
          <PeriodicaCard p={p} />
          {!p.saida && <EncerrarGestacao id={p.id} ativa={!!gest} semanas={gest?.semanas ?? null} />}

          <div className={`grid gap-1 rounded-xl bg-muted p-1 ${editTabs.length === 4 ? "grid-cols-4" : "grid-cols-3"}`}>
            {editTabs.map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`rounded-lg py-2 text-xs font-semibold capitalize sm:text-sm ${
                  tab === t ? "bg-card shadow-sm" : "text-muted-foreground"
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          {tab === "consultas" && (
            <div className="space-y-3">
              {isChild024(p) && (
                <div className="card space-y-2">
                  <div className="flex justify-between gap-3 text-sm font-semibold">
                    <span>Puericultura · médico/enfermeiro</span>
                    <span>{acompanhamento.clinicasTotal}/9</span>
                  </div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full bg-success"
                      style={{ width: `${Math.min(100, (acompanhamento.clinicasTotal / 9) * 100)}%` }}
                    />
                  </div>
                  <div className="flex justify-between gap-3 text-xs font-semibold text-muted-foreground">
                    <span>Consultas odontológicas</span>
                    <span>{acompanhamento.odontologicasTotal}</span>
                  </div>
                </div>
              )}

              {gest && (
                <div className="card space-y-3">
                  <div className="flex justify-between text-sm font-semibold">
                    <span>
                      Pré-natal{gest.semanas != null ? ` · ${gest.semanas} semanas` : ""}
                    </span>
                    <span>{gest.total}/7 consultas</span>
                  </div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-muted">
                    <div className="h-full bg-success" style={{ width: `${Math.min(100, (gest.total / 7) * 100)}%` }} />
                  </div>
                  <ul className="space-y-1 text-sm">
                    <Meta
                      ok={gest.mes >= gest.metaMes}
                      txt={`Neste mês: ${gest.mes}/${gest.metaMes} consulta(s)${
                        gest.metaMes === 2 ? " (a partir de 30 sem.: 2 por mês)" : " (ir ao posto todo mês)"
                      }`}
                    />
                    <Meta ok={gest.dentista} txt={`Consulta odontológica: ${gest.dentistaTotal}/1`} />
                    <Meta
                      ok={!!p.vacinas["g_dtpa"]}
                      txt={p.vacinas["g_dtpa"] ? `dTpa aplicada em ${fmtDate(p.vacinas["g_dtpa"])}` : "dTpa não aplicada"}
                    />
                  </ul>
                  <button
                    type="button"
                    className="btn-primary w-full"
                    onClick={() => setTab("lembretes")}
                  >
                    <Bell className="h-4 w-4" /> Gerenciar / Criar lembretes para esta paciente
                  </button>
                </div>
              )}

              <NovaConsulta patient={p} consultas={cs} />
              {cs.map((c) => (
                <ConsultaCard key={c.id} c={c} patient={p} consultas={cs} permitirExcluir />
              ))}
              {cs.length === 0 && <p className="text-sm text-muted-foreground">Nenhuma consulta registrada.</p>}
            </div>
          )}

          {tab === "lembretes" && <LembretesPaciente patient={p} gest={gest} />}

          {tab === "vacinas" && (
            <div className="space-y-2">
              <p className="text-sm text-muted-foreground">
                {listaVac.filter((v) => p.vacinas[v.id]).length}/{listaVac.length} tomadas. Toque para marcar; ajuste a
                data de aplicação.
              </p>
              {listaVac.map((v) => {
                const d = p.vacinas[v.id];
                const devida = v.devida;
                const setV = (val?: string) =>
                  update((st) => ({
                    ...st,
                    patients: st.patients.map((x) => {
                      if (x.id !== p.id) return x;
                      const vac = { ...x.vacinas };
                      if (val) vac[v.id] = val;
                      else delete vac[v.id];
                      return { ...x, vacinas: vac };
                    }),
                  }));
                return (
                  <div
                    key={v.id}
                    className={`flex items-center gap-3 rounded-2xl border p-3 ${
                      d ? "border-success/40 bg-success-soft" : "border-destructive/30 bg-danger-soft"
                    }`}
                  >
                    <button
                      disabled={v.bloqueada && !d}
                      onClick={() => setV(d ? undefined : todayISO())}
                      aria-label={d ? "Desmarcar" : "Marcar tomada"}
                      className={`grid h-9 w-9 shrink-0 place-items-center rounded-full ${
                        d ? "bg-success text-primary-foreground" : "bg-destructive text-destructive-foreground"
                      }`}
                    >
                      {d ? <Check className="h-5 w-5" /> : <X className="h-5 w-5" />}
                    </button>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-semibold">{v.nome}</div>
                      <div className="text-xs text-muted-foreground">
                        {v.info} · {d ? "Tomada" : devida ? "Pendente (atrasada)" : "Não tomada"}
                      </div>
                    </div>
                    {d ? (
                      <input
                        type="date"
                        className="rounded-lg border bg-card px-2 py-1 text-xs"
                        value={d}
                        onChange={(e) => e.target.value && setV(e.target.value)}
                      />
                    ) : (
                      <Syringe className="h-4 w-4 shrink-0 text-destructive" />
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {tab === "dados" && (
            <div className="card space-y-2 text-sm">
              <button
                type="button"
                onClick={() => setEditCadastro(true)}
                className="btn-primary mb-2 w-full"
              >
                <Pencil className="h-4 w-4" /> Editar dados cadastrais do paciente
              </button>
              <Row k="Nome completo" v={p.nome} copiado={copiedField === "d_nome"} onCopy={() => copiarDado("d_nome", "Nome completo", p.nome)} />
              <Row k="Data de nascimento" v={nascStr} copiado={copiedField === "d_nasc"} onCopy={() => copiarDado("d_nasc", "Data de nascimento", nascStr)} />
              <Row k="CPF" v={p.cpf || undefined} copiado={copiedField === "d_cpf"} onCopy={() => copiarDado("d_cpf", "CPF", p.cpf)} />
              <Row k="Cartão SUS" v={p.sus} copiado={copiedField === "d_sus"} onCopy={() => copiarDado("d_sus", "Cartão SUS", p.sus)} />
              <Row k="Sexo" v={p.sexo === "feminino" ? "Feminino" : p.sexo === "masculino" ? "Masculino" : undefined} />
              <Row k="Nome da mãe" v={p.nomeMae} copiado={copiedField === "d_mae"} onCopy={() => copiarDado("d_mae", "Nome da mãe", p.nomeMae)} />
              <Row k="Endereço" v={p.endereco} copiado={copiedField === "d_end"} onCopy={() => copiarDado("d_end", "Endereço", p.endereco)} />
              <Row k="Microárea" v={p.microarea} />
              <Row k="Contato" v={p.contato} copiado={copiedField === "d_tel"} onCopy={() => copiarDado("d_tel", "Contato", p.contato)} />
              {p.gestante && (
                <>
                  {p.gestante.dum && <Row k="DUM" v={fmtDate(p.gestante.dum)} />}
                  <Row k="DPP" v={fmtDate(gestDpp(p))} />
                  <Row k="Idade gestacional" v={igLabel(gestIG(p))} />
                  <Row k="Pré-natal" v={p.gestante.preNatal} />
                </>
              )}
              {p.cuidados && (
                <>
                  <Row k="Frequência de visitas" v={p.cuidados.frequencia} />
                  <Row k="Cuidados" v={p.cuidados.observacoes} />
                </>
              )}
              {(p.gestacoesEncerradas ?? []).map((g, i) => (
                <Row
                  key={i}
                  k={`Gestação encerrada ${fmtDate(g.data)}`}
                  v={`${DESFECHO_LABEL[g.tipo]}${g.motivo ? ` — ${g.motivo}` : ""}`}
                />
              ))}
              {(p.puerperiosEncerrados ?? []).map((pe, i) => (
                <Row
                  key={`pe-${i}`}
                  k={`Puerpério encerrado ${fmtDate(pe.encerradoEm)}`}
                  v={`Parto ${fmtDate(pe.parto)} · ${pe.concluida ? "Consulta concluída" : "Sem conclusão registrada"}${
                    pe.equipe?.length ? ` (${equipePuerperioLabel(pe.equipe)})` : ""
                  }`}
                />
              ))}
              {!p.saida && <MudancaArea id={p.id} />}
              <button
                onClick={() => {
                  if (
                    confirm(
                      'Excluir definitivamente este paciente? Ele não ficará no histórico. Use "Mudou-se" se ele saiu da área.',
                    )
                  ) {
                    update((st) => ({
                      ...st,
                      patients: st.patients.filter((x) => x.id !== p.id),
                      consultas: st.consultas.filter((c) => c.patientId !== p.id),
                      tarefas: st.tarefas.filter((t) => t.patientId !== p.id),
                    }));
                    nav({ to: "/pacientes" });
                  }
                }}
                className="btn mt-1 w-full text-xs text-muted-foreground"
              >
                <Trash2 className="h-4 w-4" /> Excluir definitivamente (cadastro errado)
              </button>
            </div>
          )}
        </div>
      )}

      {toast && (
        <div className="fixed bottom-20 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-full bg-foreground px-4 py-2 text-xs font-bold text-background shadow-lg sm:bottom-6">
          <Check className="h-4 w-4 text-success" />
          <span className="max-w-[75vw] truncate">{toast}</span>
        </div>
      )}
    </div>
  );
}

/** Card em destaque na ficha da puérpera para cadastrar o recém-nascido depois (ou vincular criança já cadastrada). */
function RecemNascidoPendenteCard({ mae }: { mae: Patient }) {
  const s = useAcs();
  const [modoCard, setModoCard] = useState<"fechado" | "novo" | "vincular">("fechado");
  const [bebe, setBebe] = useState({
    nome: "",
    nascimento: mae.puerperio?.parto || todayISO(),
    sexo: "" as "" | "masculino" | "feminino",
    cpf: "",
    sus: "",
    condicoes: "",
  });
  const [criancaSelecionada, setCriancaSelecionada] = useState("");
  const [err, setErr] = useState<string | null>(null);

  const criancasDisponiveis = ativos(s)
    .filter((x) => x.id !== mae.id && isChild024(x))
    .sort((a, b) => b.nascimento.localeCompare(a.nascimento));

  if (modoCard === "fechado") {
    return (
      <section className="rounded-2xl border-2 border-sky-500/40 bg-sky-500/5 p-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-sky-500/15 text-sky-600">
            <Baby className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="text-sm font-bold text-foreground">Recém-nascido ainda não cadastrado</h2>
            <p className="text-xs text-muted-foreground">
              Quando tiver o nome ou certidão do bebê, cadastre aqui para vincular à mãe e acompanhar puericultura e
              vacinas.
            </p>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setBebe((prev) => ({ ...prev, nascimento: mae.puerperio?.parto || todayISO() }));
              setErr(null);
              setModoCard("novo");
            }}
            className="btn-primary min-h-9 flex-1 px-3 text-xs sm:flex-none"
          >
            <Plus className="h-4 w-4" /> Cadastrar recém-nascido
          </button>
          {criancasDisponiveis.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setErr(null);
                setModoCard("vincular");
              }}
              className="btn-outline min-h-9 flex-1 bg-card px-3 text-xs sm:flex-none"
            >
              <Link2 className="h-4 w-4" /> Vincular criança já cadastrada
            </button>
          )}
        </div>
      </section>
    );
  }

  if (modoCard === "vincular") {
    return (
      <section className="card space-y-3 border-2 border-sky-500/40">
        <div className="flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-sm font-bold">
            <Link2 className="h-4 w-4 text-sky-600" /> Vincular criança já cadastrada
          </h2>
          <button type="button" onClick={() => setModoCard("fechado")} className="text-xs font-semibold text-muted-foreground">
            Cancelar
          </button>
        </div>
        <div>
          <label className="label">Selecione a criança (0–24 meses)</label>
          <select
            className="input"
            value={criancaSelecionada}
            onChange={(e) => setCriancaSelecionada(e.target.value)}
          >
            <option value="">Escolha a criança...</option>
            {criancasDisponiveis.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nome} — nasc. {fmtDate(c.nascimento)} ({ageLabel(c.nascimento)})
              </option>
            ))}
          </select>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            disabled={!criancaSelecionada}
            className="btn-primary flex-1"
            onClick={() => {
              if (!criancaSelecionada) return;
              update((st) => ({
                ...st,
                patients: st.patients.map((x) => {
                  if (x.id === mae.id) return { ...x, filhoId: criancaSelecionada };
                  if (x.id === criancaSelecionada) return { ...x, maeId: mae.id, nomeMae: x.nomeMae || mae.nome };
                  return x;
                }),
              }));
              setModoCard("fechado");
            }}
          >
            Confirmar vínculo
          </button>
          <button type="button" onClick={() => setModoCard("fechado")} className="btn-outline">
            Cancelar
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="card space-y-3 border-2 border-sky-500/40">
      <div className="flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 font-bold">
          <Baby className="h-5 w-5 text-sky-600" /> Cadastrar recém-nascido(a)
        </h2>
        <button type="button" onClick={() => setModoCard("fechado")} className="text-xs font-semibold text-muted-foreground">
          Cancelar
        </button>
      </div>
      <p className="text-xs text-muted-foreground">
        Entra automaticamente em Crianças 0–24m (com a etiqueta "Recém-nascido" até 28 dias, passando automaticamente
        para Criança após 28 dias) e herda endereço e contato da mãe.
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="label">Nome do bebê *</label>
          <input
            className="input"
            value={bebe.nome}
            maxLength={120}
            placeholder="Nome completo ou RN de..."
            onChange={(e) => setBebe({ ...bebe, nome: e.target.value })}
          />
        </div>
        <div>
          <label className="label">Data de nascimento *</label>
          <input
            type="date"
            className="input"
            value={bebe.nascimento}
            onChange={(e) => setBebe({ ...bebe, nascimento: e.target.value })}
          />
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <div>
          <label className="label">Sexo *</label>
          <select
            className="input"
            value={bebe.sexo}
            onChange={(e) => setBebe({ ...bebe, sexo: e.target.value as typeof bebe.sexo })}
          >
            <option value="">Selecione</option>
            <option value="feminino">Feminino</option>
            <option value="masculino">Masculino</option>
          </select>
        </div>
        <div>
          <label className="label">CPF (se já tiver)</label>
          <input
            inputMode="numeric"
            className="input"
            value={bebe.cpf}
            onChange={(e) => setBebe({ ...bebe, cpf: formatCpf(e.target.value) })}
          />
        </div>
        <div>
          <label className="label">Cartão SUS</label>
          <input
            inputMode="numeric"
            className="input"
            value={bebe.sus}
            maxLength={20}
            onChange={(e) => setBebe({ ...bebe, sus: e.target.value })}
          />
        </div>
      </div>
      <div>
        <label className="label">Condições especiais / alergias</label>
        <textarea
          className="input min-h-16 py-2"
          value={bebe.condicoes}
          maxLength={2000}
          onChange={(e) => setBebe({ ...bebe, condicoes: e.target.value })}
        />
      </div>
      {err && <p className="text-sm font-semibold text-destructive">{err}</p>}
      <div className="flex gap-2">
        <button
          type="button"
          className="btn-primary flex-1"
          onClick={() => {
            if (bebe.nome.trim().length < 2) return setErr("Informe o nome do bebê.");
            if (!bebe.nascimento) return setErr("Informe a data de nascimento.");
            if (!bebe.sexo) return setErr("Selecione o sexo do bebê.");
            const sexo: "masculino" | "feminino" = bebe.sexo;
            const bebeId = uid();
            update((st) => ({
              ...st,
              patients: [
                ...st.patients.map((x) =>
                  x.id === mae.id
                    ? {
                        ...x,
                        filhoId: bebeId,
                        puerperio: x.puerperio ?? { parto: bebe.nascimento, local: "domicilio" },
                      }
                    : x,
                ),
                {
                  id: bebeId,
                  maeId: mae.id,
                  nome: bebe.nome.trim(),
                  nascimento: bebe.nascimento,
                  sexo,
                  nomeMae: mae.nome,
                  cpf: bebe.cpf,
                  sus: bebe.sus || undefined,
                  contato: mae.contato,
                  endereco: mae.endereco,
                  microarea: mae.microarea,
                  grupos: ["crianca"],
                  condicoes: bebe.condicoes.trim() ? bebe.condicoes.trim() : `Filho(a) de ${mae.nome}`,
                  vacinas: {},
                },
              ],
            }));
            setModoCard("fechado");
          }}
        >
          Salvar e vincular bebê
        </button>
        <button type="button" className="btn-outline" onClick={() => setModoCard("fechado")}>
          Cancelar
        </button>
      </div>
    </section>
  );
}

/** Resumo clínico consolidado exibido na tela principal do prontuário. */
function ResumoClinicoCard({
  p,
  gest,
  listaVac,
  onAbrirRegistro,
}: {
  p: Patient;
  gest: ReturnType<typeof gestStats> | null;
  listaVac: { id: string; nome: string; devida: boolean }[];
  onAbrirRegistro: (t: EditTab) => void;
}) {
  const s = useAcs();
  const ac = consultaStats(s, p);
  const pu = puerperioStatus(p);
  const per = periodicaStatus(s, p);
  const vacTomadas = listaVac.filter((v) => p.vacinas[v.id]).length;
  const vacAtrasadas = listaVac.filter((v) => v.devida && !p.vacinas[v.id]).length;
  const examesFeitos = EXAMES_GESTANTE.filter((e) => p.gestante?.exames?.[e.id]).length;

  return (
    <section className="card space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-bold">Resumo do acompanhamento</h2>
        <span className="text-xs text-muted-foreground">
          {p.endereco ? `${p.endereco}${p.microarea ? ` · MA ${p.microarea}` : ""}` : "Sem endereço"}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <div className="rounded-xl bg-muted/60 p-3">
          <div className="font-display text-xl font-bold text-primary">{ac.clinicasTotal}</div>
          <div className="text-xs font-semibold text-muted-foreground">Consultas clínicas</div>
        </div>
        <div className="rounded-xl bg-muted/60 p-3">
          <div className="font-display text-xl font-bold text-secondary">{ac.odontologicasTotal}</div>
          <div className="text-xs font-semibold text-muted-foreground">Odontológicas</div>
        </div>
        {listaVac.length > 0 && (
          <button
            type="button"
            onClick={() => onAbrirRegistro("vacinas")}
            className={`rounded-xl p-3 text-left ${vacAtrasadas > 0 ? "bg-danger-soft" : "bg-success-soft"}`}
          >
            <div className={`font-display text-xl font-bold ${vacAtrasadas > 0 ? "text-destructive" : "text-success"}`}>
              {vacTomadas}/{listaVac.length}
            </div>
            <div className="text-xs font-semibold text-muted-foreground">
              Vacinas{vacAtrasadas > 0 ? ` (${vacAtrasadas} pend.)` : " em dia"}
            </div>
          </button>
        )}
        {gest && (
          <div className="rounded-xl bg-info-soft p-3">
            <div className="font-display text-lg font-bold text-info">{igLabel(gestIG(p))}</div>
            <div className="text-xs font-semibold text-muted-foreground">DPP {fmtDate(gestDpp(p))}</div>
          </div>
        )}
      </div>

      {gest && (
        <div className="space-y-1.5 rounded-xl border bg-muted/30 p-3 text-xs">
          <div className="flex flex-wrap justify-between gap-2 font-semibold">
            <span>Pré-natal: {gest.total}/7 consultas (mês: {gest.mes}/{gest.metaMes})</span>
            <span>Exames: {examesFeitos}/{EXAMES_GESTANTE.length}</span>
          </div>
          <div className="text-muted-foreground">
            dTpa: {p.vacinas["g_dtpa"] ? `Aplicada (${fmtDate(p.vacinas["g_dtpa"])})` : "Não aplicada"} · Captação precoce:{" "}
            {p.gestante?.captacaoPrecoce === true ? "Sim" : p.gestante?.captacaoPrecoce === false ? "Não" : "Não informada"}
          </div>
        </div>
      )}

      {pu && p.puerperio && (
        <div
          className={`space-y-1 rounded-xl border p-3 text-xs font-semibold ${
            pu.status === "concluida"
              ? "border-success/40 bg-success-soft text-success"
              : pu.status === "atraso"
                ? "border-destructive/40 bg-danger-soft text-destructive"
                : "border-warning/40 bg-warning-soft text-warning"
          }`}
        >
          <div>
            1ª consulta puerperal / RN (parto {fmtDate(p.puerperio.parto)} · {pu.diasPosParto} dias pós-parto):{" "}
            {pu.status === "concluida"
              ? "Concluída"
              : pu.status === "atraso"
                ? `Em atraso (${-pu.restam} dias) · limite ${fmtDate(pu.limite)}`
                : `Pendente · faltam ${pu.restam} dias (limite ${fmtDate(pu.limite)})`}
          </div>
          {p.puerperio.equipe && p.puerperio.equipe.length > 0 && (
            <div className="text-foreground">
              Equipe presente: {equipePuerperioLabel(p.puerperio.equipe)}
            </div>
          )}
        </div>
      )}

      {per && (
        <div
          className={`rounded-xl border p-3 text-xs font-semibold ${
            per.nivel === "verde"
              ? "border-success/40 bg-success-soft text-success"
              : per.nivel === "amarelo"
                ? "border-warning/40 bg-warning-soft text-warning"
                : "border-destructive/40 bg-danger-soft text-destructive"
          }`}
        >
          Consulta periódica ({per.prazo === 180 ? "a cada 6 meses" : "a cada 1 ano"}):{" "}
          {!per.ultima
            ? "Sem consulta registrada"
            : per.restam < 0
              ? `Atrasada há ${-per.restam} dias (última: ${fmtDate(per.ultima)})`
              : `Faltam ${per.restam} dias (última: ${fmtDate(per.ultima)})`}
        </div>
      )}
    </section>
  );
}

/** Caixa em evidência de lembretes atuais + quadro de lembretes anteriores (todos editáveis). */
function LembretesPaciente({
  patient,
  gest,
}: {
  patient: Patient;
  gest: ReturnType<typeof gestStats> | null;
}) {
  const s = useAcs();
  const today = todayISO();
  const todos = s.tarefas.filter((t) => t.patientId === patient.id);
  const atuais = todos
    .filter((t) => !t.done)
    .sort((a, b) => (a.prazo ?? "9").localeCompare(b.prazo ?? "9"));
  const anteriores = todos
    .filter((t) => t.done)
    .sort((a, b) => (b.prazo ?? "").localeCompare(a.prazo ?? ""));

  const [novoAberto, setNovoAberto] = useState(false);
  const [titulo, setTitulo] = useState("");
  const [prazo, setPrazo] = useState(today);
  const [hora, setHora] = useState("");
  const [editId, setEditId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({ titulo: "", prazo: "", hora: "" });
  const [mostrarAnteriores, setMostrarAnteriores] = useState(false);

  function abrirEdicao(t: Tarefa) {
    setEditId(t.id);
    setEditForm({ titulo: t.titulo, prazo: t.prazo ?? "", hora: t.hora ?? "" });
  }

  function salvarEdicao(id: string) {
    if (!editForm.titulo.trim()) return;
    update((st) => ({
      ...st,
      tarefas: st.tarefas.map((x) =>
        x.id === id
          ? {
              ...x,
              titulo: editForm.titulo.trim(),
              prazo: editForm.prazo || undefined,
              hora: editForm.hora || undefined,
            }
          : x,
      ),
    }));
    setEditId(null);
  }

  function criarNovo() {
    if (!titulo.trim()) return;
    update((st) => ({
      ...st,
      tarefas: [
        ...st.tarefas,
        {
          id: uid(),
          titulo: titulo.trim(),
          patientId: patient.id,
          prazo: prazo || undefined,
          hora: hora || undefined,
          done: false,
        },
      ],
    }));
    setTitulo("");
    setPrazo(today);
    setHora("");
    setNovoAberto(false);
  }

  function criarAtalhoPreNatal() {
    if (!gest) return;
    const hoje = new Date();
    const y = hoje.getFullYear();
    const m = hoje.getMonth();
    const fim = new Date(y, m + 1, 0).getDate();
    const dias =
      gest.metaMes === 2
        ? [Math.min(hoje.getDate() + 1, fim), Math.min(Math.max(hoje.getDate() + 14, 15), fim)]
        : [Math.min(hoje.getDate() + 1, fim)];
    const iso = (d: number) => `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    update((st) => ({
      ...st,
      tarefas: [
        ...st.tarefas,
        ...dias.map((d, i) => ({
          id: uid(),
          titulo: `Agendar pré-natal${dias.length > 1 ? ` (${i + 1}ª do mês)` : ""} — ${patient.nome}`,
          patientId: patient.id,
          prazo: iso(d),
          done: false,
        })),
      ],
    }));
  }

  const temVencido = atuais.some((t) => t.prazo && t.prazo < today);

  return (
    <section
      className={`space-y-3 rounded-2xl border-2 p-4 ${
        temVencido
          ? "border-destructive/50 bg-danger-soft/50"
          : atuais.length > 0
            ? "border-primary/40 bg-info-soft/40"
            : "border-border bg-card"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {atuais.length > 0 ? (
            <BellRing className={`h-5 w-5 ${temVencido ? "text-destructive" : "text-primary"}`} />
          ) : (
            <Bell className="h-5 w-5 text-muted-foreground" />
          )}
          <h2 className="text-base font-bold">
            Lembretes do paciente {atuais.length > 0 ? `(${atuais.length} ativo${atuais.length > 1 ? "s" : ""})` : ""}
          </h2>
        </div>
        <div className="flex flex-wrap gap-2">
          {gest && (
            <button type="button" onClick={criarAtalhoPreNatal} className="btn-outline min-h-9 px-3 text-xs">
              + Pré-natal do mês ({gest.metaMes})
            </button>
          )}
          <button
            type="button"
            onClick={() => setNovoAberto((v) => !v)}
            className="btn-primary min-h-9 px-3 text-xs"
          >
            <Plus className="h-4 w-4" /> Criar lembrete
          </button>
        </div>
      </div>

      {novoAberto && (
        <div className="space-y-3 rounded-xl border bg-card p-3">
          <div>
            <label className="label">O que lembrar / tarefa *</label>
            <input
              className="input"
              value={titulo}
              maxLength={160}
              placeholder={`Ex: Agendar exame / retorno de ${patient.nome.split(" ")[0]}`}
              onChange={(e) => setTitulo(e.target.value)}
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="label">Data</label>
              <input type="date" className="input" value={prazo} onChange={(e) => setPrazo(e.target.value)} />
            </div>
            <div>
              <label className="label">Hora (opcional)</label>
              <input type="time" className="input" value={hora} onChange={(e) => setHora(e.target.value)} />
            </div>
          </div>
          <div className="flex gap-2">
            <button type="button" className="btn-primary flex-1" disabled={!titulo.trim()} onClick={criarNovo}>
              Salvar lembrete
            </button>
            <button type="button" className="btn-outline" onClick={() => setNovoAberto(false)}>
              Cancelar
            </button>
          </div>
        </div>
      )}

      {atuais.length === 0 ? (
        <p className="text-xs text-muted-foreground">
          Nenhum lembrete pendente para este paciente. Clique em <strong>Criar lembrete</strong> acima ou adicione pelo
          menu <strong>Tarefas</strong>.
        </p>
      ) : (
        <div className="space-y-2">
          {atuais.map((t) => {
            const late = t.prazo && t.prazo < today;
            const editando = editId === t.id;
            return (
              <div key={t.id} className="rounded-xl border bg-card p-3">
                {editando ? (
                  <div className="space-y-2">
                    <input
                      className="input"
                      value={editForm.titulo}
                      onChange={(e) => setEditForm({ ...editForm, titulo: e.target.value })}
                    />
                    <div className="grid gap-2 sm:grid-cols-2">
                      <input
                        type="date"
                        className="input"
                        value={editForm.prazo}
                        onChange={(e) => setEditForm({ ...editForm, prazo: e.target.value })}
                      />
                      <input
                        type="time"
                        className="input"
                        value={editForm.hora}
                        onChange={(e) => setEditForm({ ...editForm, hora: e.target.value })}
                      />
                    </div>
                    <div className="flex gap-2">
                      <button type="button" className="btn-primary min-h-9 flex-1 text-xs" onClick={() => salvarEdicao(t.id)}>
                        Salvar
                      </button>
                      <button type="button" className="btn-outline min-h-9 text-xs" onClick={() => setEditId(null)}>
                        Cancelar
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-start gap-2.5">
                    <button
                      type="button"
                      aria-label="Marcar como concluído"
                      onClick={() =>
                        update((st) => ({
                          ...st,
                          tarefas: st.tarefas.map((x) => (x.id === t.id ? { ...x, done: true } : x)),
                        }))
                      }
                      className="mt-0.5 text-muted-foreground hover:text-success"
                    >
                      <Circle className="h-5 w-5" />
                    </button>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-bold">{t.titulo}</div>
                      <div className={`text-xs ${late ? "font-bold text-destructive" : "text-muted-foreground"}`}>
                        {t.prazo ? fmtDate(t.prazo) : "Sem data"}
                        {t.hora ? ` · ${t.hora}` : ""}
                        {late ? " · VENCIDO" : ""}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => abrirEdicao(t)}
                      className="rounded-lg border px-2 py-1 text-xs font-semibold hover:bg-muted"
                    >
                      Editar
                    </button>
                    <button
                      type="button"
                      aria-label="Excluir lembrete"
                      onClick={() => update((st) => ({ ...st, tarefas: st.tarefas.filter((x) => x.id !== t.id) }))}
                      className="p-1 text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {anteriores.length > 0 && (
        <div className="border-t pt-2">
          <button
            type="button"
            onClick={() => setMostrarAnteriores((v) => !v)}
            className="text-xs font-bold text-muted-foreground hover:text-foreground"
          >
            {mostrarAnteriores ? "Ocultar" : "Ver"} lembretes anteriores ({anteriores.length})
          </button>
          {mostrarAnteriores && (
            <div className="mt-2 space-y-2">
              {anteriores.map((t) => {
                const editando = editId === t.id;
                return (
                  <div key={t.id} className="rounded-xl border bg-muted/40 p-2.5">
                    {editando ? (
                      <div className="space-y-2">
                        <input
                          className="input"
                          value={editForm.titulo}
                          onChange={(e) => setEditForm({ ...editForm, titulo: e.target.value })}
                        />
                        <div className="grid gap-2 sm:grid-cols-2">
                          <input
                            type="date"
                            className="input"
                            value={editForm.prazo}
                            onChange={(e) => setEditForm({ ...editForm, prazo: e.target.value })}
                          />
                          <input
                            type="time"
                            className="input"
                            value={editForm.hora}
                            onChange={(e) => setEditForm({ ...editForm, hora: e.target.value })}
                          />
                        </div>
                        <div className="flex gap-2">
                          <button type="button" className="btn-primary min-h-9 flex-1 text-xs" onClick={() => salvarEdicao(t.id)}>
                            Salvar
                          </button>
                          <button type="button" className="btn-outline min-h-9 text-xs" onClick={() => setEditId(null)}>
                            Cancelar
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-start gap-2.5">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-semibold line-through opacity-80">{t.titulo}</div>
                          <div className="text-[11px] text-muted-foreground">
                            {t.prazo ? fmtDate(t.prazo) : "Sem data"}
                            {t.hora ? ` · ${t.hora}` : ""} · Concluído
                          </div>
                        </div>
                        <button
                          type="button"
                          title="Reabrir lembrete"
                          onClick={() =>
                            update((st) => ({
                              ...st,
                              tarefas: st.tarefas.map((x) => (x.id === t.id ? { ...x, done: false } : x)),
                            }))
                          }
                          className="rounded-lg border px-2 py-1 text-[11px] font-semibold hover:bg-card"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => abrirEdicao(t)}
                          className="rounded-lg border px-2 py-1 text-[11px] font-semibold hover:bg-card"
                        >
                          Editar
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </section>
  );
}

/** Card de consulta com DATA EM DESTAQUE, PA em mmHg e botão RETIFICAR. */
function ConsultaCard({
  c,
  patient,
  consultas,
  permitirExcluir = false,
}: {
  c: Consulta;
  patient: Patient;
  consultas: Consulta[];
  permitirExcluir?: boolean;
}) {
  const [retificando, setRetificando] = useState(false);
  const [data, setData] = useState(c.data);
  const [prof, setProf] = useState<Profissional>(c.profissional);
  const [status, setStatus] = useState<StatusConsulta>(c.status);
  const [pa, setPa] = useState(formatPa(c.pa ?? ""));
  const [peso, setPeso] = useState(c.peso ?? "");
  const [altura, setAltura] = useState(c.altura ?? "");
  const [obs, setObs] = useState(c.observacao ?? "");

  if (retificando) {
    return (
      <div className="card space-y-3 border-primary/50">
        <div className="flex items-center justify-between">
          <span className="text-sm font-bold text-primary">Retificar consulta</span>
          <button type="button" className="text-xs font-semibold text-muted-foreground" onClick={() => setRetificando(false)}>
            Cancelar
          </button>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label className="label">Data</label>
            <input type="date" className="input" value={data} onChange={(e) => setData(e.target.value)} />
          </div>
          <div>
            <label className="label">Profissional</label>
            <select className="input" value={prof} onChange={(e) => setProf(e.target.value as Profissional)}>
              {Object.entries(PROF_LABEL).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Status</label>
            <select className="input" value={status} onChange={(e) => setStatus(e.target.value as StatusConsulta)}>
              {Object.entries(STATUS_LABEL).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label className="label">Pressão Arterial (mmHg)</label>
            <div className="relative">
              <input
                inputMode="numeric"
                className="input pr-16"
                value={pa}
                placeholder="120/80"
                onChange={(e) => setPa(formatPa(e.target.value))}
              />
              <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-muted-foreground">
                mmHg
              </span>
            </div>
          </div>
          <div>
            <label className="label">Peso (kg)</label>
            <input inputMode="decimal" className="input" value={peso} maxLength={6} onChange={(e) => setPeso(e.target.value)} />
          </div>
          <div>
            <label className="label">Altura (cm)</label>
            <input inputMode="decimal" className="input" value={altura} maxLength={6} onChange={(e) => setAltura(e.target.value)} />
          </div>
        </div>
        <div>
          <label className="label">Observações / justificativa</label>
          <textarea className="input min-h-20 py-2" value={obs} maxLength={500} onChange={(e) => setObs(e.target.value)} />
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            className="btn-primary flex-1"
            disabled={!data}
            onClick={() => {
              update((st) => ({
                ...st,
                consultas: st.consultas.map((x) =>
                  x.id === c.id
                    ? {
                        ...x,
                        data,
                        profissional: prof,
                        status,
                        pa: pa.trim() || undefined,
                        peso: peso.trim() || undefined,
                        altura: altura.trim() || undefined,
                        observacao: obs.trim() || undefined,
                      }
                    : x,
                ),
              }));
              setRetificando(false);
            }}
          >
            Salvar retificação
          </button>
          <button type="button" className="btn-outline" onClick={() => setRetificando(false)}>
            Cancelar
          </button>
        </div>
      </div>
    );
  }

  const paText = formatPaDisplay(c.pa);
  const _unused = patient && consultas;
  void _unused;

  return (
    <div className="card space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-2 rounded-xl bg-primary/10 px-3 py-1.5 text-sm font-bold text-primary">
          <Calendar className="h-4 w-4" />
          <span>{fmtDate(c.data)}</span>
        </div>
        <div className="flex items-center gap-2">
          <StatusBadge s={c.status} />
          <button
            type="button"
            onClick={() => {
              setData(c.data);
              setProf(c.profissional);
              setStatus(c.status);
              setPa(formatPa(c.pa ?? ""));
              setPeso(c.peso ?? "");
              setAltura(c.altura ?? "");
              setObs(c.observacao ?? "");
              setRetificando(true);
            }}
            className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-bold hover:border-primary hover:text-primary"
          >
            <Pencil className="h-3.5 w-3.5" /> Retificar
          </button>
          {permitirExcluir && (
            <button
              aria-label="Excluir"
              onClick={() => {
                if (confirm("Excluir esta consulta?")) {
                  update((st) => ({ ...st, consultas: st.consultas.filter((x) => x.id !== c.id) }));
                }
              }}
              className="p-1 text-muted-foreground hover:text-destructive"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      <div className="flex items-start gap-2.5">
        <Stethoscope className="mt-0.5 h-4 w-4 shrink-0 text-secondary" />
        <div className="min-w-0 flex-1">
          <div className="text-sm font-semibold">{PROF_LABEL[c.profissional]}</div>
          {(paText || c.peso || c.altura) && (
            <div className="mt-1 flex flex-wrap gap-1.5">
              {paText && <span className="chip bg-info-soft font-bold text-info">PA {paText}</span>}
              {c.peso && <span className="chip font-semibold">Peso {c.peso} kg</span>}
              {c.altura && <span className="chip font-semibold">Altura {c.altura} cm</span>}
            </div>
          )}
          {c.observacao && <p className="mt-1.5 whitespace-pre-wrap text-sm">{c.observacao}</p>}
        </div>
      </div>
    </div>
  );
}

const Row = ({
  k,
  v,
  onCopy,
  copiado,
}: {
  k: string;
  v?: string | undefined;
  onCopy?: (() => void) | undefined;
  copiado?: boolean | undefined;
}) => (
  <div className="flex items-center justify-between gap-4 border-b pb-2 last:border-0">
    <span className="text-muted-foreground">{k}</span>
    {v && onCopy ? (
      <button
        type="button"
        onClick={onCopy}
        title={`Toque para copiar ${k.toLowerCase()}`}
        className="inline-flex items-center gap-1.5 rounded-md px-1.5 py-0.5 text-right font-semibold transition hover:bg-primary/10 hover:text-primary"
      >
        <span>{v}</span>
        {copiado ? (
          <Check className="h-3.5 w-3.5 shrink-0 text-success" />
        ) : (
          <Copy className="h-3.5 w-3.5 shrink-0 opacity-45" />
        )}
      </button>
    ) : (
      <span className="text-right font-semibold">{v || "—"}</span>
    )}
  </div>
);

function StatusBadge({ s }: { s: StatusConsulta }) {
  const cls =
    s === "realizada"
      ? "bg-success-soft text-success"
      : s === "agendada"
        ? "bg-info-soft text-info"
        : "bg-danger-soft text-destructive";
  return <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${cls}`}>{STATUS_LABEL[s]}</span>;
}

function NovaConsulta({
  patient,
  consultas,
}: {
  patient: Patient;
  consultas: ReturnType<typeof useAcs>["consultas"];
}) {
  const [open, setOpen] = useState(false);
  const [data, setData] = useState(todayISO());
  const [profs, setProfs] = useState<Profissional[]>(["medico"]);
  const [status, setStatus] = useState<StatusConsulta>("realizada");
  const [obs, setObs] = useState("");
  const [pa, setPa] = useState("");
  const [peso, setPeso] = useState("");
  const alturas = consultas
    .filter(
      (c, i, list) =>
        c.patientId === patient.id &&
        c.status === "realizada" &&
        c.altura &&
        list.findIndex((x) => x.patientId === c.patientId && x.data === c.data && x.altura === c.altura) === i,
    )
    .sort((a, b) => b.data.localeCompare(a.data));
  const [altura, setAltura] = useState(alturas[0]?.altura ?? "");
  const [corrigirAltura, setCorrigirAltura] = useState(false);

  if (!open)
    return (
      <button onClick={() => setOpen(true)} className="btn-secondary w-full">
        + Registrar consulta
      </button>
    );

  return (
    <div className="card space-y-3">
      <div>
        <label className="label">Profissional(is)</label>
        <div className="flex flex-wrap gap-2">
          {(Object.keys(PROF_LABEL) as Profissional[]).map((k) => (
            <button
              type="button"
              key={k}
              onClick={() => setProfs(profs.includes(k) ? profs.filter((x) => x !== k) : [...profs, k])}
              className={`rounded-full border px-3 py-2 text-sm font-semibold ${
                profs.includes(k) ? "border-secondary bg-secondary text-secondary-foreground" : "bg-card"
              }`}
            >
              {PROF_LABEL[k]}
            </button>
          ))}
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          Somente Médico(a) e Enfermeiro(a) contam para as metas clínicas oficiais. Dentista / Saúde Bucal fica em
          indicador separado.
        </p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="label">Data</label>
          <input type="date" className="input" value={data} onChange={(e) => setData(e.target.value)} />
        </div>
        <div>
          <label className="label">Status</label>
          <select className="input" value={status} onChange={(e) => setStatus(e.target.value as StatusConsulta)}>
            {Object.entries(STATUS_LABEL).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <div>
          <label className="label">Pressão Arterial (mmHg)</label>
          <div className="relative">
            <input
              inputMode="numeric"
              className="input pr-16"
              value={pa}
              placeholder="120/80"
              onChange={(e) => setPa(formatPa(e.target.value))}
            />
            <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-muted-foreground">
              mmHg
            </span>
          </div>
        </div>
        <div>
          <label className="label">Peso (kg)</label>
          <input inputMode="decimal" className="input" value={peso} maxLength={6} onChange={(e) => setPeso(e.target.value)} />
        </div>
        <div>
          <label className="label">Altura (cm)</label>
          <input
            inputMode="decimal"
            className="input"
            value={altura}
            disabled={isElderly(patient) && !!alturas.length && !corrigirAltura}
            maxLength={6}
            onChange={(e) => setAltura(e.target.value)}
          />
          {isElderly(patient) && alturas.length > 0 ? (
            <button
              type="button"
              className="mt-1 text-xs font-semibold text-primary"
              onClick={() => setCorrigirAltura(true)}
            >
              Editar/Corrigir Altura
            </button>
          ) : (
            alturas.length > 0 && (
              <p className="mt-1 text-xs text-muted-foreground">
                Últimas: {alturas.slice(0, 3).map((c) => `${c.altura} cm (${fmtDate(c.data)})`).join(" · ")}
              </p>
            )
          )}
        </div>
      </div>
      <div>
        <label className="label">Notas / justificativa de falta</label>
        <textarea className="input min-h-20 py-2" value={obs} maxLength={500} onChange={(e) => setObs(e.target.value)} />
      </div>
      <div className="flex gap-2">
        <button
          className="btn-primary flex-1"
          disabled={!profs.length || !data}
          onClick={() => {
            update((st) => ({
              ...st,
              consultas: [
                ...st.consultas,
                ...profs.map((pr) => ({
                  id: uid(),
                  patientId: patient.id,
                  data,
                  profissional: pr,
                  status,
                  observacao: obs.trim() || undefined,
                  pa: pa.trim() || undefined,
                  peso: peso.trim() || undefined,
                  altura: altura.trim() || undefined,
                })),
              ],
            }));
            setPa("");
            setPeso("");
            setOpen(false);
            setObs("");
          }}
        >
          Salvar
        </button>
        <button className="btn-outline" onClick={() => setOpen(false)}>
          Cancelar
        </button>
      </div>
    </div>
  );
}

function Meta({ ok, txt }: { ok: boolean; txt: string }) {
  return (
    <li className={`flex items-center gap-2 font-semibold ${ok ? "text-success" : "text-destructive"}`}>
      {ok ? <Check className="h-4 w-4 shrink-0" /> : <X className="h-4 w-4 shrink-0" />}
      {txt}
    </li>
  );
}

function MudancaArea({ id }: { id: string }) {
  const [open, setOpen] = useState(false);
  const [data, setData] = useState(todayISO());
  const [motivo, setMotivo] = useState("");
  if (!open)
    return (
      <button className="btn-outline mt-3 w-full" onClick={() => setOpen(true)}>
        Mudou-se da microárea (enviar ao histórico)
      </button>
    );
  return (
    <div className="mt-3 space-y-2 rounded-xl bg-muted p-3">
      <div>
        <label className="label">Data da mudança</label>
        <input type="date" className="input" value={data} onChange={(e) => setData(e.target.value)} />
      </div>
      <div>
        <label className="label">Para onde / observação</label>
        <input
          className="input"
          value={motivo}
          maxLength={200}
          onChange={(e) => setMotivo(e.target.value)}
          placeholder="Ex: mudou para outro bairro"
        />
      </div>
      <div className="flex gap-2">
        <button
          className="btn-primary flex-1"
          onClick={() =>
            update((st) => ({
              ...st,
              patients: st.patients.map((x) =>
                x.id === id ? { ...x, saida: { data, motivo: motivo.trim() || undefined } } : x,
              ),
            }))
          }
        >
          Confirmar
        </button>
        <button className="btn-outline" onClick={() => setOpen(false)}>
          Cancelar
        </button>
      </div>
    </div>
  );
}

function EncerrarGestacao({ id, semanas, ativa }: { id: string; semanas: number | null; ativa: boolean }) {
  const s = useAcs();
  const mae = s.patients.find((x) => x.id === id);
  const [open, setOpen] = useState(false);
  const [tipo, setTipo] = useState<DesfechoGestacao>("finalizada");
  const [data, setData] = useState(todayISO());
  const [motivo, setMotivo] = useState("");
  const [etapa, setEtapa] = useState<"desfecho" | "bebe">("desfecho");
  const [bebe, setBebe] = useState({
    nome: "",
    sexo: "" as "" | "masculino" | "feminino",
    cpf: "",
    sus: "",
    condicoes: "",
  });
  const [err, setErr] = useState<string | null>(null);

  if (!open)
    return !ativa ? null : (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="group flex w-full items-center gap-3 rounded-2xl border-2 border-rose-500/40 bg-rose-500/5 p-4 text-left shadow-sm transition hover:border-rose-500 hover:bg-rose-500/10"
      >
        <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-rose-500 text-white shadow-sm">
          <Heart className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-sm font-bold text-foreground sm:text-base">
            Finalizar gestação / Converter para puérpera
          </div>
          <div className="text-xs text-muted-foreground">
            Registrar data do parto, migrar para puérpera e cadastrar o recém-nascido (agora ou depois)
          </div>
        </div>
        <span className="hidden shrink-0 rounded-full bg-rose-500 px-3 py-1.5 text-xs font-bold text-white sm:inline-flex">
          Converter
        </span>
        <ChevronRight className="h-5 w-5 shrink-0 text-rose-600 transition-transform group-hover:translate-x-0.5" />
      </button>
    );

  const encerrar = (converter: boolean) =>
    update((st) => ({
      ...st,
      patients: st.patients.map((x) =>
        x.id !== id
          ? x
          : {
              ...x,
              grupos: [
                ...x.grupos.filter((g) => g !== "gestante"),
                ...(converter && !x.grupos.includes("puerpera") ? (["puerpera"] as const) : []),
              ],
              gestante: undefined,
              puerperio: converter ? { parto: data, local: "domicilio", equipe: [] } : x.puerperio,
              gestacoesEncerradas: [
                ...(x.gestacoesEncerradas ?? []),
                { data, tipo, motivo: motivo.trim() || undefined, dpp: x.gestante?.dpp, semanas },
              ],
            },
      ),
    }));

  if (etapa === "bebe")
    return (
      <div className="card space-y-3 border-2 border-sky-500/40">
        <h2 className="flex items-center gap-2 font-bold">
          <Baby className="h-5 w-5 text-sky-600" /> Cadastrar recém-nascido(a)
        </h2>
        <p className="text-xs text-muted-foreground">
          Entra automaticamente em Crianças 0–24m com a marcação "Recém-nascido". Nascimento: {fmtDate(data)}. Se ainda
          não tiver os dados, clique em <strong>Cadastrar depois</strong> — a opção ficará disponível na ficha da
          puérpera.
        </p>
        <div>
          <label className="label">Nome do bebê *</label>
          <input
            className="input"
            value={bebe.nome}
            maxLength={120}
            onChange={(e) => setBebe({ ...bebe, nome: e.target.value })}
          />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="label">Sexo *</label>
            <select
              className="input"
              value={bebe.sexo}
              onChange={(e) => setBebe({ ...bebe, sexo: e.target.value as typeof bebe.sexo })}
            >
              <option value="">Selecione</option>
              <option value="feminino">Feminino</option>
              <option value="masculino">Masculino</option>
            </select>
          </div>
          <div>
            <label className="label">CPF (se já tiver)</label>
            <input
              inputMode="numeric"
              className="input"
              value={bebe.cpf}
              onChange={(e) => setBebe({ ...bebe, cpf: formatCpf(e.target.value) })}
            />
          </div>
          <div>
            <label className="label">Cartão SUS</label>
            <input
              inputMode="numeric"
              className="input"
              value={bebe.sus}
              maxLength={20}
              onChange={(e) => setBebe({ ...bebe, sus: e.target.value })}
            />
          </div>
        </div>
        <div>
          <label className="label">Condições especiais / alergias</label>
          <textarea
            className="input min-h-16 py-2"
            value={bebe.condicoes}
            maxLength={2000}
            onChange={(e) => setBebe({ ...bebe, condicoes: e.target.value })}
          />
        </div>
        {err && <p className="text-sm font-semibold text-destructive">{err}</p>}
        <div className="flex gap-2">
          <button
            className="btn-primary flex-1"
            onClick={() => {
              if (bebe.nome.trim().length < 2) return setErr("Informe o nome do bebê.");
              if (!bebe.sexo) return setErr("Selecione o sexo do bebê.");
              const sexo: "masculino" | "feminino" = bebe.sexo;
              const bebeId = uid();
              update((st) => ({
                ...st,
                patients: [
                  ...st.patients.map((x) => (x.id === id ? { ...x, filhoId: bebeId } : x)),
                  {
                    id: bebeId,
                    maeId: id,
                    nome: bebe.nome.trim(),
                    nascimento: data,
                    sexo,
                    nomeMae: mae?.nome,
                    cpf: bebe.cpf,
                    sus: bebe.sus || undefined,
                    contato: mae?.contato,
                    endereco: mae?.endereco,
                    microarea: mae?.microarea,
                    grupos: ["crianca"],
                    condicoes: bebe.condicoes.trim() ? bebe.condicoes.trim() : `Filho(a) de ${mae?.nome ?? ""}`,
                    vacinas: {},
                  },
                ],
              }));
              setOpen(false);
              setEtapa("desfecho");
            }}
          >
            Salvar bebê
          </button>
          <button
            className="btn-outline"
            onClick={() => {
              setOpen(false);
              setEtapa("desfecho");
            }}
          >
            Cadastrar depois
          </button>
        </div>
      </div>
    );

  return (
    <div className="card space-y-3 border-2 border-rose-500/40">
      <div className="flex items-center gap-2">
        <div className="grid h-8 w-8 place-items-center rounded-lg bg-rose-500/15 text-rose-600">
          <Heart className="h-4 w-4" />
        </div>
        <h2 className="font-bold">Finalizar gestação / Converter para puérpera</h2>
      </div>
      <div className="grid gap-2">
        {(Object.keys(DESFECHO_LABEL) as DesfechoGestacao[]).map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => setTipo(k)}
            className={`rounded-xl border px-3 py-2 text-left text-sm font-semibold ${
              tipo === k ? "border-primary bg-accent text-accent-foreground" : "bg-card"
            }`}
          >
            {DESFECHO_LABEL[k]}
          </button>
        ))}
      </div>
      <div>
        <label className="label">{tipo === "interrompida" ? "Data" : "Data do parto"}</label>
        <input type="date" className="input" value={data} onChange={(e) => setData(e.target.value)} />
      </div>
      <div>
        <label className="label">{tipo === "finalizada" ? "Observação" : "Motivo"}</label>
        <textarea
          className="input min-h-20 py-2"
          value={motivo}
          maxLength={500}
          onChange={(e) => setMotivo(e.target.value)}
          placeholder={tipo === "antecipada" ? "Ex: pré-eclâmpsia, bolsa rompeu com 34 semanas" : ""}
        />
      </div>
      <div className="flex gap-2">
        <button
          className="btn-primary flex-1"
          onClick={() => {
            const converter = tipo !== "interrompida";
            encerrar(converter);
            if (converter) setEtapa("bebe");
            else setOpen(false);
          }}
        >
          {tipo === "interrompida" ? "Confirmar" : "Converter para puérpera"}
        </button>
        <button className="btn-outline" onClick={() => setOpen(false)}>
          Cancelar
        </button>
      </div>
    </div>
  );
}

function setPaciente(id: string, fn: (p: Patient) => Patient) {
  update((st) => ({ ...st, patients: st.patients.map((x) => (x.id === id ? fn(x) : x)) }));
}

function GestanteCard({ p }: { p: Patient }) {
  const ig = gestIG(p);
  const sem = ig?.semanas ?? 0;
  const dpp = gestDpp(p);
  const ex = p.gestante?.exames ?? {};
  const setG = (patch: Partial<NonNullable<Patient["gestante"]>>) =>
    setPaciente(p.id, (x) => ({ ...x, gestante: { ...x.gestante, ...patch } }));
  return (
    <section className="card space-y-3">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <div>
          <div className="label">Idade gestacional</div>
          <div className={`font-display text-lg font-bold ${sem >= 40 ? "text-destructive" : "text-primary"}`}>
            {igLabel(ig)}
          </div>
        </div>
        <div>
          <div className="label">DPP</div>
          <div className="font-display text-lg font-bold">{fmtDate(dpp)}</div>
        </div>
        <div>
          <div className="label">DUM</div>
          <div className="font-semibold">{fmtDate(p.gestante?.dum)}</div>
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-semibold">Captação precoce (até 12 semanas)</span>
        <SimNao value={p.gestante?.captacaoPrecoce} onChange={(v) => setG({ captacaoPrecoce: v })} />
      </div>
      <div className="space-y-2">
        <div className="label">Exames e vacina</div>
        {EXAMES_GESTANTE.map((e) => (
          <div key={e.id} className="flex items-center justify-between gap-2 border-b pb-2 last:border-0">
            <span className="text-sm">{e.nome}</span>
            <SimNao value={ex[e.id]} onChange={(v) => setG({ exames: { ...ex, [e.id]: v } })} />
          </div>
        ))}
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm">
            dTpa (a partir da 20ª semana)
            {sem < 20 && <span className="block text-xs text-muted-foreground">Libera com 20 semanas</span>}
          </span>
          <SimNao
            disabled={sem < 20}
            value={p.vacinas["g_dtpa"] ? true : sem >= 20 ? false : undefined}
            onChange={(v) =>
              setPaciente(p.id, (x) => {
                const vac = { ...x.vacinas };
                if (v) vac["g_dtpa"] = vac["g_dtpa"] ?? todayISO();
                else delete vac["g_dtpa"];
                return { ...x, vacinas: vac };
              })
            }
          />
        </div>
      </div>
    </section>
  );
}

function PuerperioCard({ p, onEncerrar }: { p: Patient; onEncerrar: () => void }) {
  const [dataPartoManual, setDataPartoManual] = useState(todayISO());
  const st = puerperioStatus(p);

  if (!st || !p.puerperio) {
    return (
      <section className="card space-y-3 border-rose-500/40">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-bold">Acompanhamento puerperal</h2>
          <button type="button" onClick={onEncerrar} className="btn-outline min-h-9 px-3 text-xs">
            <UserCheck className="h-4 w-4" /> Voltar ao público normal
          </button>
        </div>
        <p className="text-xs text-muted-foreground">
          Informe a data do parto para ativar o prazo da 1ª consulta puerperal (30 dias) e o acompanhamento dos 42 dias.
        </p>
        <div className="flex flex-wrap items-end gap-2">
          <div className="flex-1">
            <label className="label">Data do parto</label>
            <input
              type="date"
              className="input"
              value={dataPartoManual}
              onChange={(e) => setDataPartoManual(e.target.value)}
            />
          </div>
          <button
            type="button"
            disabled={!dataPartoManual}
            className="btn-primary"
            onClick={() =>
              setPaciente(p.id, (x) => ({
                ...x,
                puerperio: { parto: dataPartoManual, local: "domicilio", equipe: [] },
              }))
            }
          >
            Salvar data do parto
          </button>
        </div>
      </section>
    );
  }

  const pu = p.puerperio;
  const equipeAtual = pu.equipe ?? [];
  const setP = (patch: Partial<NonNullable<Patient["puerperio"]>>) =>
    setPaciente(p.id, (x) => ({ ...x, puerperio: { ...pu, ...patch } }));

  const toggleMembro = (key: EquipePuerperio) => {
    const next = equipeAtual.includes(key)
      ? equipeAtual.filter((k) => k !== key)
      : [...equipeAtual, key];
    setP({ equipe: next });
  };

  const cor =
    st.status === "concluida"
      ? "border-success/40 bg-success-soft"
      : st.status === "atraso"
        ? "border-destructive/40 bg-danger-soft"
        : st.restam <= 7
          ? "border-warning/40 bg-warning-soft"
          : "";

  return (
    <section className={`card space-y-3 ${cor}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-bold">1ª consulta puerperal e do RN</h2>
          <p className="text-xs text-muted-foreground">
            Parto em {fmtDate(pu.parto)} ({st.diasPosParto} dias pós-parto) · prazo de 30 dias: {fmtDate(st.limite)}
          </p>
        </div>
        <span className="text-sm font-bold">
          {st.status === "concluida"
            ? "Concluída"
            : st.status === "atraso"
              ? `Em atraso (${-st.restam} dias)`
              : `Pendente · faltam ${st.restam} dias`}
        </span>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div>
          <label className="label">Data prevista / realizada</label>
          <input
            type="date"
            className="input bg-card"
            value={pu.consultaPrevista ?? ""}
            onChange={(e) => setP({ consultaPrevista: e.target.value || undefined })}
          />
        </div>
        <div>
          <label className="label">Local</label>
          <select
            className="input bg-card"
            value={pu.local ?? "domicilio"}
            onChange={(e) => setP({ local: e.target.value as "domicilio" | "posto" })}
          >
            <option value="domicilio">Domicílio</option>
            <option value="posto">Posto de Saúde</option>
          </select>
        </div>
        <div>
          <label className="label">Realizada?</label>
          <SimNao value={pu.concluida ?? false} onChange={(v) => setP({ concluida: v })} />
        </div>
      </div>

      <div className="space-y-2 border-t pt-3">
        <label className="label">Quem realizou a visita / consulta (marque os presentes)</label>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {EQUIPE_PUERPERIO.map((m) => {
            const marcado = equipeAtual.includes(m.key);
            return (
              <label
                key={m.key}
                className={`flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 text-xs font-bold transition ${
                  marcado
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-border bg-card text-muted-foreground hover:border-primary/40"
                }`}
              >
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-primary"
                  checked={marcado}
                  onChange={() => toggleMembro(m.key)}
                />
                <span className="truncate">{m.label}</span>
              </label>
            );
          })}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3">
        <span className="text-xs text-muted-foreground">
          {st.encerramentoSugerido
            ? "Já completou 42+ dias pós-parto — período puerperal finalizado."
            : "Ao finalizar o período puerperal (42 dias), retorne a paciente ao público normal."}
        </span>
        <button
          type="button"
          onClick={onEncerrar}
          className={`min-h-9 px-3 text-xs font-bold ${
            st.encerramentoSugerido ? "btn-primary" : "btn-outline bg-card"
          }`}
        >
          <UserCheck className="h-4 w-4" /> Voltar ao público normal
        </button>
      </div>
    </section>
  );
}

function PeriodicaCard({ p }: { p: Patient }) {
  const s = useAcs();
  const st = periodicaStatus(s, p);
  if (!st) return null;
  const acompanhamento = consultaStats(s, p);
  const cor =
    st.nivel === "verde"
      ? "border-success/40 bg-success-soft text-success"
      : st.nivel === "amarelo"
        ? "border-warning/40 bg-warning-soft text-warning"
        : "border-destructive/40 bg-danger-soft text-destructive";
  return (
    <section className={`card flex flex-wrap items-center gap-3 ${cor}`}>
      <div className="min-w-0 flex-1">
        <div className="text-xs font-bold uppercase tracking-wide">
          Consulta periódica · a cada {st.prazo === 180 ? "6 meses" : "1 ano"}
        </div>
        <div className="font-display text-xl font-bold">
          {!st.ultima
            ? "Sem consulta registrada"
            : st.restam < 0
              ? `Atrasada há ${-st.restam} dias`
              : `Faltam ${st.restam} dias`}
        </div>
        <div className="text-xs text-foreground">Última consulta médica/enfermagem: {fmtDate(st.ultima)}</div>
        <div className="mt-1 text-xs font-semibold text-foreground">
          Consultas odontológicas registradas: {acompanhamento.odontologicasTotal}
        </div>
      </div>
      <div>
        <label className="label">Data da última consulta</label>
        <input
          type="date"
          className="input"
          value={p.ultimaConsulta ?? ""}
          onChange={(e) => setPaciente(p.id, (x) => ({ ...x, ultimaConsulta: e.target.value || undefined }))}
        />
      </div>
    </section>
  );
}

function VinculoFamiliar({ paciente, tipo }: { paciente: Patient; tipo: "mae" | "filho" }) {
  const Icon = tipo === "mae" ? HeartHandshake : Baby;
  return (
    <Link
      to="/pacientes/$id"
      params={{ id: paciente.id }}
      className="card flex items-center gap-3 border-primary/30 transition hover:border-primary"
    >
      <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-info-soft text-info">
        <Icon className="h-5 w-5" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="text-xs font-semibold text-muted-foreground">
          {tipo === "mae" ? "Mãe vinculada" : "Recém-nascido / Filho(a) vinculado"}
        </div>
        <div className="truncate font-bold">{paciente.nome}</div>
      </div>
      <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
    </Link>
  );
}
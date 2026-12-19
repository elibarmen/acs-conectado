import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import {
  ArrowLeft,
  AlertTriangle,
  Baby,
  ChevronRight,
  HeartHandshake,
  Home,
  MessageCircle,
  Pencil,
  Trash2,
  Syringe,
  Stethoscope,
  Check,
  X,
} from "lucide-react";
import { PatientForm } from "@/components/PatientForm";
import { SimNao } from "@/components/SimNao";
import {
  PROF_LABEL,
  STATUS_LABEL,
  TIPO_VISITA_LABEL,
  DESFECHO_VISITA_LABEL,
  VACINAS,
  VACINAS_GESTANTE,
  DESFECHO_LABEL,
  consultaStats,
  gestStats,
  ageLabel,
  ageMonths,
  fmtDate,
  groupLabel,
  sameMonth,
  todayISO,
  uid,
  update,
  useAcs,
  visitasDoPaciente,
  visibleGroups,
  waLink,
  EXAMES_GESTANTE,
  formatCpf,
  gestDpp,
  gestIG,
  igLabel,
  isChild024,
  isElderly,
  isRN,
  periodicaStatus,
  puerperioStatus,
  type DesfechoGestacao,
  type DesfechoVisita,
  type Patient,
  type Profissional,
  type StatusConsulta,
  type TipoVisita,
} from "@/lib/acs";

export const Route = createFileRoute("/pacientes/$id")({
  head: () => ({
    meta: [
      { title: "Ficha do paciente — ACS Conectado" },
      { name: "description", content: "Ficha com consultas, visitas, vacinas e condições especiais do paciente." },
      { property: "og:title", content: "Ficha do paciente — ACS Conectado" },
      { property: "og:description", content: "Ficha com consultas, visitas, vacinas e condições especiais do paciente." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Ficha,
});

type FichaTab = "consultas" | "visitas" | "vacinas" | "dados";

function Ficha() {
  const { id } = Route.useParams();
  const s = useAcs();
  const nav = useNavigate();
  const p = s.patients.find((x) => x.id === id);
  const [edit, setEdit] = useState(false);
  const [tab, setTab] = useState<FichaTab>("consultas");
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
  const cs = s.consultas.filter((c) => c.patientId === p.id).sort((a, b) => b.data.localeCompare(a.data));
  const visitas = visitasDoPaciente(s, p.id);
  const visitasMes = visitas.filter((v) => sameMonth(v.data) && v.desfecho === "realizada").length;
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
  const tabs: FichaTab[] = listaVac.length
    ? ["consultas", "visitas", "vacinas", "dados"]
    : ["consultas", "visitas", "dados"];

  if (edit)
    return (
      <div className="space-y-4">
        <button onClick={() => setEdit(false)} className="btn-outline">
          <ArrowLeft className="h-4 w-4" /> Cancelar
        </button>
        <PatientForm
          initial={p}
          submitLabel="Salvar alterações"
          onSubmit={(d) => {
            update((st) => ({ ...st, patients: st.patients.map((x) => (x.id === p.id ? { ...x, ...d } : x)) }));
            setEdit(false);
          }}
        />
      </div>
    );

  return (
    <div className="space-y-4">
      <Link to="/pacientes" className="inline-flex items-center gap-1 text-sm font-semibold text-muted-foreground">
        <ArrowLeft className="h-4 w-4" /> Pacientes
      </Link>
      <header className="card">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
          <div className="min-w-0">
            <h1 className="text-xl font-bold md:text-2xl">{p.nome}</h1>
            <p className="text-sm text-muted-foreground">
              {ageLabel(p.nascimento)} · nasc. {fmtDate(p.nascimento)} · CPF {p.cpf}
            </p>
            {p.sus && <p className="text-sm text-muted-foreground">SUS {p.sus}</p>}
            <div className="mt-2 flex flex-wrap gap-1">
              {isRN(p) && <span className="chip bg-warning-soft text-warning">Recém-nascido</span>}
              {isChild024(p) && !isRN(p) && <span className="chip bg-info-soft text-info">Criança 0–24m</span>}
              {visibleGroups(p).map((g) => (
                <span key={g} className="chip">
                  {groupLabel(g)}
                </span>
              ))}
            </div>
          </div>
          <button onClick={() => setEdit(true)} className="btn-outline px-3" aria-label="Editar">
            <Pencil className="h-4 w-4" />
          </button>
        </div>
        {p.contato && (
          <a
            href={waLink(p.contato, `Olá, ${p.nome.split(" ")[0]}! Aqui é seu Agente Comunitário de Saúde. `)}
            target="_blank"
            rel="noreferrer"
            className="btn-whatsapp mt-3 w-full sm:w-auto"
          >
            <MessageCircle className="h-4 w-4" /> WhatsApp {p.contato}
          </a>
        )}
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

      {gest && <GestanteCard p={p} />}
      <PuerperioCard p={p} />
      <PeriodicaCard p={p} />
      {!p.saida && <EncerrarGestacao id={p.id} ativa={!!gest} semanas={gest?.semanas ?? null} />}

      {semConsultaMes && (
        <div className="flex items-center gap-3 rounded-2xl border border-destructive/30 bg-danger-soft p-3 text-sm font-semibold text-destructive">
          <AlertTriangle className="h-5 w-5 shrink-0" /> Sem consulta realizada neste mês (meta: 1 por mês).
        </div>
      )}

      <div className={`grid gap-1 rounded-xl bg-muted p-1 ${tabs.length === 4 ? "grid-cols-4" : "grid-cols-3"}`}>
        {tabs.map((t) => (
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
                className="btn-outline w-full"
                onClick={() => {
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
                        titulo: `Agendar pré-natal${dias.length > 1 ? ` (${i + 1}ª do mês)` : ""} — ${p.nome}`,
                        patientId: p.id,
                        prazo: iso(d),
                        done: false,
                      })),
                    ],
                  }));
                  alert(`${dias.length} lembrete(s) criado(s) em Tarefas.`);
                }}
              >
                Criar lembretes do mês ({gest.metaMes} consulta{gest.metaMes > 1 ? "s" : ""})
              </button>
            </div>
          )}
          <NovaConsulta patient={p} consultas={cs} />
          {cs.map((c) => (
            <div key={c.id} className="card flex items-start gap-3">
              <Stethoscope className="mt-0.5 h-5 w-5 shrink-0 text-secondary" />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold">{PROF_LABEL[c.profissional]}</span>
                  <StatusBadge s={c.status} />
                </div>
                <div className="text-xs text-muted-foreground">{fmtDate(c.data)}</div>
                {(c.pa || c.peso || c.altura) && (
                  <p className="mt-1 text-xs font-semibold">
                    {[c.pa && `PA ${c.pa}`, c.peso && `Peso ${c.peso} kg`, c.altura && `Altura ${c.altura} cm`]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                )}
                {c.observacao && <p className="mt-1 text-sm">{c.observacao}</p>}
                <select
                  className="mt-2 rounded-lg border bg-card px-2 py-1 text-xs"
                  value={c.status}
                  onChange={(e) =>
                    update((st) => ({
                      ...st,
                      consultas: st.consultas.map((x) =>
                        x.id === c.id ? { ...x, status: e.target.value as StatusConsulta } : x,
                      ),
                    }))
                  }
                >
                  {Object.entries(STATUS_LABEL).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </div>
              <button
                aria-label="Excluir"
                onClick={() => update((st) => ({ ...st, consultas: st.consultas.filter((x) => x.id !== c.id) }))}
                className="p-1 text-muted-foreground hover:text-destructive"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
          {cs.length === 0 && <p className="text-sm text-muted-foreground">Nenhuma consulta registrada.</p>}
        </div>
      )}

      {tab === "visitas" && (
        <div className="space-y-3">
          <div className="card flex flex-wrap items-center justify-between gap-2 text-sm">
            <div>
              <div className="font-semibold">Histórico de visitas domiciliares</div>
              <div className="text-xs text-muted-foreground">
                Última visita: {visitas[0] ? fmtDate(visitas[0].data) : "nenhuma"}
              </div>
            </div>
            <div className="flex gap-2">
              <span className="chip bg-success-soft text-success">{visitasMes} neste mês</span>
              <span className="chip">{visitas.length} no total</span>
            </div>
          </div>
          <NovaVisita patientId={p.id} />
          {visitas.map((v) => (
            <div key={v.id} className="card flex items-start gap-3">
              <Home className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold">{TIPO_VISITA_LABEL[v.tipo]}</span>
                  <DesfechoVisitaBadge d={v.desfecho} />
                </div>
                <div className="text-xs text-muted-foreground">{fmtDate(v.data)}</div>
                {v.observacao && <p className="mt-1 whitespace-pre-wrap text-sm">{v.observacao}</p>}
              </div>
              <button
                aria-label="Excluir visita"
                onClick={() =>
                  update((st) => ({
                    ...st,
                    visitas: (st.visitas ?? []).filter((x) => x.id !== v.id),
                  }))
                }
                className="p-1 text-muted-foreground hover:text-destructive"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
          {visitas.length === 0 && (
            <p className="text-sm text-muted-foreground">Nenhuma visita domiciliar registrada para este paciente.</p>
          )}
        </div>
      )}

      {tab === "vacinas" && (
        <div className="space-y-2">
          <p className="text-sm text-muted-foreground">
            {listaVac.filter((v) => p.vacinas[v.id]).length}/{listaVac.length} tomadas. Toque para marcar; ajuste a data
            de aplicação.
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
          <Row k="Sexo" v={p.sexo === "feminino" ? "Feminino" : p.sexo === "masculino" ? "Masculino" : undefined} />
          <Row k="Nome da mãe" v={p.nomeMae} />
          <Row k="Endereço" v={p.endereco} />
          <Row k="Microárea" v={p.microarea} />
          <Row k="Contato" v={p.contato} />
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
                  visitas: (st.visitas ?? []).filter((v) => v.patientId !== p.id),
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
  );
}

const Row = ({ k, v }: { k: string; v?: string | undefined }) => (
  <div className="flex justify-between gap-4 border-b pb-2 last:border-0">
    <span className="text-muted-foreground">{k}</span>
    <span className="text-right font-semibold">{v || "—"}</span>
  </div>
);

function StatusBadge({ s }: { s: StatusConsulta }) {
  const cls =
    s === "realizada"
      ? "bg-success-soft text-success"
      : s === "agendada"
        ? "bg-info-soft text-info"
        : "bg-danger-soft text-destructive";
  return <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${cls}`}>{STATUS_LABEL[s]}</span>;
}

function DesfechoVisitaBadge({ d }: { d: DesfechoVisita }) {
  const cls =
    d === "realizada"
      ? "bg-success-soft text-success"
      : d === "ausente"
        ? "bg-warning-soft text-warning"
        : "bg-danger-soft text-destructive";
  return <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${cls}`}>{DESFECHO_VISITA_LABEL[d]}</span>;
}

function NovaVisita({ patientId }: { patientId: string }) {
  const [open, setOpen] = useState(false);
  const [data, setData] = useState(todayISO());
  const [tipo, setTipo] = useState<TipoVisita>("rotina");
  const [desfecho, setDesfecho] = useState<DesfechoVisita>("realizada");
  const [obs, setObs] = useState("");

  if (!open)
    return (
      <button onClick={() => setOpen(true)} className="btn-primary w-full">
        + Registrar visita domiciliar
      </button>
    );

  return (
    <div className="card space-y-3">
      <div className="grid gap-3 sm:grid-cols-3">
        <div>
          <label className="label">Data da visita</label>
          <input type="date" className="input" value={data} onChange={(e) => setData(e.target.value)} />
        </div>
        <div>
          <label className="label">Tipo</label>
          <select className="input" value={tipo} onChange={(e) => setTipo(e.target.value as TipoVisita)}>
            {Object.entries(TIPO_VISITA_LABEL).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">Situação</label>
          <select className="input" value={desfecho} onChange={(e) => setDesfecho(e.target.value as DesfechoVisita)}>
            {Object.entries(DESFECHO_VISITA_LABEL).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div>
        <label className="label">Observações da visita</label>
        <textarea
          className="input min-h-20 py-2"
          value={obs}
          maxLength={500}
          placeholder="Ex: aferição de PA orientada, receita entregue, agendado retorno na UBS..."
          onChange={(e) => setObs(e.target.value)}
        />
      </div>
      <div className="flex gap-2">
        <button
          className="btn-primary flex-1"
          disabled={!data}
          onClick={() => {
            update((st) => ({
              ...st,
              visitas: [
                ...(st.visitas ?? []),
                {
                  id: uid(),
                  patientId,
                  data,
                  tipo,
                  desfecho,
                  observacao: obs.trim() || undefined,
                },
              ],
            }));
            setObs("");
            setOpen(false);
          }}
        >
          Salvar visita
        </button>
        <button className="btn-outline" onClick={() => setOpen(false)}>
          Cancelar
        </button>
      </div>
    </div>
  );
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
          <label className="label">PA</label>
          <input className="input" value={pa} maxLength={10} placeholder="120/80" onChange={(e) => setPa(e.target.value)} />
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
      <button className="btn-outline w-full" onClick={() => setOpen(true)}>
        Finalizar gestação / Converter para puérpera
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
              puerperio: converter ? { parto: data, local: "domicilio" } : x.puerperio,
              gestacoesEncerradas: [
                ...(x.gestacoesEncerradas ?? []),
                { data, tipo, motivo: motivo.trim() || undefined, dpp: x.gestante?.dpp, semanas },
              ],
            },
      ),
    }));

  if (etapa === "bebe")
    return (
      <div className="card space-y-3 border-primary/40">
        <h2 className="font-bold">Cadastrar recém-nascido(a)</h2>
        <p className="text-xs text-muted-foreground">
          Entra automaticamente em Crianças 0–24m com a marcação "Recém-nascido". Nascimento: {fmtDate(data)}.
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
            Depois
          </button>
        </div>
      </div>
    );

  return (
    <div className="card space-y-3">
      <h2 className="font-bold">Finalizar gestação</h2>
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
          <div className="font-display text-lg font-bold text-primary">{igLabel(ig)}</div>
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

function PuerperioCard({ p }: { p: Patient }) {
  const st = puerperioStatus(p);
  if (!st || !p.puerperio) return null;
  const pu = p.puerperio;
  const setP = (patch: Partial<NonNullable<Patient["puerperio"]>>) =>
    setPaciente(p.id, (x) => ({ ...x, puerperio: { ...pu, ...patch } }));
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
        <h2 className="font-bold">1ª consulta puerperal e do RN</h2>
        <span className="text-sm font-bold">
          {st.status === "concluida"
            ? "Concluída"
            : st.status === "atraso"
              ? `Em atraso (${-st.restam} dias)`
              : `Pendente · faltam ${st.restam} dias`}
        </span>
      </div>
      <p className="text-xs text-muted-foreground">
        Parto em {fmtDate(pu.parto)} · prazo da equipe ESF (médico, enfermeira, ACS, técnico): {fmtDate(st.limite)}
      </p>
      <div className="grid gap-3 sm:grid-cols-3">
        <div>
          <label className="label">Data prevista</label>
          <input
            type="date"
            className="input"
            value={pu.consultaPrevista ?? ""}
            onChange={(e) => setP({ consultaPrevista: e.target.value || undefined })}
          />
        </div>
        <div>
          <label className="label">Local</label>
          <select
            className="input"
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
          {tipo === "mae" ? "Mãe vinculada" : "Recém-nascido vinculado"}
        </div>
        <div className="truncate font-bold">{paciente.nome}</div>
      </div>
      <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
    </Link>
  );
}
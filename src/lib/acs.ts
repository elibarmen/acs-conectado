import { useSyncExternalStore } from "react";

export type GroupKey = "gestante" | "crianca" | "hipertenso" | "diabetico" | "idoso" | "acamado" | "domiciliado";
export const GROUPS: { key: GroupKey; label: string; short: string }[] = [
  { key: "gestante", label: "Gestantes", short: "Gestante" },
  { key: "crianca", label: "Crianças 0–24m", short: "Criança" },
  { key: "hipertenso", label: "Hipertensos", short: "Hipertenso" },
  { key: "diabetico", label: "Diabéticos", short: "Diabético" },
  { key: "idoso", label: "Idosos", short: "Idoso" },
  { key: "acamado", label: "Acamados", short: "Acamado" },
  { key: "domiciliado", label: "Domiciliados", short: "Domiciliado" },
];
export const groupLabel = (k: string) => GROUPS.find((g) => g.key === k)?.short ?? k;

export type Patient = {
  id: string;
  nome: string;
  nascimento: string;
  cpf: string;
  sus?: string | undefined;
  contato?: string | undefined;
  endereco?: string | undefined;
  microarea?: string | undefined;
  grupos: GroupKey[];
  gestante?: { dpp?: string | undefined; igSemanas?: string | undefined; preNatal?: string | undefined } | undefined;
  cuidados?: { observacoes?: string | undefined; frequencia?: string | undefined } | undefined;
  condicoes?: string | undefined;
  vacinas: Record<string, string>;
  /** Preenchido quando o paciente se mudou da microárea. */
  saida?: { data: string; motivo?: string | undefined } | undefined;
  gestacoesEncerradas?: GestacaoEncerrada[] | undefined;
};
export type DesfechoGestacao = "finalizada" | "antecipada" | "interrompida";
export const DESFECHO_LABEL: Record<DesfechoGestacao, string> = {
  finalizada: "Parto a termo (finalizada)",
  antecipada: "Parto antecipado / prematuro",
  interrompida: "Gestação interrompida (perda)",
};
export type GestacaoEncerrada = { data: string; tipo: DesfechoGestacao; motivo?: string | undefined; dpp?: string | undefined; semanas?: number | null | undefined };
export type Profissional = "medico" | "enfermeiro" | "dentista";
export const PROF_LABEL: Record<Profissional, string> = { medico: "Médico(a)", enfermeiro: "Enfermeiro(a)", dentista: "Dentista" };
export type StatusConsulta = "realizada" | "agendada" | "falta";
export const STATUS_LABEL: Record<StatusConsulta, string> = { realizada: "Realizada", agendada: "Agendada", falta: "Falta" };
export type Consulta = { id: string; patientId: string; data: string; profissional: Profissional; status: StatusConsulta; observacao?: string | undefined };
export type Tarefa = { id: string; titulo: string; patientId?: string | undefined; prazo?: string | undefined; hora?: string | undefined; done: boolean };
export type Grupo = { id: string; nome: string; categoria: GroupKey; data: string; hora?: string | undefined; local?: string | undefined; participantes: string[] };
export type State = { patients: Patient[]; consultas: Consulta[]; tarefas: Tarefa[]; grupos: Grupo[] };

export const VACINAS_GESTANTE: { id: string; nome: string; quando: string }[] = [
  { id: "g_dtpa", nome: "dTpa (tríplice bacteriana acelular)", quando: "A partir da 20ª semana, em toda gestação" },
  { id: "g_dt", nome: "dT (dupla adulto)", quando: "Conforme histórico vacinal" },
  { id: "g_hepb1", nome: "Hepatite B – 1ª dose", quando: "Se não vacinada" },
  { id: "g_hepb2", nome: "Hepatite B – 2ª dose", quando: "30 dias após a 1ª" },
  { id: "g_hepb3", nome: "Hepatite B – 3ª dose", quando: "6 meses após a 1ª" },
  { id: "g_influenza", nome: "Influenza", quando: "Qualquer idade gestacional" },
  { id: "g_covid", nome: "COVID-19", quando: "Qualquer idade gestacional" },
];

/** Semanas de gestação hoje: pela DPP (40 sem.) ou, sem DPP, pelo valor cadastrado. */
export function gestWeeks(p: Patient): number | null {
  if (p.gestante?.dpp) {
    const dias = (new Date(p.gestante.dpp + "T00:00:00").getTime() - new Date(todayISO() + "T00:00:00").getTime()) / 86400000;
    return Math.max(0, Math.min(42, Math.floor(40 - dias / 7)));
  }
  const n = Number(p.gestante?.igSemanas);
  return Number.isFinite(n) && n > 0 ? n : null;
}

export function gestStats(s: State, p: Patient) {
  const semanas = gestWeeks(p);
  const inicio = p.gestante?.dpp
    ? new Date(new Date(p.gestante.dpp + "T00:00:00").getTime() - 280 * 86400000).toISOString().slice(0, 10)
    : "0000";
  const feitas = s.consultas.filter((c) => c.patientId === p.id && c.status === "realizada" && c.data >= inicio);
  const metaMes = semanas != null && semanas >= 30 ? 2 : 1;
  return {
    semanas,
    total: feitas.length,
    dentista: feitas.some((c) => c.profissional === "dentista"),
    mes: feitas.filter((c) => sameMonth(c.data)).length,
    metaMes,
  };
}

export const VACINAS: { id: string; nome: string; meses: number }[] = [
  { id: "bcg", nome: "BCG", meses: 0 },
  { id: "hepb", nome: "Hepatite B (ao nascer)", meses: 0 },
  { id: "penta1", nome: "Pentavalente – 1ª dose", meses: 2 },
  { id: "vip1", nome: "VIP (poliomielite) – 1ª dose", meses: 2 },
  { id: "pneumo1", nome: "Pneumocócica 10V – 1ª dose", meses: 2 },
  { id: "rota1", nome: "Rotavírus – 1ª dose", meses: 2 },
  { id: "menc1", nome: "Meningocócica C – 1ª dose", meses: 3 },
  { id: "penta2", nome: "Pentavalente – 2ª dose", meses: 4 },
  { id: "vip2", nome: "VIP – 2ª dose", meses: 4 },
  { id: "pneumo2", nome: "Pneumocócica 10V – 2ª dose", meses: 4 },
  { id: "rota2", nome: "Rotavírus – 2ª dose", meses: 4 },
  { id: "menc2", nome: "Meningocócica C – 2ª dose", meses: 5 },
  { id: "penta3", nome: "Pentavalente – 3ª dose", meses: 6 },
  { id: "vip3", nome: "VIP – 3ª dose", meses: 6 },
  { id: "influenza", nome: "Influenza", meses: 6 },
  { id: "covid", nome: "COVID-19", meses: 6 },
  { id: "fa", nome: "Febre Amarela", meses: 9 },
  { id: "pneumoR", nome: "Pneumocócica 10V – reforço", meses: 12 },
  { id: "mencR", nome: "Meningocócica C/ACWY – reforço", meses: 12 },
  { id: "scr1", nome: "Tríplice viral – 1ª dose", meses: 12 },
  { id: "dtp1", nome: "DTP – 1º reforço", meses: 15 },
  { id: "vop1", nome: "VOP/VIP – 1º reforço", meses: 15 },
  { id: "hepa", nome: "Hepatite A", meses: 15 },
  { id: "tetra", nome: "Tetra viral / SCR 2ª dose", meses: 15 },
  { id: "varicela", nome: "Varicela", meses: 15 },
];

export const todayISO = () => {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};
const shift = (days: number) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};
export const uid = () => Math.random().toString(36).slice(2, 10);
export const ageMonths = (iso: string) => {
  const b = new Date(iso + "T00:00:00");
  const n = new Date();
  let m = (n.getFullYear() - b.getFullYear()) * 12 + (n.getMonth() - b.getMonth());
  if (n.getDate() < b.getDate()) m--;
  return Math.max(0, m);
};
export const ageLabel = (iso: string) => {
  const m = ageMonths(iso);
  return m <= 24 ? `${m} ${m === 1 ? "mês" : "meses"}` : `${Math.floor(m / 12)} anos`;
};
export const fmtDate = (iso?: string) => (iso ? iso.split("-").reverse().join("/") : "—");
/** Criança só pertence ao grupo enquanto tiver até 24 meses; depois sai automaticamente para o histórico. */
export const isChild = (p: Patient) => ageMonths(p.nascimento) <= 24;
export const hasGroup = (p: Patient, g: GroupKey) => (g === "crianca" ? isChild(p) : p.grupos.includes(g));
export const visibleGroups = (p: Patient) => GROUPS.map((g) => g.key).filter((g) => hasGroup(p, g));
/** Pacientes ativos na microárea (não mudaram). */
export const ativos = (s: State) => s.patients.filter((p) => !p.saida);
export const criancasEgressas = (s: State) =>
  s.patients.filter((p) => !isChild(p) && (p.grupos.includes("crianca") || ageMonths(p.nascimento) <= 36));
export const dataQueCompletou24m = (p: Patient) => {
  const d = new Date(p.nascimento + "T00:00:00");
  d.setMonth(d.getMonth() + 25);
  return d.toISOString().slice(0, 10);
};
export const sameMonth = (iso: string) => iso.slice(0, 7) === todayISO().slice(0, 7);
export const onlyDigits = (s = "") => s.replace(/\D/g, "");
export const waLink = (phone: string | undefined, text: string) => {
  const d = onlyDigits(phone);
  const num = d ? (d.startsWith("55") ? d : "55" + d) : "";
  return `https://wa.me/${num}?text=${encodeURIComponent(text)}`;
};
export const formatCpf = (v: string) =>
  onlyDigits(v).slice(0, 11).replace(/(\d{3})(\d)/, "$1.$2").replace(/(\d{3})(\d)/, "$1.$2").replace(/(\d{3})(\d{1,2})$/, "$1-$2");

function seed(): State {
  const p = (x: Partial<Patient> & Pick<Patient, "id" | "nome" | "nascimento" | "cpf">): Patient => ({ grupos: [], vacinas: {}, ...x });
  return {
    patients: [
      p({ id: "p1", nome: "Maria Aparecida Souza", nascimento: "1994-03-12", cpf: "123.456.789-00", contato: "(11) 98888-1111", endereco: "Rua das Flores, 120", microarea: "03", grupos: ["gestante"], gestante: { dpp: shift(90), igSemanas: "27", preNatal: "6 consultas realizadas" }, condicoes: "Alergia a dipirona." }),
      p({ id: "p2", nome: "Davi Lucas Souza", nascimento: shift(-240), cpf: "234.567.890-11", contato: "(11) 98888-1111", endereco: "Rua das Flores, 120", microarea: "03", grupos: ["crianca"], condicoes: "Sopro cardíaco leve — acompanhar com cardiologia. Alergia à proteína do leite de vaca.", vacinas: { bcg: shift(-238), hepb: shift(-238), penta1: shift(-180), vip1: shift(-180) } }),
      p({ id: "p3", nome: "João Batista Pereira", nascimento: "1952-07-03", cpf: "345.678.901-22", sus: "700 1234 5678 9012", contato: "(11) 97777-2222", endereco: "Av. Brasil, 45", microarea: "03", grupos: ["hipertenso", "diabetico", "idoso", "acamado"], cuidados: { observacoes: "Mudança de decúbito a cada 2h. Curativo em calcâneo.", frequencia: "Semanal" }, condicoes: "Sequela de AVC (2021). Insuficiência renal crônica estágio 2." }),
      p({ id: "p4", nome: "Ana Clara Ribeiro", nascimento: shift(-420), cpf: "456.789.012-33", contato: "(11) 96666-3333", endereco: "Travessa Sol, 8", microarea: "03", grupos: ["crianca"], vacinas: { bcg: shift(-418), hepb: shift(-418), penta1: shift(-360), vip1: shift(-360), pneumo1: shift(-360), rota1: shift(-360) } }),
      p({ id: "p5", nome: "Francisca Lima", nascimento: "1948-11-22", cpf: "567.890.123-44", contato: "(11) 95555-4444", endereco: "Rua Esperança, 300", microarea: "03", grupos: ["hipertenso", "idoso", "domiciliado"], cuidados: { frequencia: "Quinzenal", observacoes: "Dificuldade de locomoção." } }),
    ],
    consultas: [
      { id: "c1", patientId: "p2", data: shift(-35), profissional: "medico", status: "realizada" },
      { id: "c2", patientId: "p2", data: shift(5), profissional: "enfermeiro", status: "agendada" },
      { id: "c3", patientId: "p4", data: todayISO(), profissional: "enfermeiro", status: "realizada", observacao: "Puericultura em dia." },
      { id: "c4", patientId: "p1", data: shift(-10), profissional: "medico", status: "falta", observacao: "Sem transporte no dia." },
    ],
    tarefas: [
      { id: "t1", titulo: "Marcar exame de sangue do Seu João", patientId: "p3", prazo: shift(1), hora: "09:00", done: false },
      { id: "t2", titulo: "Entregar receita de losartana", patientId: "p5", prazo: shift(-1), done: false },
      { id: "t3", titulo: "Verificar caderneta de vacina do Davi", patientId: "p2", prazo: todayISO(), done: false },
    ],
    grupos: [{ id: "g1", nome: "Roda de gestantes", categoria: "gestante", data: shift(7), hora: "14:00", local: "UBS – sala 2", participantes: ["p1"] }],
  };
}

const KEY = "acs-conectado-v1";
const serverState = seed();
let state = serverState;
let loaded = false;
const listeners = new Set<() => void>();
function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) state = JSON.parse(raw);
  } catch {}
}
export function update(fn: (s: State) => State) {
  load();
  state = fn(state);
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {}
  listeners.forEach((l) => l());
}
export function useAcs() {
  return useSyncExternalStore(
    (l) => { listeners.add(l); return () => listeners.delete(l); },
    () => { load(); return state; },
    () => serverState,
  );
}

export type Alerta = { id: string; nivel: "critico" | "aviso"; titulo: string; detalhe: string; patientId?: string | undefined };
export function computeAlerts(s: State): Alerta[] {
  const out: Alerta[] = [];
  const today = todayISO();
  for (const p of ativos(s)) {
    const cs = s.consultas.filter((c) => c.patientId === p.id);
    if (isChild(p)) {
      if (!cs.some((c) => c.status === "realizada" && sameMonth(c.data)))
        out.push({ id: "m" + p.id, nivel: "critico", titulo: `${p.nome.split(" ")[0]} sem consulta neste mês`, detalhe: `Criança de ${ageLabel(p.nascimento)} — meta: 1 consulta/mês`, patientId: p.id });
      const atrasadas = VACINAS.filter((v) => v.meses <= ageMonths(p.nascimento) && !p.vacinas[v.id]);
      if (atrasadas.length)
        out.push({ id: "v" + p.id, nivel: "critico", titulo: `${atrasadas.length} vacina(s) atrasada(s) — ${p.nome.split(" ")[0]}`, detalhe: atrasadas.slice(0, 3).map((v) => v.nome).join(", ") + (atrasadas.length > 3 ? "…" : ""), patientId: p.id });
    }
    if (p.grupos.includes("gestante")) {
      const g = gestStats(s, p);
      const n = p.nome.split(" ")[0];
      if (g.mes < g.metaMes)
        out.push({ id: "g" + p.id, nivel: "critico", titulo: `Pré-natal: ${g.mes}/${g.metaMes} consulta(s) no mês — ${n}`, detalhe: g.semanas != null && g.semanas >= 30 ? `${g.semanas} semanas — a partir de 30 sem.: 2 consultas/mês` : "Meta: ir ao posto todo mês", patientId: p.id });
      if (!g.dentista)
        out.push({ id: "gd" + p.id, nivel: "aviso", titulo: `Gestante sem consulta odontológica — ${n}`, detalhe: "Meta: mínimo 1 com dentista na gestação", patientId: p.id });
      if (!p.vacinas["g_dtpa"])
        out.push({ id: "gv" + p.id, nivel: g.semanas != null && g.semanas >= 20 ? "critico" : "aviso", titulo: `dTpa não aplicada — ${n}`, detalhe: "Indicada a partir da 20ª semana", patientId: p.id });
    }
    const falta = cs.filter((c) => c.status === "falta").sort((a, b) => b.data.localeCompare(a.data))[0];
    if (falta && sameMonth(falta.data))
      out.push({ id: "f" + p.id, nivel: "aviso", titulo: `Falta registrada — ${p.nome.split(" ")[0]}`, detalhe: falta.observacao || "Sem justificativa", patientId: p.id });
  }
  for (const t of s.tarefas)
    if (!t.done && t.prazo && t.prazo < today)
      out.push({ id: "t" + t.id, nivel: "aviso", titulo: "Lembrete vencido", detalhe: t.titulo, patientId: t.patientId });
  return out.sort((a, b) => (a.nivel === b.nivel ? 0 : a.nivel === "critico" ? -1 : 1));
}

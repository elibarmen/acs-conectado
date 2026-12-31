import { useSyncExternalStore } from "react";

export type BuiltinGroup = "gestante" | "puerpera" | "crianca" | "hipertenso" | "diabetico" | "idoso" | "acamado" | "domiciliado" | "geral";
/** Categorias criadas pelo ACS usam o prefixo "c_". */
export type GroupKey = BuiltinGroup | `c_${string}`;
export type Categoria = { key: GroupKey; label: string; short: string; custom?: boolean | undefined };
export const GROUPS: Categoria[] = [
  { key: "gestante", label: "Gestantes", short: "Gestante" },
  { key: "puerpera", label: "Puérperas", short: "Puérpera" },
  { key: "crianca", label: "Crianças (até 11 anos)", short: "Criança" },
  { key: "hipertenso", label: "Hipertensos", short: "Hipertenso" },
  { key: "diabetico", label: "Diabéticos", short: "Diabético" },
  { key: "idoso", label: "Idosos (60+)", short: "Idoso" },
  { key: "acamado", label: "Acamados", short: "Acamado" },
  { key: "domiciliado", label: "Domiciliados", short: "Domiciliado" },
  { key: "geral", label: "Outras / Geral", short: "Geral" },
];
export const allCategories = (s: State): Categoria[] => [...GROUPS, ...(s.categorias ?? []).map((c) => ({ ...c, custom: true }))];
export const groupLabel = (k: string) => allCategories(state).find((g) => g.key === k)?.short ?? k;

export type AlertCategory =
  | "gestacao"
  | "crianca_consulta"
  | "crianca_vacina"
  | "periodica"
  | "afastamento"
  | "outros";

export const ALERT_CATEGORIES: { key: AlertCategory; label: string; short: string }[] = [
  { key: "gestacao", label: "Gestação e Puerpério", short: "Gestação" },
  { key: "crianca_consulta", label: "Crianças · Consultas mensais", short: "Crianças (consultas)" },
  { key: "crianca_vacina", label: "Crianças · Vacinas atrasadas", short: "Vacinas" },
  { key: "periodica", label: "Periódicas (HAS / DM / Idoso)", short: "Periódicas" },
  { key: "afastamento", label: "Busca ativa (+2 anos / Nunca)", short: "Busca ativa" },
  { key: "outros", label: "Faltas e Lembretes vencidos", short: "Outros" },
];

export type EquipePuerperio = "medico" | "enfermeiro" | "acs" | "tecnico";
export const EQUIPE_PUERPERIO: { key: EquipePuerperio; label: string }[] = [
  { key: "medico", label: "Médico(a)" },
  { key: "enfermeiro", label: "Enfermeiro(a)" },
  { key: "acs", label: "ACS" },
  { key: "tecnico", label: "Técnico(a) de enf." },
];
export const equipePuerperioLabel = (keys?: EquipePuerperio[]) =>
  (keys ?? [])
    .map((k) => EQUIPE_PUERPERIO.find((e) => e.key === k)?.label ?? k)
    .join(", ");

export type PuerperioEncerrado = {
  parto: string;
  encerradoEm: string;
  concluida: boolean;
  equipe?: EquipePuerperio[] | undefined;
};

export type Patient = {
  id: string;
  nome: string;
  nascimento: string;
  cpf: string;
  sexo?: "masculino" | "feminino" | undefined;
  nomeMae?: string | undefined;
  maeId?: string | undefined;
  filhoId?: string | undefined;
  sus?: string | undefined;
  contato?: string | undefined;
  endereco?: string | undefined;
  microarea?: string | undefined;
  grupos: GroupKey[];
  gestante?: {
    dum?: string | undefined; dpp?: string | undefined; igSemanas?: string | undefined; preNatal?: string | undefined;
    captacaoPrecoce?: boolean | undefined; exames?: Record<string, boolean> | undefined;
  } | undefined;
  puerperio?: {
    parto: string; consultaPrevista?: string | undefined; local?: "domicilio" | "posto" | undefined; concluida?: boolean | undefined;
    equipe?: EquipePuerperio[] | undefined;
    tipoParto?: "normal" | "cesarea" | "perda" | undefined;
    situacao?: "termo" | "prematuro" | "pos_termo" | undefined;
    localParto?: string | undefined;
  } | undefined;
  ultimaConsulta?: string | undefined;
  cuidados?: { observacoes?: string | undefined; frequencia?: string | undefined } | undefined;
  condicoes?: string | undefined;
  vacinas: Record<string, string>;
  saida?: { data: string; motivo?: string | undefined } | undefined;
  gestacoesEncerradas?: GestacaoEncerrada[] | undefined;
  puerperiosEncerrados?: PuerperioEncerrado[] | undefined;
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
export type Consulta = { id: string; patientId: string; data: string; profissional: Profissional; status: StatusConsulta; observacao?: string | undefined; pa?: string | undefined; peso?: string | undefined; altura?: string | undefined };
export type Tarefa = { id: string; titulo: string; observacao?: string | undefined; patientId?: string | undefined; prazo?: string | undefined; hora?: string | undefined; done: boolean };
export type Grupo = { id: string; nome: string; categoria: GroupKey; data: string; hora?: string | undefined; local?: string | undefined; participantes: string[] };
export type PerfilAcs = { nome?: string | undefined; area?: string | undefined; microarea?: string | undefined };

export type State = {
  patients: Patient[];
  consultas: Consulta[];
  tarefas: Tarefa[];
  grupos: Grupo[];
  categorias?: { key: GroupKey; label: string; short: string }[] | undefined;
  perfil?: PerfilAcs | undefined;
  tema?: string | undefined;
  alertasOcultos?: string[] | undefined;
  gruposAlertasOcultos?: AlertCategory[] | undefined;
};

export const EXAMES_GESTANTE: { id: string; nome: string }[] = [
  { id: "hiv1", nome: "HIV (1º trimestre)" },
  { id: "sifilis1", nome: "Sífilis (1º trimestre)" },
  { id: "hepb", nome: "Hepatite B (1º trimestre)" },
  { id: "hepc", nome: "Hepatite C (1º trimestre)" },
  { id: "hiv3", nome: "HIV (3º trimestre)" },
  { id: "sifilis3", nome: "Sífilis (3º trimestre)" },
];

const addDays = (iso: string, n: number) => {
  const d = new Date(iso + "T12:00:00");
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
};
export const diffDays = (a: string, b: string) => Math.round((new Date(a + "T12:00:00").getTime() - new Date(b + "T12:00:00").getTime()) / 86400000);
export const dppFromDum = (dum: string) => addDays(dum, 280);

export function gestIG(p: Patient): { semanas: number; dias: number } | null {
  const g = p.gestante;
  let total: number | null = null;
  if (g?.dum) total = diffDays(todayISO(), g.dum);
  else if (g?.dpp) total = 280 - diffDays(g.dpp, todayISO());
  else if (Number(g?.igSemanas) > 0) total = Number(g?.igSemanas) * 7;
  if (total == null) return null;
  total = Math.max(0, Math.min(44 * 7, total));
  return { semanas: Math.floor(total / 7), dias: total % 7 };
}
export const igLabel = (ig: { semanas: number; dias: number } | null) => (ig ? `${ig.semanas} sem e ${ig.dias} ${ig.dias === 1 ? "dia" : "dias"}` : "—");
export const gestDpp = (p: Patient) => (p.gestante?.dum ? dppFromDum(p.gestante.dum) : p.gestante?.dpp);

/** Retorna true quando a gestante atingiu ou passou das 40 semanas de gestação. */
export function isGestante40Mais(p: Patient): boolean {
  if (!p.grupos.includes("gestante")) return false;
  const ig = gestIG(p);
  return ig != null && ig.semanas >= 40;
}

export const VACINAS_GESTANTE: { id: string; nome: string; quando: string }[] = [
  { id: "g_dtpa", nome: "dTpa (tríplice bacteriana acelular)", quando: "A partir da 20ª semana, em toda gestação" },
  { id: "g_dt", nome: "dT (dupla adulto)", quando: "Conforme histórico vacinal" },
  { id: "g_hepb1", nome: "Hepatite B – 1ª dose", quando: "Se não vacinada" },
  { id: "g_hepb2", nome: "Hepatite B – 2ª dose", quando: "30 dias após a 1ª" },
  { id: "g_hepb3", nome: "Hepatite B – 3ª dose", quando: "6 meses após a 1ª" },
  { id: "g_influenza", nome: "Influenza", quando: "Qualquer idade gestacional" },
  { id: "g_covid", nome: "COVID-19", quando: "Qualquer idade gestacional" },
];

export function gestWeeks(p: Patient): number | null {
  return gestIG(p)?.semanas ?? null;
}

export function gestStats(s: State, p: Patient) {
  const semanas = gestWeeks(p);
  const dpp = gestDpp(p);
  const inicio = dpp ? addDays(dpp, -280) : "0000";
  const feitas = s.consultas.filter((c) => c.patientId === p.id && c.status === "realizada" && c.data >= inicio);
  const preNatal = feitas.filter((c) => c.profissional === "medico" || c.profissional === "enfermeiro");
  const odontologicas = feitas.filter((c) => c.profissional === "dentista");
  const metaMes = semanas != null && semanas >= 30 ? 2 : 1;
  return {
    semanas,
    total: preNatal.length,
    dentista: odontologicas.length > 0,
    dentistaTotal: odontologicas.length,
    mes: preNatal.filter((c) => sameMonth(c.data)).length,
    metaMes,
  };
}

export function consultaStats(s: State, p: Patient) {
  const realizadas = s.consultas.filter((c) => c.patientId === p.id && c.status === "realizada");
  const clinicas = realizadas.filter((c) => c.profissional === "medico" || c.profissional === "enfermeiro");
  const odontologicas = realizadas.filter((c) => c.profissional === "dentista");
  return {
    clinicas,
    odontologicas,
    clinicasTotal: clinicas.length,
    odontologicasTotal: odontologicas.length,
    clinicasMes: clinicas.filter((c) => sameMonth(c.data)).length,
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
export const ageYears = (iso: string) => {
  const b = new Date(iso + "T12:00:00");
  const n = new Date();
  let years = n.getFullYear() - b.getFullYear();
  if (n.getMonth() < b.getMonth() || (n.getMonth() === b.getMonth() && n.getDate() < b.getDate())) years--;
  return Math.max(0, years);
};
export const ageLabel = (iso: string) => {
  const m = ageMonths(iso);
  return m <= 24 ? `${m} ${m === 1 ? "mês" : "meses"}` : `${Math.floor(m / 12)} anos`;
};
export const fmtDate = (iso?: string) => (iso ? iso.split("-").reverse().join("/") : "—");
export const isChild = (p: Patient) => ageYears(p.nascimento) < 12;
export const isChild024 = (p: Patient) => ageMonths(p.nascimento) <= 24;
export const isElderly = (p: Patient) => ageYears(p.nascimento) >= 60;
const CONDITIONAL_GROUPS: GroupKey[] = ["hipertenso", "diabetico", "acamado", "domiciliado", "gestante", "puerpera"];
export const normalizedGroups = (p: Pick<Patient, "nascimento" | "sexo" | "grupos">): GroupKey[] => {
  const child = ageYears(p.nascimento) < 12;
  const elderly = ageYears(p.nascimento) >= 60;
  let groups: GroupKey[] = p.grupos.filter((g) => g !== "crianca" && g !== "idoso" && g !== "geral");
  if (child || p.sexo === "masculino") groups = groups.filter((g) => g !== "gestante" && g !== "puerpera");
  if (groups.includes("gestante")) groups = groups.filter((g) => g !== "puerpera");
  if (child) groups.push("crianca");
  else if (elderly) groups.push("idoso");
  if (!child && !elderly && !CONDITIONAL_GROUPS.some((g) => groups.includes(g))) groups.push("geral");
  return [...new Set(groups)];
};
export const hasGroup = (p: Patient, g: GroupKey) => normalizedGroups(p).includes(g);
export const visibleGroups = (p: Patient) => allCategories(state).map((g) => g.key).filter((g) => hasGroup(p, g));
export const ativos = (s: State) => s.patients.filter((p) => !p.saida);
export const criancasEgressas = (s: State) =>
  s.patients.filter((p) => !isChild024(p) && p.grupos.includes("crianca"));
export const dataQueCompletou24m = (p: Patient) => {
  const d = new Date(p.nascimento + "T00:00:00");
  d.setFullYear(d.getFullYear() + 2);
  d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
};
export const ageDays = (iso: string) => diffDays(todayISO(), iso);
export const isRN = (p: Patient) => ageDays(p.nascimento) >= 0 && ageDays(p.nascimento) <= 28;

export function puerperioStatus(p: Patient) {
  if (!p.puerperio?.parto) return null;
  const limite = addDays(p.puerperio.parto, 30);
  const restam = diffDays(limite, todayISO());
  const diasPosParto = Math.max(0, diffDays(todayISO(), p.puerperio.parto));
  const encerramentoSugerido = diasPosParto >= 42;
  const status: "concluida" | "atraso" | "pendente" = p.puerperio.concluida ? "concluida" : restam < 0 ? "atraso" : "pendente";
  return { limite, restam, diasPosParto, encerramentoSugerido, status };
}

/** Encerra o período puerperal, retornando a paciente ao público normal (preservando outros grupos, histórico e vínculo com o filho). */
export function encerrarPuerperio(id: string) {
  update((st) => ({
    ...st,
    patients: st.patients.map((x) => {
      if (x.id !== id) return x;
      const grupos = normalizedGroups({
        nascimento: x.nascimento,
        sexo: x.sexo,
        grupos: x.grupos.filter((g) => g !== "puerpera"),
      });
      const historico: PuerperioEncerrado[] = x.puerperio?.parto
        ? [
            ...(x.puerperiosEncerrados ?? []),
            {
              parto: x.puerperio.parto,
              encerradoEm: todayISO(),
              concluida: Boolean(x.puerperio.concluida),
              equipe: x.puerperio.equipe,
            },
          ]
        : (x.puerperiosEncerrados ?? []);
      return {
        ...x,
        grupos,
        puerperio: undefined,
        puerperiosEncerrados: historico,
      };
    }),
  }));
}

export function periodicaStatus(s: State, p: Patient) {
  const prazo = hasGroup(p, "hipertenso") || hasGroup(p, "diabetico") ? 180 : hasGroup(p, "idoso") ? 365 : null;
  if (!prazo) return null;
  const regs = s.consultas.filter((c) => c.patientId === p.id && c.status === "realizada" && (c.profissional === "medico" || c.profissional === "enfermeiro")).map((c) => c.data);
  if (p.ultimaConsulta) regs.push(p.ultimaConsulta);
  const ultima = regs.sort().at(-1);
  if (!ultima) return { prazo, ultima: undefined, restam: -1, nivel: "vermelho" as const };
  const restam = diffDays(addDays(ultima, prazo), todayISO());
  return { prazo, ultima, restam, nivel: restam < 0 ? ("vermelho" as const) : restam <= 30 ? ("amarelo" as const) : ("verde" as const) };
}
export const sameMonth = (iso: string) => iso.slice(0, 7) === todayISO().slice(0, 7);
export const onlyDigits = (s = "") => s.replace(/\D/g, "");
export const waLink = (phone: string | undefined, text: string) => {
  const d = onlyDigits(phone);
  const num = d ? (d.startsWith("55") ? d : "55" + d) : "";
  return `https://wa.me/${num}?text=${encodeURIComponent(text)}`;
};
export const formatCpf = (v: string) =>
  onlyDigits(v).slice(0, 11).replace(/(\d{3})(\d)/, "$1.$2").replace(/(\d{3})(\d)/, "$1.$2").replace(/(\d{3})(\d{1,2})$/, "$1-$2");

/** Formata Pressão Arterial aceitando apenas números (ex: 12080 -> 120/80, 9060 -> 90/60, 140100 -> 140/100). */
export function formatPa(v: string): string {
  const d = onlyDigits(v).slice(0, 6);
  if (d.length <= 2) return d;
  if (d.length === 3) return d[0] === "1" || d[0] === "2" ? d : `${d.slice(0, 2)}/${d.slice(2)}`;
  if (d.length === 4) return d[0] === "1" || d[0] === "2" ? `${d.slice(0, 3)}/${d.slice(3)}` : `${d.slice(0, 2)}/${d.slice(2)}`;
  return `${d.slice(0, 3)}/${d.slice(3)}`;
}

/** Exibe PA sempre com unidade mmHg. */
export function formatPaDisplay(pa?: string): string | undefined {
  if (!pa?.trim()) return undefined;
  const clean = formatPa(pa);
  return clean ? `${clean} mmHg` : undefined;
}

/** Converte PA ("120/80") em valores numéricos para gráficos. */
export function parsePa(pa?: string): { sis: number; dia: number } | null {
  if (!pa) return null;
  const m = formatPa(pa).match(/^(\d{2,3})\/(\d{2,3})$/);
  if (!m) return null;
  const sis = Number(m[1]);
  const dia = Number(m[2]);
  if (!sis || !dia) return null;
  return { sis, dia };
}

/** Busca paciente por nome, endereço, CPF (com ou sem pontuação), Cartão SUS (CNS) ou telefone. */
export function matchPatientQuery(p: Patient, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  if (p.nome.toLowerCase().includes(q)) return true;
  if (p.endereco?.toLowerCase().includes(q)) return true;
  if (p.cpf.toLowerCase().includes(q)) return true;
  if (p.sus?.toLowerCase().includes(q)) return true;
  const digits = onlyDigits(q);
  if (digits.length >= 2) {
    if (onlyDigits(p.cpf).includes(digits)) return true;
    if (onlyDigits(p.sus).includes(digits)) return true;
    if (onlyDigits(p.contato).includes(digits)) return true;
  }
  return false;
}

/** Gera texto resumido formatado para envio via WhatsApp. */
export function gerarResumoWhatsApp(s: State, p: Patient): string {
  const linhas: string[] = [];
  linhas.push(`*RESUMO DO PACIENTE — ACS CONECTADO*`);
  linhas.push(`*Nome:* ${p.nome}`);
  linhas.push(`*Idade:* ${ageLabel(p.nascimento)} (nasc. ${fmtDate(p.nascimento)})`);
  if (p.cpf) linhas.push(`*CPF:* ${p.cpf}`);
  if (p.sus) linhas.push(`*Cartão SUS:* ${p.sus}`);
  if (p.endereco) linhas.push(`*Endereço:* ${p.endereco}${p.microarea ? ` · Microárea ${p.microarea}` : ""}`);
  const grps = visibleGroups(p).map(groupLabel);
  if (grps.length) linhas.push(`*Grupos:* ${grps.join(", ")}`);
  if (p.condicoes) linhas.push(`*Condições / Alergias:* ${p.condicoes}`);

  if (p.grupos.includes("gestante")) {
    const ig = gestIG(p);
    const gs = gestStats(s, p);
    const dpp = gestDpp(p);
    linhas.push("");
    linhas.push(`*PRÉ-NATAL*${isGestante40Mais(p) ? " (⚠️ 40+ SEMANAS)" : ""}`);
    linhas.push(`• Idade gestacional: ${igLabel(ig)}`);
    if (p.gestante?.dum) linhas.push(`• DUM: ${fmtDate(p.gestante.dum)}`);
    if (dpp) linhas.push(`• DPP: ${fmtDate(dpp)}`);
    linhas.push(`• Consultas pré-natal: ${gs.total}/7 (mês atual: ${gs.mes}/${gs.metaMes})`);
    linhas.push(`• Odontológica: ${gs.dentistaTotal}/1`);
    linhas.push(`• dTpa: ${p.vacinas["g_dtpa"] ? `Aplicada (${fmtDate(p.vacinas["g_dtpa"])})` : "Não aplicada"}`);
    const ex = p.gestante?.exames ?? {};
    const feitos = EXAMES_GESTANTE.filter((e) => ex[e.id]).map((e) => e.nome);
    const pendentes = EXAMES_GESTANTE.filter((e) => !ex[e.id]).map((e) => e.nome);
    if (feitos.length) linhas.push(`• Exames realizados: ${feitos.join(", ")}`);
    if (pendentes.length) linhas.push(`• Exames pendentes: ${pendentes.join(", ")}`);
  }

  const pu = puerperioStatus(p);
  if (pu && p.puerperio) {
    linhas.push("");
    linhas.push(`*PUERPÉRIO* (${pu.diasPosParto} dias pós-parto)`);
    linhas.push(`• Data do parto: ${fmtDate(p.puerperio.parto)} · Prazo 1ª consulta: ${fmtDate(pu.limite)}`);
    linhas.push(`• Situação: ${pu.status === "concluida" ? "Concluída" : pu.status === "atraso" ? `Em atraso (${-pu.restam} dias)` : `Pendente (faltam ${pu.restam} dias)`}`);
    if (p.puerperio.equipe?.length) {
      linhas.push(`• Equipe presente: ${equipePuerperioLabel(p.puerperio.equipe)}`);
    }
  }

  if (isChild024(p)) {
    const ac = consultaStats(s, p);
    const tomadas = VACINAS.filter((v) => p.vacinas[v.id]).length;
    const atrasadas = VACINAS.filter((v) => v.meses <= ageMonths(p.nascimento) && !p.vacinas[v.id]);
    linhas.push("");
    linhas.push(`*PUERICULTURA E VACINAS (0–24m)*`);
    linhas.push(`• Consultas médico/enfermeiro: ${ac.clinicasTotal}/9 (odonto: ${ac.odontologicasTotal})`);
    linhas.push(`• Vacinas registradas: ${tomadas}/${VACINAS.length}`);
    if (atrasadas.length) linhas.push(`• Vacinas pendentes: ${atrasadas.map((v) => v.nome).join(", ")}`);
  }

  const per = periodicaStatus(s, p);
  if (per) {
    linhas.push("");
    linhas.push(`*CONSULTA PERIÓDICA (${per.prazo === 180 ? "6 meses" : "1 ano"})*`);
    linhas.push(`• Última consulta: ${fmtDate(per.ultima)}`);
    linhas.push(`• Situação: ${!per.ultima ? "Sem registro" : per.restam < 0 ? `Atrasada há ${-per.restam} dias` : `Faltam ${per.restam} dias`}`);
  }

  const cs = s.consultas.filter((c) => c.patientId === p.id).sort((a, b) => b.data.localeCompare(a.data)).slice(0, 5);
  if (cs.length) {
    linhas.push("");
    linhas.push(`*ÚLTIMAS CONSULTAS*`);
    for (const c of cs) {
      const sinais = [formatPaDisplay(c.pa) && `PA ${formatPaDisplay(c.pa)}`, c.peso && `Peso ${c.peso} kg`, c.altura && `Alt ${c.altura} cm`].filter(Boolean).join(" | ");
      linhas.push(`• ${fmtDate(c.data)} — ${PROF_LABEL[c.profissional]} (${STATUS_LABEL[c.status]})${sinais ? ` · ${sinais}` : ""}${c.observacao ? ` — ${c.observacao}` : ""}`);
    }
  }

  const lembretes = s.tarefas.filter((t) => t.patientId === p.id && !t.done);
  if (lembretes.length) {
    linhas.push("");
    linhas.push(`*LEMBRETES PENDENTES*`);
    for (const t of lembretes) {
      linhas.push(`• ${t.titulo}${t.prazo ? ` (${fmtDate(t.prazo)}${t.hora ? ` às ${t.hora}` : ""})` : ""}${t.observacao ? ` — ${t.observacao}` : ""}`);
    }
  }

  return linhas.join("\n");
}

const SEED_PATIENT_IDS = new Set(["p1", "p2", "p3", "p4", "p5"]);
const SEED_CONSULTA_IDS = new Set(["c1", "c2", "c3", "c4"]);
const SEED_TAREFA_IDS = new Set(["t1", "t2", "t3"]);
const SEED_GRUPO_IDS = new Set(["g1"]);

export const temDadosExemplo = (s: State) =>
  s.patients.some((p) => SEED_PATIENT_IDS.has(p.id));

export function limparDadosExemplo() {
  update((s) => ({
    ...s,
    patients: s.patients.filter((p) => !SEED_PATIENT_IDS.has(p.id)),
    consultas: s.consultas.filter((c) => !SEED_CONSULTA_IDS.has(c.id) && !SEED_PATIENT_IDS.has(c.patientId)),
    tarefas: s.tarefas.filter((t) => !SEED_TAREFA_IDS.has(t.id) && (!t.patientId || !SEED_PATIENT_IDS.has(t.patientId))),
    grupos: s.grupos
      .filter((g) => !SEED_GRUPO_IDS.has(g.id))
      .map((g) => ({ ...g, participantes: g.participantes.filter((id) => !SEED_PATIENT_IDS.has(id)) })),
  }));
}

export function exportarBackupJson() {
  load();
  const payload = {
    app: "acs-conectado",
    versao: 1,
    exportadoEm: new Date().toISOString(),
    dados: state,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `backup-acs-conectado-${todayISO()}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export function importarBackupJson(rawText: string): { ok: true; pacientes: number } | { ok: false; erro: string } {
  try {
    const parsed = JSON.parse(rawText);
    const dados: unknown =
      parsed && typeof parsed === "object" && "dados" in parsed
        ? (parsed as { dados: unknown }).dados
        : parsed;
    if (!dados || typeof dados !== "object") {
      return { ok: false, erro: "Arquivo JSON inválido." };
    }
    const d = dados as Partial<State>;
    if (
      !Array.isArray(d.patients) ||
      !Array.isArray(d.consultas) ||
      !Array.isArray(d.tarefas) ||
      !Array.isArray(d.grupos)
    ) {
      return { ok: false, erro: "Este arquivo não corresponde a um backup do ACS Conectado." };
    }
    const novoEstado: State = {
      patients: d.patients,
      consultas: d.consultas,
      tarefas: d.tarefas,
      grupos: d.grupos,
      categorias: Array.isArray(d.categorias) ? d.categorias : undefined,
      perfil: d.perfil,
      tema: d.tema,
      alertasOcultos: Array.isArray(d.alertasOcultos) ? d.alertasOcultos : undefined,
      gruposAlertasOcultos: Array.isArray(d.gruposAlertasOcultos) ? d.gruposAlertasOcultos : undefined,
    };
    update(() => novoEstado);
    return { ok: true, pacientes: novoEstado.patients.length };
  } catch {
    return { ok: false, erro: "Não foi possível ler o arquivo. Selecione um backup .json válido." };
  }
}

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
    if (raw) state = JSON.parse(raw) as State;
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

/** Detecta afastamento prolongado (> 2 anos sem consulta) ou paciente que nunca consultou. */
export function afastamentoConsultaStatus(
  s: State,
  p: Patient,
): { tipo: "nunca" | "longo"; label: string; detalhe: string; ultima?: string | undefined; dias?: number | undefined } | null {
  const regs = s.consultas
    .filter((c) => c.patientId === p.id && c.status === "realizada" && (c.profissional === "medico" || c.profissional === "enfermeiro"))
    .map((c) => c.data);
  if (p.ultimaConsulta) regs.push(p.ultimaConsulta);
  const ultima = regs.sort().at(-1);

  if (isChild024(p)) {
    if (!ultima) {
      return {
        tipo: "nunca",
        label: "Nunca consultou",
        detalhe: "Criança 0–24m sem nenhuma consulta médica/enfermagem registrada.",
      };
    }
    return null;
  }

  if (p.grupos.includes("gestante") || p.grupos.includes("puerpera")) {
    return null;
  }

  if (!ultima) {
    return {
      tipo: "nunca",
      label: "Nunca consultou",
      detalhe: "Paciente sem nenhuma consulta médica ou de enfermagem registrada no posto.",
    };
  }

  const dias = diffDays(todayISO(), ultima);
  if (dias > 730) {
    const anos = Math.floor(dias / 365);
    return {
      tipo: "longo",
      ultima,
      dias,
      label: "+2 anos sem consulta",
      detalhe: `Última consulta em ${fmtDate(ultima)} (há mais de ${anos} anos). Priorizar busca ativa.`,
    };
  }

  return null;
}

export type PecImportPayload = {
  existingId?: string | undefined;
  nome: string;
  nascimento: string;
  sexo?: "masculino" | "feminino" | undefined;
  cpf: string;
  sus?: string | undefined;
  contato?: string | undefined;
  endereco?: string | undefined;
  microarea?: string | undefined;
  grupoImportado: GroupKey;
  dum?: string | undefined;
  dpp?: string | undefined;
  usarDumDpp: boolean;
  captacaoPrecoce?: boolean | undefined;
  examesGestante?: Record<string, boolean> | undefined;
  vacinas: Record<string, string>;
  ultimaConsulta?: string | undefined;
  ultimoPeso?: string | undefined;
  ultimaAltura?: string | undefined;
  ultimaPa?: string | undefined;
  dataSinais?: string | undefined;
  notaExtra?: string | undefined;
};

/** Importa ou mescla pacientes do CSV do PEC (cruzando por CPF/CNS sem duplicar). */
export function importarPacientesPec(
  itens: PecImportPayload[],
  opts: { criarConsultaSinais: boolean; salvarNotasExtras: boolean },
): { novos: number; atualizados: number } {
  let novos = 0;
  let atualizados = 0;

  update((s) => {
    const patients = [...s.patients];
    const consultas = [...s.consultas];

    for (const item of itens) {
      const cpfDig = onlyDigits(item.cpf);
      const susDig = onlyDigits(item.sus);
      const idx = patients.findIndex(
        (x) =>
          (item.existingId && x.id === item.existingId) ||
          (cpfDig.length === 11 && onlyDigits(x.cpf) === cpfDig) ||
          (susDig.length >= 10 && onlyDigits(x.sus) === susDig),
      );

      let patientId: string;

      if (idx >= 0) {
        const cur = patients[idx];
        patientId = cur.id;
        atualizados++;

        const mergedGroups = normalizedGroups({
          nascimento: item.nascimento || cur.nascimento,
          sexo: item.sexo ?? cur.sexo,
          grupos: [...cur.grupos, item.grupoImportado],
        });

        const mergedVacinas = { ...cur.vacinas, ...item.vacinas };
        const ultima =
          item.ultimaConsulta && (!cur.ultimaConsulta || item.ultimaConsulta > cur.ultimaConsulta)
            ? item.ultimaConsulta
            : cur.ultimaConsulta;

        let gestante = cur.gestante;
        if (mergedGroups.includes("gestante")) {
          gestante = {
            ...cur.gestante,
            ...(item.usarDumDpp && item.dum ? { dum: item.dum } : {}),
            ...(item.usarDumDpp && item.dpp ? { dpp: item.dpp } : {}),
            ...(item.captacaoPrecoce !== undefined ? { captacaoPrecoce: item.captacaoPrecoce } : {}),
            exames: { ...(cur.gestante?.exames ?? {}), ...(item.examesGestante ?? {}) },
          };
        }

        let condicoes = cur.condicoes;
        if (opts.salvarNotasExtras && item.notaExtra && !(cur.condicoes ?? "").includes(item.notaExtra)) {
          condicoes = cur.condicoes ? `${cur.condicoes}\n${item.notaExtra}` : item.notaExtra;
        }

        patients[idx] = {
          ...cur,
          nome: item.nome || cur.nome,
          nascimento: item.nascimento || cur.nascimento,
          sexo: item.sexo ?? cur.sexo,
          cpf: item.cpf || cur.cpf,
          sus: item.sus || cur.sus,
          contato: item.contato || cur.contato,
          endereco: item.endereco || cur.endereco,
          microarea: item.microarea || cur.microarea,
          grupos: mergedGroups,
          vacinas: mergedVacinas,
          ultimaConsulta: ultima,
          gestante,
          condicoes,
          saida: undefined,
        };
      } else {
        patientId = uid();
        novos++;

        const grupos = normalizedGroups({
          nascimento: item.nascimento,
          sexo: item.sexo,
          grupos: [item.grupoImportado],
        });

        patients.push({
          id: patientId,
          nome: item.nome,
          nascimento: item.nascimento,
          sexo: item.sexo,
          cpf: item.cpf,
          sus: item.sus,
          contato: item.contato,
          endereco: item.endereco,
          microarea: item.microarea,
          grupos,
          vacinas: { ...item.vacinas },
          ultimaConsulta: item.ultimaConsulta,
          gestante: grupos.includes("gestante")
            ? {
                dum: item.usarDumDpp ? item.dum : undefined,
                dpp: item.usarDumDpp ? item.dpp : undefined,
                captacaoPrecoce: item.captacaoPrecoce,
                exames: item.examesGestante,
              }
            : undefined,
          condicoes: opts.salvarNotasExtras ? item.notaExtra : undefined,
        });
      }

      if (
        opts.criarConsultaSinais &&
        item.dataSinais &&
        (item.ultimaPa || item.ultimoPeso || item.ultimaAltura)
      ) {
        const jaExiste = consultas.some(
          (c) =>
            c.patientId === patientId &&
            c.data === item.dataSinais &&
            c.pa === item.ultimaPa &&
            c.peso === item.ultimoPeso,
        );
        if (!jaExiste) {
          consultas.push({
            id: uid(),
            patientId,
            data: item.dataSinais,
            profissional: "enfermeiro",
            status: "realizada",
            pa: item.ultimaPa,
            peso: item.ultimoPeso,
            altura: item.ultimaAltura,
            observacao: "Última medição importada do PEC.",
          });
        }
      }
    }

    return { ...s, patients, consultas };
  });

  return { novos, atualizados };
}

export type Alerta = {
  id: string;
  nivel: "critico" | "aviso";
  categoria: AlertCategory;
  titulo: string;
  detalhe: string;
  patientId?: string | undefined;
};

export function ocultarAlerta(alertId: string) {
  update((s) => ({
    ...s,
    alertasOcultos: [...new Set([...(s.alertasOcultos ?? []), alertId])],
  }));
}

export function restaurarAlerta(alertId: string) {
  update((s) => ({
    ...s,
    alertasOcultos: (s.alertasOcultos ?? []).filter((id) => id !== alertId),
  }));
}

export function ocultarGrupoAlertas(cat: AlertCategory) {
  update((s) => ({
    ...s,
    gruposAlertasOcultos: [...new Set([...(s.gruposAlertasOcultos ?? []), cat])],
  }));
}

export function restaurarGrupoAlertas(cat: AlertCategory) {
  update((s) => ({
    ...s,
    gruposAlertasOcultos: (s.gruposAlertasOcultos ?? []).filter((c) => c !== cat),
  }));
}

export function restaurarTodosAlertas() {
  update((s) => ({
    ...s,
    alertasOcultos: [],
    gruposAlertasOcultos: [],
  }));
}

export function isAlertaOculto(s: State, a: Alerta): boolean {
  if ((s.gruposAlertasOcultos ?? []).includes(a.categoria)) return true;
  return (s.alertasOcultos ?? []).includes(a.id);
}

export function computeAlerts(s: State): Alerta[] {
  const out: Alerta[] = [];
  const today = todayISO();
  const ym = today.slice(0, 7);

  for (const p of ativos(s)) {
    const cs = s.consultas.filter((c) => c.patientId === p.id);
    const af = afastamentoConsultaStatus(s, p);
    if (af) {
      out.push({
        id: `af_${p.id}_${af.ultima ?? "nunca"}`,
        nivel: "critico",
        categoria: "afastamento",
        titulo: `${af.label} — ${p.nome.split(" ")[0]}`,
        detalhe: af.detalhe,
        patientId: p.id,
      });
    }
    if (isChild024(p)) {
      const acompanhamento = consultaStats(s, p);
      if (acompanhamento.clinicasMes === 0)
        out.push({
          id: `m_${p.id}_${ym}`,
          nivel: "critico",
          categoria: "crianca_consulta",
          titulo: `${p.nome.split(" ")[0]} sem consulta neste mês`,
          detalhe: `Criança de ${ageLabel(p.nascimento)} — meta: 1 consulta/mês`,
          patientId: p.id,
        });
      const atrasadas = VACINAS.filter((v) => v.meses <= ageMonths(p.nascimento) && !p.vacinas[v.id]);
      if (atrasadas.length)
        out.push({
          id: `v_${p.id}`,
          nivel: "critico",
          categoria: "crianca_vacina",
          titulo: `${atrasadas.length} vacina(s) atrasada(s) — ${p.nome.split(" ")[0]}`,
          detalhe: atrasadas.slice(0, 3).map((v) => v.nome).join(", ") + (atrasadas.length > 3 ? "…" : ""),
          patientId: p.id,
        });
    }
    if (p.grupos.includes("gestante")) {
      const g = gestStats(s, p);
      const n = p.nome.split(" ")[0];
      if (g.semanas != null && g.semanas >= 40) {
        out.push({
          id: `g40_${p.id}`,
          nivel: "critico",
          categoria: "gestacao",
          titulo: `Gestação com ${g.semanas} semanas (40+ sem.) — ${n}`,
          detalhe: "Atingiu/passou das 40 semanas! Verificar se o parto ocorreu ou encaminhar avaliação.",
          patientId: p.id,
        });
      }
      if (g.mes < g.metaMes)
        out.push({
          id: `g_${p.id}_${ym}`,
          nivel: "critico",
          categoria: "gestacao",
          titulo: `Pré-natal: ${g.mes}/${g.metaMes} consulta(s) no mês — ${n}`,
          detalhe: g.semanas != null && g.semanas >= 30 ? `${g.semanas} semanas — a partir de 30 sem.: 2 consultas/mês` : "Meta: ir ao posto todo mês",
          patientId: p.id,
        });
      if (!g.dentista)
        out.push({
          id: `gd_${p.id}`,
          nivel: "aviso",
          categoria: "gestacao",
          titulo: `Gestante sem consulta odontológica — ${n}`,
          detalhe: "Meta: mínimo 1 com dentista na gestação",
          patientId: p.id,
        });
      if (!p.vacinas["g_dtpa"])
        out.push({
          id: `gv_${p.id}`,
          nivel: g.semanas != null && g.semanas >= 20 ? "critico" : "aviso",
          categoria: "gestacao",
          titulo: `dTpa não aplicada — ${n}`,
          detalhe: "Indicada a partir da 20ª semana",
          patientId: p.id,
        });
      if (p.gestante?.captacaoPrecoce === false)
        out.push({
          id: `gc_${p.id}`,
          nivel: "aviso",
          categoria: "gestacao",
          titulo: `Pré-natal não iniciado até a 12ª semana — ${n}`,
          detalhe: "Captação tardia: reforçar acompanhamento",
          patientId: p.id,
        });
      const ig = g.semanas ?? 0;
      const pend = EXAMES_GESTANTE.filter((e) => !p.gestante?.exames?.[e.id] && (e.id.endsWith("3") ? ig >= 28 : true));
      if (pend.length)
        out.push({
          id: `ge_${p.id}`,
          nivel: "aviso",
          categoria: "gestacao",
          titulo: `${pend.length} exame(s) pendente(s) — ${n}`,
          detalhe: pend.map((e) => e.nome).join(", "),
          patientId: p.id,
        });
    }
    const pu = puerperioStatus(p);
    if (pu && pu.status !== "concluida" && pu.restam <= 7)
      out.push({
        id: `pu_${p.id}`,
        nivel: "critico",
        categoria: "gestacao",
        titulo: pu.status === "atraso" ? `Consulta puerperal vencida — ${p.nome.split(" ")[0]}` : `Consulta puerperal vence em ${pu.restam} dia(s) — ${p.nome.split(" ")[0]}`,
        detalhe: `Prazo de 30 dias: ${fmtDate(pu.limite)} (mãe e recém-nascido)`,
        patientId: p.id,
      });
    if (p.grupos.includes("puerpera") && pu?.encerramentoSugerido)
      out.push({
        id: `pu42_${p.id}`,
        nivel: "aviso",
        categoria: "gestacao",
        titulo: `Puerpério com ${pu.diasPosParto} dias (42+) — ${p.nome.split(" ")[0]}`,
        detalhe: "Período puerperal concluído. Sugestão: encerrar puerpério e voltar ao público normal.",
        patientId: p.id,
      });
    const per = periodicaStatus(s, p);
    if (per && per.nivel !== "verde" && !af)
      out.push({
        id: `pe_${p.id}_${per.ultima ?? "sem"}`,
        nivel: per.nivel === "vermelho" ? "critico" : "aviso",
        categoria: "periodica",
        titulo: per.nivel === "vermelho" ? `Consulta periódica vencida — ${p.nome.split(" ")[0]}` : `Consulta periódica vence em ${per.restam} dias — ${p.nome.split(" ")[0]}`,
        detalhe: per.ultima ? `Última: ${fmtDate(per.ultima)} · prazo ${per.prazo === 180 ? "6 meses" : "1 ano"}` : "Sem consulta registrada",
        patientId: p.id,
      });
    const falta = cs.filter((c) => c.status === "falta").sort((a, b) => b.data.localeCompare(a.data))[0];
    if (falta && sameMonth(falta.data))
      out.push({
        id: `f_${p.id}_${ym}`,
        nivel: "aviso",
        categoria: "outros",
        titulo: `Falta registrada — ${p.nome.split(" ")[0]}`,
        detalhe: falta.observacao || "Sem justificativa",
        patientId: p.id,
      });
  }
  for (const t of s.tarefas)
    if (!t.done && t.prazo && t.prazo < today)
      out.push({
        id: `t_${t.id}`,
        nivel: "aviso",
        categoria: "outros",
        titulo: "Lembrete vencido",
        detalhe: t.titulo,
        patientId: t.patientId,
      });
  return out.sort((a, b) => (a.nivel === b.nivel ? 0 : a.nivel === "critico" ? -1 : 1));
}
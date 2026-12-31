import {
  EXAMES_GESTANTE,
  VACINAS,
  afastamentoConsultaStatus,
  ageLabel,
  ageMonths,
  consultaStats,
  diffDays,
  fmtDate,
  gestStats,
  groupLabel,
  hasGroup,
  isChild024,
  isGestante40Mais,
  isRN,
  periodicaStatus,
  puerperioStatus,
  todayISO,
  type GroupKey,
  type Patient,
  type State,
} from "@/lib/acs";

/** Copia texto para a área de transferência com fallback para navegadores móveis/locais. */
export async function copyText(text: string): Promise<boolean> {
  const val = text.trim();
  if (!val) return false;
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(val);
      return true;
    }
  } catch {
    // fallback abaixo
  }
  try {
    const ta = document.createElement("textarea");
    ta.value = val;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

export type SortMode = "urgencia" | "az" | "rua";

export type SubfilterBadge = {
  label: string;
  tone: "critico" | "aviso" | "info";
};

export type PatientFlags = {
  pos40: boolean;
  gestSemanas: number | null;
  preNatalPendenteMes: boolean;
  preNatalMesTexto?: string | undefined;
  dtpaPendente: boolean;
  examesPendentes: number;
  semDentistaGest: boolean;
  captacaoTardia: boolean;
  puerperalAtraso: boolean;
  puerperalVence7: boolean;
  puerperalRestam?: number | undefined;
  puerperio42: boolean;
  semRnVinculado: boolean;
  child024: boolean;
  rn: boolean;
  semConsultaMes: boolean;
  vacinasAtrasadas: number;
  nuncaConsultou: boolean;
  mais2Anos: boolean;
  afastamentoLabel?: string | undefined;
  periodicaVencida: boolean;
  periodicaVencendo: boolean;
  periodicaRestam?: number | undefined;
  semInfluenza12m: boolean;
  ivcfModAlto: boolean;
  temTarefaPendente: boolean;
  temCondicaoEspecial: boolean;
  temAlertaCritico: boolean;
  urgencia: number;
  badges: SubfilterBadge[];
};

export type SubfilterDef = {
  key: string;
  label: string;
  tone?: "critico" | "aviso" | "info" | undefined;
  match: (f: PatientFlags) => boolean;
};

export function computePatientFlags(s: State, p: Patient): PatientFlags {
  const af = afastamentoConsultaStatus(s, p);
  const per = periodicaStatus(s, p);
  const isPuerp = p.grupos.includes("puerpera") || Boolean(p.puerperio);
  const pu = isPuerp ? puerperioStatus(p) : null;
  const child024 = isChild024(p);
  const rn = isRN(p);
  const gest = p.grupos.includes("gestante") ? gestStats(s, p) : null;
  const pos40 = isGestante40Mais(p);
  const ac = child024 ? consultaStats(s, p) : null;

  const semConsultaMes = Boolean(child024 && ac && ac.clinicasMes === 0);
  const vacinasAtrasadas = child024
    ? VACINAS.filter((v) => v.meses <= ageMonths(p.nascimento) && !p.vacinas[v.id]).length
    : 0;

  const preNatalPendenteMes = Boolean(gest && gest.mes < gest.metaMes);
  const dtpaPendente = Boolean(gest && !p.vacinas["g_dtpa"]);
  const examesPendentes = gest
    ? EXAMES_GESTANTE.filter(
        (e) => !p.gestante?.exames?.[e.id] && (e.id.endsWith("3") ? (gest.semanas ?? 0) >= 28 : true),
      ).length
    : 0;
  const semDentistaGest = Boolean(gest && !gest.dentista);
  const captacaoTardia = Boolean(gest && p.gestante?.captacaoPrecoce === false);

  const puerperalAtraso = Boolean(pu && pu.status === "atraso");
  const puerperalVence7 = Boolean(pu && pu.status === "pendente" && pu.restam <= 7);
  const puerperio42 = Boolean(p.grupos.includes("puerpera") && pu?.encerramentoSugerido);
  const semRnVinculado = Boolean(p.grupos.includes("puerpera") && !p.filhoId);

  const nuncaConsultou = af?.tipo === "nunca";
  const mais2Anos = af?.tipo === "longo";
  const periodicaVencida = Boolean(per && per.nivel === "vermelho" && per.ultima);
  const periodicaVencendo = Boolean(per && per.nivel === "amarelo");

  const semInfluenza12m =
    hasGroup(p, "idoso") &&
    (!p.vacinas["influenza"] || diffDays(todayISO(), p.vacinas["influenza"]) > 365);
  const ivcfModAlto = /ivcf-20:\s*(moderado|alto)/i.test(p.condicoes ?? "");
  const temTarefaPendente = s.tarefas.some((t) => !t.done && t.patientId === p.id);
  const temCondicaoEspecial = Boolean(p.condicoes?.trim());

  const temAlertaCritico = Boolean(
    pos40 ||
      nuncaConsultou ||
      mais2Anos ||
      puerperalAtraso ||
      puerperalVence7 ||
      semConsultaMes ||
      vacinasAtrasadas > 0 ||
      preNatalPendenteMes ||
      periodicaVencida ||
      (dtpaPendente && (gest?.semanas ?? 0) >= 20),
  );

  let urgencia = 0;
  if (pos40) urgencia += 100;
  if (nuncaConsultou) urgencia += 90;
  if (mais2Anos) urgencia += 85;
  if (puerperalAtraso) urgencia += 80;
  if (semConsultaMes) urgencia += 70;
  if (preNatalPendenteMes) urgencia += 65;
  if (periodicaVencida && !mais2Anos) urgencia += 60;
  if (vacinasAtrasadas > 0) urgencia += 55;
  if (puerperalVence7) urgencia += 50;
  if (periodicaVencendo) urgencia += 40;
  if (dtpaPendente && (gest?.semanas ?? 0) >= 20) urgencia += 35;
  if (semRnVinculado) urgencia += 30;
  if (puerperio42) urgencia += 25;
  if (ivcfModAlto) urgencia += 20;
  if (temTarefaPendente) urgencia += 15;
  if (examesPendentes > 0 || semDentistaGest) urgencia += 10;

  const badges: SubfilterBadge[] = [];
  if (pos40) badges.push({ label: `⚠️ ${gest?.semanas} sem. · Verificar parto`, tone: "critico" });
  if (af) badges.push({ label: `⚠️ ${af.label}`, tone: "critico" });
  if (puerperalAtraso) badges.push({ label: "Puerperal atrasada", tone: "critico" });
  else if (puerperalVence7 && pu) badges.push({ label: `Puerperal vence em ${pu.restam}d`, tone: "aviso" });
  if (puerperio42) badges.push({ label: "42+ dias · Encerrar puerpério", tone: "aviso" });
  if (semRnVinculado) badges.push({ label: "Sem RN vinculado", tone: "info" });
  if (semConsultaMes && !nuncaConsultou) badges.push({ label: "Sem consulta no mês", tone: "critico" });
  if (vacinasAtrasadas > 0) {
    badges.push({
      label: `${vacinasAtrasadas} vacina${vacinasAtrasadas > 1 ? "s" : ""} atrasada${vacinasAtrasadas > 1 ? "s" : ""}`,
      tone: "critico",
    });
  }
  if (preNatalPendenteMes && gest) {
    badges.push({ label: `Pré-natal ${gest.mes}/${gest.metaMes} no mês`, tone: "critico" });
  }
  if (dtpaPendente && (gest?.semanas ?? 0) >= 20) badges.push({ label: "dTpa pendente", tone: "critico" });
  if (periodicaVencida && !af && per) {
    badges.push({ label: `Consulta vencida (${-per.restam}d)`, tone: "critico" });
  } else if (periodicaVencendo && per) {
    badges.push({ label: `Consulta vence em ${per.restam}d`, tone: "aviso" });
  }
  if (ivcfModAlto) badges.push({ label: "IVCF-20 Mod./Alto", tone: "aviso" });

  return {
    pos40,
    gestSemanas: gest?.semanas ?? null,
    preNatalPendenteMes,
    preNatalMesTexto: gest ? `${gest.mes}/${gest.metaMes}` : undefined,
    dtpaPendente,
    examesPendentes,
    semDentistaGest,
    captacaoTardia,
    puerperalAtraso,
    puerperalVence7,
    puerperalRestam: pu?.restam,
    puerperio42,
    semRnVinculado,
    child024,
    rn,
    semConsultaMes,
    vacinasAtrasadas,
    nuncaConsultou,
    mais2Anos,
    afastamentoLabel: af?.label,
    periodicaVencida,
    periodicaVencendo,
    periodicaRestam: per?.restam,
    semInfluenza12m,
    ivcfModAlto,
    temTarefaPendente,
    temCondicaoEspecial,
    temAlertaCritico,
    urgencia,
    badges,
  };
}

export function getSubfiltersForCategory(cat?: string): SubfilterDef[] {
  switch (cat) {
    case "gestante":
      return [
        {
          key: "pendencia",
          label: "Com pendência",
          tone: "critico",
          match: (f) =>
            f.pos40 ||
            f.preNatalPendenteMes ||
            f.dtpaPendente ||
            f.examesPendentes > 0 ||
            f.semDentistaGest ||
            f.captacaoTardia,
        },
        { key: "pos40", label: "40+ semanas", tone: "critico", match: (f) => f.pos40 },
        { key: "prenatal_mes", label: "Pré-natal pendente no mês", tone: "critico", match: (f) => f.preNatalPendenteMes },
        { key: "dtpa", label: "dTpa pendente", tone: "aviso", match: (f) => f.dtpaPendente },
        { key: "exames", label: "Exames pendentes", tone: "aviso", match: (f) => f.examesPendentes > 0 },
        { key: "dentista", label: "Sem dentista", tone: "aviso", match: (f) => f.semDentistaGest },
        { key: "captacao", label: "Captação tardia", tone: "aviso", match: (f) => f.captacaoTardia },
      ];

    case "puerpera":
      return [
        {
          key: "pendencia",
          label: "Com pendência",
          tone: "critico",
          match: (f) => f.puerperalAtraso || f.puerperalVence7 || f.semRnVinculado || f.puerperio42,
        },
        { key: "pu_atraso", label: "Consulta em atraso", tone: "critico", match: (f) => f.puerperalAtraso },
        { key: "pu_vence7", label: "Vence em até 7d", tone: "aviso", match: (f) => f.puerperalVence7 },
        { key: "sem_rn", label: "Sem RN vinculado", tone: "info", match: (f) => f.semRnVinculado },
        { key: "pu_42", label: "42+ dias (encerrar)", tone: "aviso", match: (f) => f.puerperio42 },
      ];

    case "crianca":
      return [
        {
          key: "pendencia",
          label: "Com pendência",
          tone: "critico",
          match: (f) => f.semConsultaMes || f.nuncaConsultou || f.vacinasAtrasadas > 0,
        },
        { key: "sem_mes", label: "Sem consulta no mês", tone: "critico", match: (f) => f.semConsultaMes },
        { key: "nunca", label: "Nunca consultou", tone: "critico", match: (f) => f.nuncaConsultou },
        { key: "vacinas", label: "Vacina(s) atrasada(s)", tone: "critico", match: (f) => f.vacinasAtrasadas > 0 },
        { key: "c024", label: "0–24 meses", tone: "info", match: (f) => f.child024 },
        { key: "rn", label: "Recém-nascido (0–28d)", tone: "info", match: (f) => f.rn },
      ];

    case "hipertenso":
    case "diabetico":
      return [
        {
          key: "pendencia",
          label: "Com pendência",
          tone: "critico",
          match: (f) => f.nuncaConsultou || f.mais2Anos || f.periodicaVencida || f.periodicaVencendo,
        },
        { key: "nunca", label: "Nunca consultou", tone: "critico", match: (f) => f.nuncaConsultou },
        { key: "mais2", label: "+2 anos sem consulta", tone: "critico", match: (f) => f.mais2Anos },
        { key: "vencida", label: "Vencida (> 6 meses)", tone: "critico", match: (f) => f.periodicaVencida },
        { key: "vence30", label: "Vence em até 30d", tone: "aviso", match: (f) => f.periodicaVencendo },
      ];

    case "idoso":
      return [
        {
          key: "pendencia",
          label: "Com pendência",
          tone: "critico",
          match: (f) =>
            f.nuncaConsultou ||
            f.mais2Anos ||
            f.periodicaVencida ||
            f.periodicaVencendo ||
            f.semInfluenza12m ||
            f.ivcfModAlto,
        },
        { key: "nunca", label: "Nunca consultou", tone: "critico", match: (f) => f.nuncaConsultou },
        { key: "mais2", label: "+2 anos sem consulta", tone: "critico", match: (f) => f.mais2Anos },
        { key: "vencida", label: "Consulta vencida", tone: "critico", match: (f) => f.periodicaVencida },
        { key: "vence30", label: "Vence em até 30d", tone: "aviso", match: (f) => f.periodicaVencendo },
        { key: "influenza", label: "Sem Influenza (12m)", tone: "aviso", match: (f) => f.semInfluenza12m },
        { key: "ivcf", label: "IVCF-20 Mod./Alto", tone: "aviso", match: (f) => f.ivcfModAlto },
      ];

    case undefined:
      return [
        {
          key: "pendencia",
          label: "Com pendência",
          tone: "critico",
          match: (f) => f.temAlertaCritico || f.periodicaVencendo || f.puerperio42 || f.semRnVinculado,
        },
        { key: "critico", label: "Alerta crítico", tone: "critico", match: (f) => f.temAlertaCritico },
        { key: "nunca", label: "Nunca consultou", tone: "critico", match: (f) => f.nuncaConsultou },
        { key: "mais2", label: "+2 anos sem consulta", tone: "critico", match: (f) => f.mais2Anos },
        { key: "vencida", label: "Periódica vencida", tone: "critico", match: (f) => f.periodicaVencida },
        { key: "vence30", label: "Vence em 30d", tone: "aviso", match: (f) => f.periodicaVencendo },
        { key: "tarefa", label: "Com tarefa pendente", tone: "info", match: (f) => f.temTarefaPendente },
      ];

    default:
      return [
        {
          key: "pendencia",
          label: "Com pendência",
          tone: "critico",
          match: (f) =>
            f.nuncaConsultou ||
            f.mais2Anos ||
            f.periodicaVencida ||
            f.periodicaVencendo ||
            f.temTarefaPendente,
        },
        { key: "nunca", label: "Nunca consultou", tone: "critico", match: (f) => f.nuncaConsultou },
        { key: "mais2", label: "+2 anos sem consulta", tone: "critico", match: (f) => f.mais2Anos },
        {
          key: "periodica",
          label: "Periódica vencida/vencendo",
          tone: "aviso",
          match: (f) => f.periodicaVencida || f.periodicaVencendo,
        },
        { key: "tarefa", label: "Com tarefa pendente", tone: "info", match: (f) => f.temTarefaPendente },
        { key: "condicao", label: "Condição especial", tone: "info", match: (f) => f.temCondicaoEspecial },
      ];
  }
}

function normAddr(addr?: string): string {
  if (!addr?.trim()) return "zzzzzz";
  return addr
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export function sortWithFlags(
  items: { p: Patient; f: PatientFlags }[],
  mode: SortMode,
): { p: Patient; f: PatientFlags }[] {
  return [...items].sort((a, b) => {
    if (mode === "urgencia") {
      if (b.f.urgencia !== a.f.urgencia) return b.f.urgencia - a.f.urgencia;
      return a.p.nome.localeCompare(b.p.nome);
    }
    if (mode === "rua") {
      const ra = normAddr(a.p.endereco);
      const rb = normAddr(b.p.endereco);
      if (ra !== rb) return ra.localeCompare(rb);
      return a.p.nome.localeCompare(b.p.nome);
    }
    return a.p.nome.localeCompare(b.p.nome);
  });
}

export function gerarListaFiltradaTexto(
  items: { p: Patient; f: PatientFlags }[],
  cat?: string,
  subLabel?: string,
): string {
  const tituloCat = cat ? groupLabel(cat as GroupKey) : "Todos os pacientes";
  const linhas: string[] = [
    `*LISTA DE CAMPO — ACS CONECTADO*`,
    `*Filtro:* ${tituloCat}${subLabel ? ` · ${subLabel}` : ""} (${items.length})`,
    "",
  ];
  for (const { p, f } of items) {
    const pend = f.badges.map((b) => b.label.replace(/^⚠️\s*/, "")).join(" | ");
    linhas.push(`• *${p.nome}* (${ageLabel(p.nascimento)} · nasc. ${fmtDate(p.nascimento)})`);
    const docs = [p.cpf && `CPF: ${p.cpf}`, p.sus && `SUS: ${p.sus}`].filter(Boolean).join(" · ");
    if (docs) linhas.push(`  ${docs}`);
    if (p.endereco) linhas.push(`  End.: ${p.endereco}`);
    if (p.contato) linhas.push(`  Tel.: ${p.contato}`);
    if (pend) linhas.push(`  Status: ${pend}`);
  }
  return linhas.join("\n");
}
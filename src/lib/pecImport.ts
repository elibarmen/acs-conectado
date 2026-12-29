import {
  formatCpf,
  formatPa,
  onlyDigits,
  type GroupKey,
  type Patient,
} from "@/lib/acs";

export type PecPreviewRow = {
  tempId: string;
  selecionado: boolean;
  existingId?: string | undefined;
  existingNome?: string | undefined;
  existingGrupos?: GroupKey[] | undefined;
  nome: string;
  nascimento: string;
  sexo?: "masculino" | "feminino" | undefined;
  cpf: string;
  sus?: string | undefined;
  contato?: string | undefined;
  endereco?: string | undefined;
  microarea?: string | undefined;
  grupoImportado: GroupKey;
  isPuerpera?: boolean | undefined;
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

export type PecParseResult =
  | {
      ok: true;
      listaTematica: string;
      grupoPrincipal: GroupKey;
      rows: PecPreviewRow[];
    }
  | { ok: false; erro: string };

/** Decodifica o arquivo do PEC (padrão ISO-8859-1 / latin1, com suporte a UTF-8). */
export function decodePecBuffer(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const hasUtf8Bom = bytes.length >= 3 && bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf;
  if (hasUtf8Bom) {
    return new TextDecoder("utf-8").decode(buffer);
  }
  const utf8 = new TextDecoder("utf-8", { fatal: false }).decode(buffer);
  if (!utf8.includes("\uFFFD")) {
    return utf8;
  }
  return new TextDecoder("iso-8859-1").decode(buffer);
}

function normKey(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function parseCsvLine(line: string, sep = ";"): string[] {
  const out: string[] = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === sep && !inQuotes) {
      out.push(cur.trim());
      cur = "";
    } else {
      cur += ch;
    }
  }
  out.push(cur.trim());
  return out;
}

function cleanVal(v?: string): string | undefined {
  if (!v) return undefined;
  const t = v.trim();
  if (!t || t === "-" || t === "—") return undefined;
  return t;
}

/** Converte DD/MM/AAAA ou AAAA-MM-DD para ISO (AAAA-MM-DD). */
export function parsePecDate(raw?: string): string | undefined {
  const v = cleanVal(raw);
  if (!v) return undefined;
  const br = v.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (br) return `${br[3]}-${br[2]}-${br[1]}`;
  const iso = v.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (iso) return v;
  return undefined;
}

function extractFirstDate(raw?: string): string | undefined {
  const v = cleanVal(raw);
  if (!v) return undefined;
  const br = v.match(/(\d{2})\/(\d{2})\/(\d{4})/);
  if (br) return `${br[3]}-${br[2]}-${br[1]}`;
  const iso = v.match(/(\d{4})-(\d{2})-(\d{2})/);
  if (iso) return iso[0];
  return undefined;
}

function parseNumberStr(raw?: string): string | undefined {
  const v = cleanVal(raw);
  if (!v) return undefined;
  const num = Number(v.replace(",", "."));
  if (!Number.isFinite(num) || num <= 0) return undefined;
  return String(Number(num.toFixed(1))).replace(".", ",");
}

function buildEndereco(get: (k: string) => string | undefined): string | undefined {
  const rua = cleanVal(get("rua"));
  const numero = cleanVal(get("numero"));
  const comp = cleanVal(get("complemento"));
  const bairro = cleanVal(get("bairro"));
  const partes: string[] = [];
  if (rua) partes.push(numero ? `${rua}, ${numero}` : rua);
  if (comp) partes.push(comp);
  if (bairro) partes.push(bairro);
  return partes.length ? partes.join(" - ") : undefined;
}

function parseVacinasInfantis(get: (k: string) => string | undefined): Record<string, string> {
  const vac: Record<string, string> = {};

  const parseEntries = (colKey: string) => {
    const raw = cleanVal(get(colKey));
    if (!raw) return [] as { dose: string; data: string; desc: string }[];
    return raw
      .split("|")
      .map((part) => {
        const segs = part.split(" - ").map((s) => s.trim());
        const dose = (segs[0] ?? "").toUpperCase();
        const data = extractFirstDate(segs[1] ?? part);
        const desc = normKey(segs.slice(2).join(" ") || part);
        return data ? { dose, data, desc } : null;
      })
      .filter((x): x is { dose: string; data: string; desc: string } => x !== null);
  };

  for (const e of parseEntries("difteria tetano pertusis hepatite b haemophilus influenza b")) {
    if (e.desc.includes("hepatite b") || e.desc.includes(" hb")) {
      vac["hepb"] = e.data;
    } else if (e.desc.includes("penta")) {
      if (e.dose === "D1") vac["penta1"] = e.data;
      else if (e.dose === "D2") vac["penta2"] = e.data;
      else if (e.dose === "D3") vac["penta3"] = e.data;
    } else if (e.desc.includes("dtp")) {
      if (e.dose === "R1" || e.dose === "REF") vac["dtp1"] = e.data;
    }
  }

  for (const e of parseEntries("poliomielite")) {
    if (e.dose === "D1") vac["vip1"] = e.data;
    else if (e.dose === "D2") vac["vip2"] = e.data;
    else if (e.dose === "D3") vac["vip3"] = e.data;
    else if (e.dose === "R1" || e.dose === "REF") vac["vop1"] = e.data;
  }

  for (const e of parseEntries("sarampo caxumba rubeola")) {
    if (e.dose === "D1") vac["scr1"] = e.data;
    else if (e.dose === "D2") vac["tetra"] = e.data;
  }

  for (const e of parseEntries("pneumococica")) {
    if (e.dose === "D1") vac["pneumo1"] = e.data;
    else if (e.dose === "D2") vac["pneumo2"] = e.data;
    else if (e.dose === "REF" || e.dose === "R1" || e.dose === "DU") vac["pneumoR"] = e.data;
  }

  return vac;
}

function detectGrupoFromTema(tema: string, headerKeys: Set<string>): GroupKey {
  const n = normKey(tema);
  if (n.includes("gestacao") || n.includes("puerperio") || headerKeys.has("dum")) return "gestante";
  if (n.includes("infantil") || headerKeys.has("poliomielite")) return "crianca";
  if (n.includes("idosa") || n.includes("idoso") || headerKeys.has("ivcf 20 indice")) return "idoso";
  if (n.includes("hipertensao")) return "hipertenso";
  if (n.includes("diabetes") || headerKeys.has("hemoglobina glicada")) return "diabetico";
  return "geral";
}

export function parsePecCsv(text: string, existingPatients: Patient[]): PecParseResult {
  const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) {
    return { ok: false, erro: "Arquivo vazio ou sem linhas suficientes." };
  }

  let listaTematica = "Não identificada";
  for (let i = 0; i < Math.min(35, lines.length); i++) {
    const parts = parseCsvLine(lines[i], ";");
    if (parts.length >= 2 && normKey(parts[0]) === "lista tematica") {
      listaTematica = parts[1].trim();
      break;
    }
  }

  const headerIdx = lines.findIndex((l) => (l.match(/;/g)?.length ?? 0) >= 15);
  if (headerIdx === -1) {
    return {
      ok: false,
      erro: "Não foi possível localizar o cabeçalho da tabela do PEC (arquivo separado por ';').",
    };
  }

  const rawHeaders = parseCsvLine(lines[headerIdx], ";");
  const colIndex = new Map<string, number>();
  rawHeaders.forEach((h, idx) => {
    const k = normKey(h);
    if (k && !colIndex.has(k)) colIndex.set(k, idx);
  });

  if (!colIndex.has("nome") || !colIndex.has("data de nascimento")) {
    return {
      ok: false,
      erro: "Colunas obrigatórias ('Nome' e 'Data de nascimento') não encontradas neste CSV.",
    };
  }

  const grupoPrincipal = detectGrupoFromTema(listaTematica, new Set(colIndex.keys()));

  const byCpf = new Map<string, Patient>();
  const bySus = new Map<string, Patient>();
  for (const p of existingPatients) {
    const c = onlyDigits(p.cpf);
    if (c.length === 11) byCpf.set(c, p);
    const s = onlyDigits(p.sus);
    if (s.length >= 10) bySus.set(s, p);
  }

  const rows: PecPreviewRow[] = [];

  for (let i = headerIdx + 1; i < lines.length; i++) {
    const cols = parseCsvLine(lines[i], ";");
    if (cols.length < 5) continue;
    const get = (key: string) => {
      const idx = colIndex.get(key);
      return idx !== undefined ? cols[idx] : undefined;
    };

    const nome = cleanVal(get("nome"));
    const nascimento = parsePecDate(get("data de nascimento"));
    if (!nome || !nascimento) continue;

    const cpfRaw = cleanVal(get("cpf"));
    const cpf = cpfRaw ? formatCpf(cpfRaw) : "";
    const sus = cleanVal(get("cns"));
    const sexoRaw = normKey(get("sexo") ?? "");
    const sexo: "masculino" | "feminino" | undefined =
      sexoRaw === "feminino" ? "feminino" : sexoRaw === "masculino" ? "masculino" : undefined;

    const contato =
      cleanVal(get("telefone celular")) ??
      cleanVal(get("telefone de contato")) ??
      cleanVal(get("telefone residencial"));
    const microarea = cleanVal(get("microarea"));
    const endereco = buildEndereco(get);

    const cpfDigits = onlyDigits(cpf);
    const susDigits = onlyDigits(sus);
    const existing =
      (cpfDigits.length === 11 ? byCpf.get(cpfDigits) : undefined) ??
      (susDigits.length >= 10 ? bySus.get(susDigits) : undefined);

    const vacinas: Record<string, string> = {};
    let dum: string | undefined;
    let dpp: string | undefined;
    let captacaoPrecoce: boolean | undefined;
    let examesGestante: Record<string, boolean> | undefined;
    let isPuerpera: boolean | undefined;

    if (grupoPrincipal === "gestante") {
      dum = parsePecDate(get("dum"));
      dpp = parsePecDate(get("dpp dum")) ?? parsePecDate(get("dpp ecografia obstetrica"));
      const qtd12 = Number(cleanVal(get("quantidade de atendimentos ate 12 semanas no pre natal")) ?? "0");
      if (Number.isFinite(qtd12)) captacaoPrecoce = qtd12 > 0;

      const dtpaData = extractFirstDate(get("dtpa"));
      if (dtpaData) vacinas["g_dtpa"] = dtpaData;

      const isSim = (k: string) => normKey(get(k) ?? "") === "sim";
      examesGestante = {
        hiv1: isSim("exame de hiv no primeiro trimestre"),
        sifilis1: isSim("exame de sifilis no primeiro trimestre"),
        hepb: isSim("exame de hepatite b no primeiro trimestre"),
        hepc: isSim("exame de hepatite c no primeiro trimestre"),
        hiv3: isSim("exame de hiv no terceiro trimestre"),
        sifilis3: isSim("exame de sifilis no terceiro trimestre"),
      };

      const ultPuerp = parsePecDate(get("ultima consulta de puerperio"));
      const qtdPuerp = Number(cleanVal(get("quantidade de atendimentos no puerperio")) ?? "0");
      if (ultPuerp || (Number.isFinite(qtdPuerp) && qtdPuerp > 0)) {
        isPuerpera = true;
      }
    }

    if (grupoPrincipal === "crianca") {
      Object.assign(vacinas, parseVacinasInfantis(get));
    }

    if (grupoPrincipal === "idoso") {
      const infData = extractFirstDate(get("influenza ultimos 12 meses"));
      if (infData) vacinas["influenza"] = infData;
    }

    const ultimaConsulta =
      parsePecDate(get("data da ultima consulta medica ou de enfermagem")) ??
      parsePecDate(get("data da ultima consulta")) ??
      parsePecDate(get("ultima consulta de pre natal")) ??
      parsePecDate(get("data da primeira consulta presencial"));

    const ultimoPeso = parseNumberStr(get("ultima medicao de peso"));
    const ultimaAltura = parseNumberStr(get("ultima medicao de altura"));
    const paRaw = cleanVal(get("ultima medicao de pressao arterial"));
    const ultimaPa = paRaw ? formatPa(paRaw) : undefined;
    const dataSinais =
      parsePecDate(get("data da ultima medicao de pressao arterial")) ??
      parsePecDate(get("data da ultima medicao de peso")) ??
      ultimaConsulta;

    const extras: string[] = [];
    const hba1c = cleanVal(get("hemoglobina glicada"));
    const dataHba1c = parsePecDate(get("data da ultima avaliacao de hemoglobina glicada"));
    if (hba1c) {
      extras.push(`HbA1c: ${hba1c}%${dataHba1c ? ` (${dataHba1c.split("-").reverse().join("/")})` : ""}`);
    }
    const dataPes = parsePecDate(get("data da avaliacao dos pes"));
    if (dataPes) {
      extras.push(`Avaliação dos pés: ${dataPes.split("-").reverse().join("/")}`);
    }
    const risco = cleanVal(get("risco gestacional"));
    if (risco && normKey(risco) !== "habitual") {
      extras.push(`Risco gestacional: ${risco}`);
    }
    const ivcfIndice = cleanVal(get("ivcf 20 indice"));
    if (ivcfIndice && normKey(ivcfIndice) !== "sem registro") {
      const ivcfPts = cleanVal(get("ivcf 20 pontuacao"));
      const ivcfData = parsePecDate(get("ivcf 20 data do registro"));
      const ivcfDims = cleanVal(get("ivcf 20 dimensoes alteradas"));
      extras.push(
        `IVCF-20: ${ivcfIndice}${ivcfPts ? ` (${ivcfPts} pts)` : ""}${
          ivcfData ? ` em ${ivcfData.split("-").reverse().join("/")}` : ""
        }${ivcfDims && normKey(ivcfIndice) !== "baixo" ? ` — ${ivcfDims}` : ""}`,
      );
    }

    rows.push({
      tempId: `${i}-${cpfDigits || susDigits || nome}`,
      selecionado: true,
      existingId: existing?.id,
      existingNome: existing?.nome,
      existingGrupos: existing?.grupos,
      nome,
      nascimento,
      sexo,
      cpf,
      sus,
      contato,
      endereco,
      microarea,
      grupoImportado: isPuerpera ? "puerpera" : grupoPrincipal,
      isPuerpera,
      dum,
      dpp,
      usarDumDpp: Boolean(dum || dpp),
      captacaoPrecoce,
      examesGestante,
      vacinas,
      ultimaConsulta,
      ultimoPeso,
      ultimaAltura,
      ultimaPa,
      dataSinais,
      notaExtra: extras.length ? extras.join(" · ") : undefined,
    });
  }

  if (rows.length === 0) {
    return { ok: false, erro: "Nenhum paciente encontrado nas linhas deste CSV." };
  }

  return {
    ok: true,
    listaTematica,
    grupoPrincipal,
    rows,
  };
}
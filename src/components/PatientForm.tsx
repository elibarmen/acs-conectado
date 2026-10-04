import { useState } from "react";
import {
  ageLabel, ageMonths, allCategories, dppFromDum, fmtDate, formatCpf, gestIG, igLabel, isChild, normalizedGroups, onlyDigits, todayISO, useAcs,
  type GroupKey, type Patient,
} from "@/lib/acs";
import { SimNao } from "@/components/SimNao";

type Props = { initial?: Patient; onSubmit: (p: Omit<Patient, "id" | "vacinas">) => void; submitLabel: string };

export function PatientForm({ initial, onSubmit, submitLabel }: Props) {
  const [f, setF] = useState({
    nome: initial?.nome ?? "", nascimento: initial?.nascimento ?? "", cpf: initial?.cpf ?? "", sus: initial?.sus ?? "",
    sexo: initial?.sexo ?? ("" as "" | "masculino" | "feminino"), nomeMae: initial?.nomeMae ?? "",
    contato: initial?.contato ?? "", endereco: initial?.endereco ?? "", microarea: initial?.microarea ?? "", condicoes: initial?.condicoes ?? "",
  });
  const s = useAcs();
  const cats = allCategories(s).filter((c) => !["crianca", "idoso", "geral"].includes(c.key));
  const [grupos, setGrupos] = useState<GroupKey[]>(initial?.grupos ?? []);
  const [gest, setGest] = useState<NonNullable<Patient["gestante"]>>(initial?.gestante ?? {});
  const [cuid, setCuid] = useState(initial?.cuidados ?? {});
  const [puer, setPuer] = useState<NonNullable<Patient["puerperio"]>>(initial?.puerperio ?? { parto: todayISO() });
  const [ultima, setUltima] = useState(initial?.ultimaConsulta ?? "");
  const [err, setErr] = useState<string | null>(null);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setF({ ...f, [k]: k === "cpf" ? formatCpf(e.target.value) : e.target.value });
  const child = !!f.nascimento && isChild({ nascimento: f.nascimento } as Patient);
  const disabledCategory = (g: GroupKey) => (g === "gestante" || g === "puerpera") && (f.sexo === "masculino" || child);
  const toggle = (g: GroupKey) => {
    if (disabledCategory(g)) return;
    if (grupos.includes(g)) return setGrupos(grupos.filter((x) => x !== g));
    setGrupos([...grupos.filter((x) => !(g === "gestante" && x === "puerpera") && !(g === "puerpera" && x === "gestante")), g]);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (f.nome.trim().length < 3) return setErr("Informe o nome completo.");
    if (!f.nascimento) return setErr("Informe a data de nascimento.");
    if (!f.sexo) return setErr("Selecione o sexo.");
    if (f.nomeMae.trim().length < 3) return setErr("Informe o nome da mãe.");
    if (onlyDigits(f.cpf).length !== 11) return setErr("CPF deve ter 11 dígitos.");
    if (grupos.includes("puerpera") && (!puer.parto || !puer.tipoParto || !puer.situacao || !puer.localParto?.trim())) return setErr("Preencha todos os dados do parto da puérpera.");
    const cleanGroups = normalizedGroups({ nascimento: f.nascimento, sexo: f.sexo, grupos });
    setErr(null);
    onSubmit({
      ...f, sexo: f.sexo as "masculino" | "feminino", nome: f.nome.trim().slice(0, 120), nomeMae: f.nomeMae.trim().slice(0, 120), condicoes: f.condicoes.slice(0, 2000),
      grupos: cleanGroups,
      gestante: cleanGroups.includes("gestante") ? { ...gest, dpp: gest.dum ? dppFromDum(gest.dum) : gest.dpp } : undefined,
      cuidados: cleanGroups.includes("acamado") || cleanGroups.includes("domiciliado") ? cuid : undefined,
      puerperio: cleanGroups.includes("puerpera") ? puer : initial?.puerperio,
      ultimaConsulta: ultima || undefined,
      saida: initial?.saida,
      gestacoesEncerradas: initial?.gestacoesEncerradas,
    });
  };

  return (
    <form onSubmit={submit} className="space-y-5">
      <section className="card space-y-3">
        <h2 className="font-bold">Identificação</h2>
        <div><label className="label">Nome completo *</label><input className="input" value={f.nome} onChange={set("nome")} maxLength={120} /></div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div><label className="label">Data de nascimento *</label><input type="date" className="input" value={f.nascimento} onChange={(e) => {
            const nascimento = e.target.value;
            setF({ ...f, nascimento });
            if (nascimento && isChild({ nascimento } as Patient)) setGrupos(grupos.filter((g) => g !== "gestante" && g !== "puerpera" && g !== "idoso"));
          }} />
            {f.nascimento && <p className="mt-1 text-xs font-semibold text-primary">Idade: {ageLabel(f.nascimento)}</p>}</div>
          <div><label className="label">CPF *</label><input inputMode="numeric" className="input" value={f.cpf} onChange={set("cpf")} placeholder="000.000.000-00" /></div>
          <div><label className="label">Sexo *</label><select className="input" value={f.sexo} onChange={(e) => {
            const sexo = e.target.value as "" | "masculino" | "feminino";
            setF({ ...f, sexo });
            if (sexo === "masculino") setGrupos(grupos.filter((g) => g !== "gestante" && g !== "puerpera"));
          }}><option value="">Selecione</option><option value="feminino">Feminino</option><option value="masculino">Masculino</option></select></div>
          <div><label className="label">Nome da mãe *</label><input className="input" value={f.nomeMae} onChange={set("nomeMae")} maxLength={120} /></div>
          <div><label className="label">Cartão SUS (opcional)</label><input inputMode="numeric" className="input" value={f.sus} onChange={set("sus")} maxLength={20} /></div>
          <div><label className="label">Contato / WhatsApp</label><input inputMode="tel" className="input" value={f.contato} onChange={set("contato")} placeholder="(11) 90000-0000" maxLength={20} /></div>
          <div><label className="label">Endereço</label><input className="input" value={f.endereco} onChange={set("endereco")} maxLength={160} /></div>
          <div><label className="label">Microárea</label><input className="input" value={f.microarea} onChange={set("microarea")} maxLength={10} /></div>
        </div>
      </section>

      <section className="card space-y-3">
        <h2 className="font-bold">Categorias</h2>
        <p className="text-xs text-muted-foreground">Recém-nascidos, crianças até 11 anos, idosos a partir de 60 anos e Geral são definidos automaticamente pela idade e condições.</p>
        <div className="flex flex-wrap gap-2">
          {cats.map((g) => (
            <button type="button" key={g.key} onClick={() => toggle(g.key)} disabled={disabledCategory(g.key)}
              className={`rounded-full border px-3 py-2 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-40 ${grupos.includes(g.key) ? "border-primary bg-primary text-primary-foreground" : "bg-card"}`}>
              {g.short}
            </button>
          ))}
        </div>
        {grupos.includes("gestante") && (
          <div className="space-y-3 rounded-xl bg-muted p-3">
            <div className="grid gap-3 sm:grid-cols-3">
              <div><label className="label">DUM (última menstruação)</label><input type="date" className="input" value={gest.dum ?? ""} onChange={(e) => setGest({ ...gest, dum: e.target.value || undefined })} /></div>
              <div><label className="label">DPP {gest.dum ? "(automática)" : ""}</label>
                {gest.dum ? <div className="input flex items-center font-semibold">{fmtDate(dppFromDum(gest.dum))}</div>
                  : <input type="date" className="input" value={gest.dpp ?? ""} onChange={(e) => setGest({ ...gest, dpp: e.target.value })} />}</div>
              <div><label className="label">Idade gestacional</label>
                <div className="input flex items-center font-semibold">{igLabel(gestIG({ ...({} as Patient), gestante: gest }))}</div></div>
            </div>
            <div>
              <label className="label">Pré-natal iniciado até a 12ª semana?</label>
              <SimNao value={gest.captacaoPrecoce} onChange={(v) => setGest({ ...gest, captacaoPrecoce: v })} />
            </div>
            <div><label className="label">Observação do pré-natal</label><input className="input" value={gest.preNatal ?? ""} onChange={(e) => setGest({ ...gest, preNatal: e.target.value })} placeholder="Ex: UBS Central" /></div>
          </div>
        )}
        {grupos.includes("puerpera") && (
          <div className="grid gap-3 rounded-xl bg-muted p-3 sm:grid-cols-2">
            <div><label className="label">Data do parto/evento</label><input type="date" className="input" value={puer.parto} onChange={(e) => setPuer({ ...puer, parto: e.target.value })} /></div>
            <div><label className="label">Tipo de parto</label><select className="input" value={puer.tipoParto ?? ""} onChange={(e) => setPuer({ ...puer, tipoParto: e.target.value as NonNullable<typeof puer.tipoParto> })}><option value="">Selecione</option><option value="normal">Parto Normal (vaginal)</option><option value="cesarea">Cesárea</option><option value="perda">Aborto/Perda Gestacional</option></select></div>
            <div><label className="label">Situação gestacional</label><select className="input" value={puer.situacao ?? ""} onChange={(e) => setPuer({ ...puer, situacao: e.target.value as NonNullable<typeof puer.situacao> })}><option value="">Selecione</option><option value="termo">A termo</option><option value="prematuro">Prematuro/Antecipado</option><option value="pos_termo">Pós-termo</option></select></div>
            <div><label className="label">Local do parto</label><input className="input" value={puer.localParto ?? ""} maxLength={120} onChange={(e) => setPuer({ ...puer, localParto: e.target.value })} /></div>
          </div>
        )}
        {(grupos.includes("hipertenso") || grupos.includes("diabetico") || grupos.includes("idoso") || (f.nascimento && ageMonths(f.nascimento) >= 720)) && (
          <div className="grid gap-3 rounded-xl bg-muted p-3 sm:grid-cols-2">
            <div><label className="label">Data da última consulta</label><input type="date" className="input" value={ultima} onChange={(e) => setUltima(e.target.value)} /></div>
            <p className="self-end text-xs text-muted-foreground">Hipertensos e diabéticos: a cada 6 meses. Idosos: a cada 1 ano.</p>
          </div>
        )}
        {(grupos.includes("acamado") || grupos.includes("domiciliado")) && (
          <div className="grid gap-3 rounded-xl bg-muted p-3 sm:grid-cols-[1fr_2fr]">
            <div><label className="label">Frequência de visitas</label><select className="input" value={cuid.frequencia ?? ""} onChange={(e) => setCuid({ ...cuid, frequencia: e.target.value })}><option value="">Selecione</option><option>Mensal</option><option>Semanal</option><option>A pedido do paciente</option><option>Mensal + A pedido do paciente</option><option>Semanal + A pedido do paciente</option></select></div>
            <div><label className="label">Observações de cuidados</label><input className="input" value={cuid.observacoes ?? ""} onChange={(e) => setCuid({ ...cuid, observacoes: e.target.value })} /></div>
          </div>
        )}
      </section>

      <section className="card space-y-2 border-warning/40 bg-warning-soft">
        <h2 className="font-bold">Condições especiais, outras doenças e alergias</h2>
        <p className="text-xs text-muted-foreground">Doenças crônicas não listadas, deficiências, alergias e observações médicas importantes.</p>
        <textarea className="input min-h-28 py-2" value={f.condicoes} onChange={set("condicoes")} maxLength={2000} />
      </section>

      {err && <p className="rounded-xl bg-danger-soft p-3 text-sm font-semibold text-destructive">{err}</p>}
      <button className="btn-primary w-full sm:w-auto">{submitLabel}</button>
    </form>
  );
}

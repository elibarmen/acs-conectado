import { useState } from "react";
import { GROUPS, ageLabel, ageMonths, formatCpf, onlyDigits, type GroupKey, type Patient } from "@/lib/acs";

type Props = { initial?: Patient; onSubmit: (p: Omit<Patient, "id" | "vacinas">) => void; submitLabel: string };

export function PatientForm({ initial, onSubmit, submitLabel }: Props) {
  const [f, setF] = useState({
    nome: initial?.nome ?? "", nascimento: initial?.nascimento ?? "", cpf: initial?.cpf ?? "", sus: initial?.sus ?? "",
    contato: initial?.contato ?? "", endereco: initial?.endereco ?? "", microarea: initial?.microarea ?? "", condicoes: initial?.condicoes ?? "",
  });
  const [grupos, setGrupos] = useState<GroupKey[]>(initial?.grupos ?? []);
  const [gest, setGest] = useState(initial?.gestante ?? {});
  const [cuid, setCuid] = useState(initial?.cuidados ?? {});
  const [err, setErr] = useState<string | null>(null);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setF({ ...f, [k]: k === "cpf" ? formatCpf(e.target.value) : e.target.value });
  const toggle = (g: GroupKey) => setGrupos(grupos.includes(g) ? grupos.filter((x) => x !== g) : [...grupos, g]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (f.nome.trim().length < 3) return setErr("Informe o nome completo.");
    if (!f.nascimento) return setErr("Informe a data de nascimento.");
    if (onlyDigits(f.cpf).length !== 11) return setErr("CPF deve ter 11 dígitos.");
    setErr(null);
    onSubmit({
      ...f, nome: f.nome.trim().slice(0, 120), condicoes: f.condicoes.slice(0, 2000),
      grupos: ageMonths(f.nascimento) <= 24 && !grupos.includes("crianca") ? [...grupos, "crianca"] : grupos,
      gestante: grupos.includes("gestante") ? gest : undefined,
      cuidados: grupos.includes("acamado") || grupos.includes("domiciliado") ? cuid : undefined,
    });
  };

  return (
    <form onSubmit={submit} className="space-y-5">
      <section className="card space-y-3">
        <h2 className="font-bold">Identificação</h2>
        <div><label className="label">Nome completo *</label><input className="input" value={f.nome} onChange={set("nome")} maxLength={120} /></div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div><label className="label">Data de nascimento *</label><input type="date" className="input" value={f.nascimento} onChange={set("nascimento")} />
            {f.nascimento && <p className="mt-1 text-xs font-semibold text-primary">Idade: {ageLabel(f.nascimento)}</p>}</div>
          <div><label className="label">CPF *</label><input inputMode="numeric" className="input" value={f.cpf} onChange={set("cpf")} placeholder="000.000.000-00" /></div>
          <div><label className="label">Cartão SUS (opcional)</label><input inputMode="numeric" className="input" value={f.sus} onChange={set("sus")} maxLength={20} /></div>
          <div><label className="label">Contato / WhatsApp</label><input inputMode="tel" className="input" value={f.contato} onChange={set("contato")} placeholder="(11) 90000-0000" maxLength={20} /></div>
          <div><label className="label">Endereço</label><input className="input" value={f.endereco} onChange={set("endereco")} maxLength={160} /></div>
          <div><label className="label">Microárea</label><input className="input" value={f.microarea} onChange={set("microarea")} maxLength={10} /></div>
        </div>
      </section>

      <section className="card space-y-3">
        <h2 className="font-bold">Grupos prioritários</h2>
        <div className="flex flex-wrap gap-2">
          {GROUPS.map((g) => (
            <button type="button" key={g.key} onClick={() => toggle(g.key)}
              className={`rounded-full border px-3 py-2 text-sm font-semibold ${grupos.includes(g.key) ? "border-primary bg-primary text-primary-foreground" : "bg-card"}`}>
              {g.short}
            </button>
          ))}
        </div>
        {grupos.includes("gestante") && (
          <div className="grid gap-3 rounded-xl bg-muted p-3 sm:grid-cols-3">
            <div><label className="label">DPP</label><input type="date" className="input" value={gest.dpp ?? ""} onChange={(e) => setGest({ ...gest, dpp: e.target.value })} /></div>
            <div><label className="label">Idade gestacional (sem.)</label><input inputMode="numeric" className="input" value={gest.igSemanas ?? ""} onChange={(e) => setGest({ ...gest, igSemanas: e.target.value })} /></div>
            <div><label className="label">Pré-natal</label><input className="input" value={gest.preNatal ?? ""} onChange={(e) => setGest({ ...gest, preNatal: e.target.value })} placeholder="Ex: 4 consultas" /></div>
          </div>
        )}
        {(grupos.includes("acamado") || grupos.includes("domiciliado")) && (
          <div className="grid gap-3 rounded-xl bg-muted p-3 sm:grid-cols-[1fr_2fr]">
            <div><label className="label">Frequência de visitas</label><input className="input" value={cuid.frequencia ?? ""} onChange={(e) => setCuid({ ...cuid, frequencia: e.target.value })} placeholder="Ex: Semanal" /></div>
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

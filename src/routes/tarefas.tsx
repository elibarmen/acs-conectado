import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useRef, useState } from "react";
import {
  Bell,
  Check,
  CheckCircle2,
  ChevronRight,
  Circle,
  Clock,
  Copy,
  FileText,
  MapPin,
  MessageCircle,
  Pencil,
  RotateCcw,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { PatientPicker } from "@/components/PatientPicker";
import { ativos, fmtDate, todayISO, uid, update, useAcs, waLink, type Tarefa } from "@/lib/acs";
import { copyText } from "@/lib/patientFilters";

export const Route = createFileRoute("/tarefas")({
  head: () => ({
    meta: [
      { title: "Lembretes e tarefas — ACS Conectado" },
      { name: "description", content: "Lembretes e tarefas de campo vinculados aos pacientes da microárea." },
      { property: "og:title", content: "Lembretes e tarefas — ACS Conectado" },
      { property: "og:description", content: "Lembretes e tarefas de campo vinculados aos pacientes da microárea." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Tarefas,
});

const ATALHOS_TITULO = [
  "Busca ativa",
  "Entregar receita",
  "Agendar consulta",
  "Verificar caderneta de vacina",
  "Visita domiciliar",
  "Entregar resultado de exame",
];

function offsetDateISO(days: number) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

function Tarefas() {
  const s = useAcs();
  const today = todayISO();
  const tomorrow = offsetDateISO(1);
  const nextWeek = offsetDateISO(7);

  const listaAtivos = useMemo(() => ativos(s).sort((a, b) => a.nome.localeCompare(b.nome)), [s]);

  // Formulário de inserção
  const [titulo, setTitulo] = useState("");
  const [observacao, setObservacao] = useState("");
  const [patientId, setPatientId] = useState("");
  const [prazo, setPrazo] = useState(today);
  const [hora, setHora] = useState("");

  // Listagem e busca
  const [aba, setAba] = useState<"pendentes" | "concluidas">("pendentes");
  const [buscaLista, setBuscaLista] = useState("");

  // Edição inline
  const [editId, setEditId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({
    titulo: "",
    observacao: "",
    patientId: "",
    prazo: "",
    hora: "",
  });

  // Feedback de autocópia
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number | null>(null);

  function showToast(msg: string, key?: string) {
    setToast(msg);
    if (key) setCopiedKey(key);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => {
      setToast(null);
      setCopiedKey(null);
    }, 1800);
  }

  async function copiar(key: string, label: string, valor: string) {
    const ok = await copyText(valor);
    if (ok) showToast(`${label} copiado: ${valor}`, key);
  }

  function adicionarLembrete(e: React.FormEvent) {
    e.preventDefault();
    if (!titulo.trim()) return;
    update((st) => ({
      ...st,
      tarefas: [
        ...st.tarefas,
        {
          id: uid(),
          titulo: titulo.trim(),
          observacao: observacao.trim() || undefined,
          patientId: patientId || undefined,
          prazo: prazo || undefined,
          hora: hora || undefined,
          done: false,
        },
      ],
    }));
    setTitulo("");
    setObservacao("");
    setPatientId("");
    setPrazo(today);
    setHora("");
    setAba("pendentes");
    showToast("Lembrete adicionado às tarefas de campo!");
  }

  function abrirEdicao(t: Tarefa) {
    setEditId(t.id);
    setEditForm({
      titulo: t.titulo,
      observacao: t.observacao ?? "",
      patientId: t.patientId ?? "",
      prazo: t.prazo ?? "",
      hora: t.hora ?? "",
    });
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
              observacao: editForm.observacao.trim() || undefined,
              patientId: editForm.patientId || undefined,
              prazo: editForm.prazo || undefined,
              hora: editForm.hora || undefined,
            }
          : x,
      ),
    }));
    setEditId(null);
    showToast("Lembrete atualizado!");
  }

  const pendentes = useMemo(
    () =>
      s.tarefas
        .filter((t) => !t.done)
        .sort((a, b) => (a.prazo ?? "9").localeCompare(b.prazo ?? "9")),
    [s.tarefas],
  );
  const concluidas = useMemo(
    () =>
      s.tarefas
        .filter((t) => t.done)
        .sort((a, b) => (b.prazo ?? "").localeCompare(a.prazo ?? "")),
    [s.tarefas],
  );

  const vencidasCount = pendentes.filter((t) => t.prazo && t.prazo < today).length;
  const hojeCount = pendentes.filter((t) => t.prazo === today).length;

  const baseLista = aba === "pendentes" ? pendentes : concluidas;
  const listaExibida = useMemo(() => {
    const q = buscaLista.trim().toLowerCase();
    if (!q) return baseLista;
    return baseLista.filter((t) => {
      const p = s.patients.find((x) => x.id === t.patientId);
      return (
        t.titulo.toLowerCase().includes(q) ||
        (t.observacao ?? "").toLowerCase().includes(q) ||
        (p?.nome ?? "").toLowerCase().includes(q) ||
        (p?.endereco ?? "").toLowerCase().includes(q)
      );
    });
  }, [baseLista, buscaLista, s.patients]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold">Lembretes e tarefas</h1>
          <p className="text-xs text-muted-foreground">
            Tudo que você criar aqui aparece em destaque em <strong>Tarefas de campo</strong> na tela inicial.
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5 text-xs font-bold">
          {vencidasCount > 0 && (
            <span className="rounded-full bg-danger-soft px-3 py-1 text-destructive">
              {vencidasCount} vencida{vencidasCount > 1 ? "s" : ""}
            </span>
          )}
          {hojeCount > 0 && (
            <span className="rounded-full bg-warning-soft px-3 py-1 text-warning">
              {hojeCount} para hoje
            </span>
          )}
        </div>
      </div>

      {/* Formulário inteligente de criação */}
      <form onSubmit={adicionarLembrete} className="card space-y-4">
        <div className="space-y-2">
          <label className="label">Título do lembrete *</label>
          <input
            className="input"
            value={titulo}
            maxLength={160}
            placeholder="Ex: Solicitar exame de sangue do Seu João"
            onChange={(e) => setTitulo(e.target.value)}
          />
          <div className="flex flex-wrap gap-1.5">
            {ATALHOS_TITULO.map((atalho) => (
              <button
                key={atalho}
                type="button"
                onClick={() => setTitulo(atalho)}
                className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
                  titulo === atalho
                    ? "border-primary bg-primary text-primary-foreground"
                    : "bg-muted/50 text-muted-foreground hover:border-primary/50 hover:text-foreground"
                }`}
              >
                + {atalho}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="label">Paciente (busca automática por nome, CPF, CNS ou rua)</label>
          <PatientPicker patients={listaAtivos} value={patientId} onChange={setPatientId} />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label className="label">Data</label>
            <input type="date" className="input" value={prazo} onChange={(e) => setPrazo(e.target.value)} />
            <div className="flex flex-wrap gap-1.5">
              {[
                { label: "Hoje", val: today },
                { label: "Amanhã", val: tomorrow },
                { label: "+7 dias", val: nextWeek },
                { label: "Sem data", val: "" },
              ].map((opt) => (
                <button
                  key={opt.label}
                  type="button"
                  onClick={() => setPrazo(opt.val)}
                  className={`rounded-lg border px-2 py-0.5 text-[11px] font-bold transition ${
                    prazo === opt.val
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
            <input type="time" className="input" value={hora} onChange={(e) => setHora(e.target.value)} />
          </div>
        </div>

        <div>
          <label className="label">Observação do lembrete (opcional)</label>
          <textarea
            className="input min-h-16 py-2"
            value={observacao}
            maxLength={500}
            placeholder="Ex: Só está em casa após 16h / levar receita assinada / confirmar vacina"
            onChange={(e) => setObservacao(e.target.value)}
          />
        </div>

        <button type="submit" disabled={!titulo.trim()} className="btn-primary w-full sm:w-auto">
          <Bell className="h-4 w-4" /> Adicionar lembrete
        </button>
      </form>

      {/* Abas Pendentes / Concluídas */}
      <div className="grid grid-cols-2 gap-1 rounded-xl bg-muted p-1">
        <button
          type="button"
          onClick={() => setAba("pendentes")}
          className={`rounded-lg py-2 text-sm font-bold transition ${
            aba === "pendentes" ? "bg-card shadow-sm" : "text-muted-foreground"
          }`}
        >
          Pendentes ({pendentes.length})
        </button>
        <button
          type="button"
          onClick={() => setAba("concluidas")}
          className={`rounded-lg py-2 text-sm font-bold transition ${
            aba === "concluidas" ? "bg-card shadow-sm" : "text-muted-foreground"
          }`}
        >
          Concluídas ({concluidas.length})
        </button>
      </div>

      {(baseLista.length >= 4 || buscaLista) && (
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            className="input pl-9 pr-8"
            value={buscaLista}
            placeholder="Filtrar tarefas por título, paciente, rua ou observação..."
            onChange={(e) => setBuscaLista(e.target.value)}
          />
          {buscaLista && (
            <button
              type="button"
              onClick={() => setBuscaLista("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      )}

      {/* Lista de lembretes */}
      <div className="space-y-2.5">
        {listaExibida.length === 0 && (
          <div className="card text-sm text-muted-foreground">
            {buscaLista ? "Nenhum lembrete encontrado para esta busca." : "Nada por aqui."}
          </div>
        )}

        {listaExibida.map((t) => {
          const p = s.patients.find((x) => x.id === t.patientId);
          const late = !t.done && Boolean(t.prazo && t.prazo < today);
          const isToday = !t.done && t.prazo === today;
          const editando = editId === t.id;

          if (editando) {
            return (
              <div key={t.id} className="card space-y-3 border-2 border-primary/50">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-primary">Editar lembrete</span>
                  <button
                    type="button"
                    onClick={() => setEditId(null)}
                    className="text-xs font-semibold text-muted-foreground"
                  >
                    Cancelar
                  </button>
                </div>
                <div>
                  <label className="label">Título *</label>
                  <input
                    className="input"
                    value={editForm.titulo}
                    maxLength={160}
                    onChange={(e) => setEditForm({ ...editForm, titulo: e.target.value })}
                  />
                </div>
                <div>
                  <label className="label">Paciente</label>
                  <PatientPicker
                    patients={listaAtivos}
                    value={editForm.patientId}
                    onChange={(pid) => setEditForm({ ...editForm, patientId: pid })}
                  />
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="label">Data</label>
                    <input
                      type="date"
                      className="input"
                      value={editForm.prazo}
                      onChange={(e) => setEditForm({ ...editForm, prazo: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="label">Hora</label>
                    <input
                      type="time"
                      className="input"
                      value={editForm.hora}
                      onChange={(e) => setEditForm({ ...editForm, hora: e.target.value })}
                    />
                  </div>
                </div>
                <div>
                  <label className="label">Observação</label>
                  <textarea
                    className="input min-h-16 py-2"
                    value={editForm.observacao}
                    maxLength={500}
                    onChange={(e) => setEditForm({ ...editForm, observacao: e.target.value })}
                  />
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={!editForm.titulo.trim()}
                    onClick={() => salvarEdicao(t.id)}
                    className="btn-primary flex-1"
                  >
                    Salvar alterações
                  </button>
                  <button type="button" onClick={() => setEditId(null)} className="btn-outline">
                    Cancelar
                  </button>
                </div>
              </div>
            );
          }

          return (
            <div
              key={t.id}
              className={`rounded-2xl border border-l-4 p-3.5 transition ${
                t.done
                  ? "border-border border-l-success bg-muted/30"
                  : late
                    ? "border-destructive/40 border-l-destructive bg-danger-soft/30"
                    : isToday
                      ? "border-primary/40 border-l-primary bg-info-soft/30"
                      : "border-border border-l-muted-foreground/40 bg-card"
              }`}
            >
              <div className="flex items-start gap-3">
                <button
                  type="button"
                  aria-label={t.done ? "Reabrir tarefa" : "Concluir tarefa"}
                  onClick={() =>
                    update((st) => ({
                      ...st,
                      tarefas: st.tarefas.map((x) => (x.id === t.id ? { ...x, done: !x.done } : x)),
                    }))
                  }
                  className={`mt-0.5 shrink-0 ${
                    t.done ? "text-success hover:text-muted-foreground" : "text-muted-foreground hover:text-success"
                  }`}
                >
                  {t.done ? <CheckCircle2 className="h-5 w-5" /> : <Circle className="h-5 w-5" />}
                </button>

                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className={`text-sm font-bold leading-snug ${t.done ? "line-through opacity-75" : ""}`}>
                    {t.titulo}
                  </div>

                  {t.observacao && (
                    <div className="flex items-start gap-1.5 rounded-lg bg-muted/60 px-2.5 py-1.5 text-xs text-foreground">
                      <FileText className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                      <span className="whitespace-pre-wrap">{t.observacao}</span>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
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

                    {!p && <span className="chip text-[11px]">Geral da área</span>}
                  </div>

                  {p && (
                    <div className="space-y-1 rounded-xl border bg-card/90 p-2.5 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <Link
                          to="/pacientes/$id"
                          params={{ id: p.id }}
                          className="inline-flex items-center gap-1 font-bold text-primary hover:underline"
                        >
                          <span>{p.nome}</span>
                          <ChevronRight className="h-3.5 w-3.5" />
                        </Link>
                        {p.contato && (
                          <a
                            href={waLink(
                              p.contato,
                              `Olá, ${p.nome.split(" ")[0]}! Aqui é seu Agente Comunitário de Saúde. `,
                            )}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 rounded-lg bg-success-soft px-2 py-0.5 text-[11px] font-bold text-success hover:opacity-85"
                          >
                            <MessageCircle className="h-3 w-3" /> WhatsApp
                          </a>
                        )}
                      </div>
                      {p.endereco && (
                        <button
                          type="button"
                          title="Toque para copiar o endereço"
                          onClick={() => copiar(`end_${t.id}`, "Endereço", p.endereco!)}
                          className="inline-flex max-w-full items-center gap-1.5 rounded-md bg-muted/60 px-2 py-1 text-left text-muted-foreground transition hover:bg-primary/10 hover:text-primary"
                        >
                          <MapPin className="h-3.5 w-3.5 shrink-0" />
                          <span className="truncate">
                            {p.endereco}
                            {p.microarea ? ` · MA ${p.microarea}` : ""}
                          </span>
                          {copiedKey === `end_${t.id}` ? (
                            <Check className="h-3.5 w-3.5 shrink-0 text-success" />
                          ) : (
                            <Copy className="h-3 w-3 shrink-0 opacity-50" />
                          )}
                        </button>
                      )}
                    </div>
                  )}
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  {t.done && (
                    <button
                      type="button"
                      title="Reabrir tarefa"
                      onClick={() =>
                        update((st) => ({
                          ...st,
                          tarefas: st.tarefas.map((x) => (x.id === t.id ? { ...x, done: false } : x)),
                        }))
                      }
                      className="rounded-lg border bg-card p-1.5 text-muted-foreground hover:text-primary"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    title="Editar lembrete"
                    onClick={() => abrirEdicao(t)}
                    className="rounded-lg border bg-card p-1.5 text-muted-foreground hover:border-primary hover:text-primary"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    title="Excluir lembrete"
                    aria-label="Excluir lembrete"
                    onClick={() => {
                      if (confirm("Excluir este lembrete?")) {
                        update((st) => ({ ...st, tarefas: st.tarefas.filter((x) => x.id !== t.id) }));
                      }
                    }}
                    className="rounded-lg border bg-card p-1.5 text-muted-foreground hover:border-destructive/40 hover:text-destructive"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {toast && (
        <div className="fixed bottom-20 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-full bg-foreground px-4 py-2 text-xs font-bold text-background shadow-lg sm:bottom-6">
          <Check className="h-4 w-4 text-success" />
          <span className="max-w-[75vw] truncate">{toast}</span>
        </div>
      )}
    </div>
  );
}
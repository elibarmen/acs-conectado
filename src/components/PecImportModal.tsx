import { useRef, useState } from "react";
import { Check, FileSpreadsheet, Upload, X } from "lucide-react";
import {
  fmtDate,
  formatPaDisplay,
  groupLabel,
  importarPacientesPec,
  useAcs,
  type GroupKey,
} from "@/lib/acs";
import { decodePecBuffer, parsePecCsv, type PecPreviewRow } from "@/lib/pecImport";

export function PecImportModal({
  onClose,
  onImported,
}: {
  onClose: () => void;
  onImported: (msg: string) => void;
}) {
  const s = useAcs();
  const inputRef = useRef<HTMLInputElement>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [listaTematica, setListaTematica] = useState<string | null>(null);
  const [grupoPrincipal, setGrupoPrincipal] = useState<GroupKey | null>(null);
  const [rows, setRows] = useState<PecPreviewRow[]>([]);
  const [criarConsultaSinais, setCriarConsultaSinais] = useState(true);
  const [salvarNotasExtras, setSalvarNotasExtras] = useState(true);

  async function onPickFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setErro(null);
    try {
      const buf = await file.arrayBuffer();
      const text = decodePecBuffer(buf);
      const parsed = parsePecCsv(text, s.patients);
      if (!parsed.ok) {
        setErro(parsed.erro);
        setRows([]);
        return;
      }
      setListaTematica(parsed.listaTematica);
      setGrupoPrincipal(parsed.grupoPrincipal);
      setRows(parsed.rows);
    } catch {
      setErro("Não foi possível ler o arquivo selecionado.");
    }
  }

  function updateRow(tempId: string, patch: Partial<PecPreviewRow>) {
    setRows((prev) => prev.map((r) => (r.tempId === tempId ? { ...r, ...patch } : r)));
  }

  const selecionados = rows.filter((r) => r.selecionado);
  const qtdNovos = selecionados.filter((r) => !r.existingId).length;
  const qtdMesclar = selecionados.filter((r) => r.existingId).length;
  const todosMarcados = rows.length > 0 && selecionados.length === rows.length;

  function confirmar() {
    if (!selecionados.length) return;
    const res = importarPacientesPec(selecionados, {
      criarConsultaSinais,
      salvarNotasExtras,
    });
    onImported(
      `Importação do PEC concluída (${listaTematica ?? "CSV"}): ${res.novos} novo(s) e ${res.atualizados} atualizado(s)/mesclado(s).`,
    );
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 sm:p-4">
      <div className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border bg-card shadow-xl">
        <div className="flex items-center justify-between gap-3 border-b p-4">
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="h-5 w-5 text-primary" />
            <h2 className="text-base font-bold sm:text-lg">Importar pacientes do PEC (CSV)</h2>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-1.5 hover:bg-muted" aria-label="Fechar">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-4">
          <div className="rounded-xl border border-dashed border-primary/40 bg-info-soft/30 p-4 text-sm">
            <p className="font-semibold">
              Selecione o arquivo <code>.csv</code> exportado do Acompanhamento de Condições de Saúde do e-SUS PEC
              (Gestação e puerpério, Desenvolvimento infantil, Pessoa idosa, Hipertensão ou Diabetes).
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              O processamento é 100% local no aparelho. Pacientes já cadastrados (mesmo CPF ou CNS) são mesclados sem
              duplicar, preservando e somando os grupos.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" onClick={() => inputRef.current?.click()} className="btn-primary">
                <Upload className="h-4 w-4" /> {rows.length ? "Escolher outro CSV" : "Selecionar arquivo CSV do PEC"}
              </button>
              <input
                ref={inputRef}
                type="file"
                accept=".csv,text/csv"
                className="hidden"
                onChange={onPickFile}
              />
            </div>
          </div>

          {erro && (
            <div className="rounded-xl border border-destructive/40 bg-danger-soft p-3 text-sm font-semibold text-destructive">
              {erro}
            </div>
          )}

          {rows.length > 0 && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-muted/60 p-3 text-xs">
                <div>
                  <span className="font-bold">Lista detectada:</span> {listaTematica}{" "}
                  {grupoPrincipal && (
                    <span className="chip ml-1 bg-primary text-primary-foreground">{groupLabel(grupoPrincipal)}</span>
                  )}
                </div>
                <div className="font-semibold text-muted-foreground">
                  {rows.length} encontrado(s) · {qtdNovos} novo(s) · {qtdMesclar} para mesclar
                </div>
              </div>

              <div className="grid gap-2 rounded-xl border p-3 text-xs sm:grid-cols-2">
                <label className="flex cursor-pointer items-start gap-2">
                  <input
                    type="checkbox"
                    className="mt-0.5 h-4 w-4"
                    checked={criarConsultaSinais}
                    onChange={(e) => setCriarConsultaSinais(e.target.checked)}
                  />
                  <span>
                    <strong>Alimentar gráficos:</strong> criar 1 registro de consulta com a última PA, peso e altura do
                    PEC
                  </span>
                </label>
                <label className="flex cursor-pointer items-start gap-2">
                  <input
                    type="checkbox"
                    className="mt-0.5 h-4 w-4"
                    checked={salvarNotasExtras}
                    onChange={(e) => setSalvarNotasExtras(e.target.checked)}
                  />
                  <span>
                    <strong>Extras clínicos:</strong> incluir IVCF-20, HbA1c, avaliação dos pés e risco gestacional nas
                    condições
                  </span>
                </label>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-sm font-bold">
                  Revisão antes de confirmar ({selecionados.length}/{rows.length})
                </span>
                <button
                  type="button"
                  className="text-xs font-semibold text-primary"
                  onClick={() => setRows((prev) => prev.map((r) => ({ ...r, selecionado: !todosMarcados })))}
                >
                  {todosMarcados ? "Desmarcar todos" : "Marcar todos"}
                </button>
              </div>

              <div className="space-y-2.5">
                {rows.map((r) => {
                  const vacCount = Object.keys(r.vacinas).length;
                  const examesCount = r.examesGestante
                    ? Object.values(r.examesGestante).filter(Boolean).length
                    : 0;
                  return (
                    <div
                      key={r.tempId}
                      className={`rounded-xl border p-3 transition ${
                        r.selecionado ? "border-primary/40 bg-card" : "bg-muted/30 opacity-60"
                      }`}
                    >
                      <div className="flex items-start gap-2.5">
                        <input
                          type="checkbox"
                          className="mt-1 h-4 w-4 shrink-0"
                          checked={r.selecionado}
                          onChange={(e) => updateRow(r.tempId, { selecionado: e.target.checked })}
                        />
                        <div className="min-w-0 flex-1 space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="font-bold">{r.nome}</div>
                            <span
                              className={`chip text-[11px] font-bold ${
                                r.existingId
                                  ? "bg-info-soft text-info"
                                  : "bg-success-soft text-success"
                              }`}
                            >
                              {r.existingId ? "Mesclar com existente" : "Novo cadastro"}
                            </span>
                          </div>

                          <div className="text-xs text-muted-foreground">
                            Nasc. {fmtDate(r.nascimento)} · CPF {r.cpf || "—"}
                            {r.sus ? ` · SUS ${r.sus}` : ""}
                            {r.contato ? ` · ${r.contato}` : ""}
                          </div>
                          {r.endereco && <div className="text-xs text-muted-foreground">{r.endereco}</div>}

                          <div className="flex flex-wrap gap-1.5 text-[11px]">
                            <span className="chip font-semibold">+ {groupLabel(r.grupoImportado)}</span>
                            {r.existingGrupos?.map((g) => (
                              <span key={g} className="chip">
                                Já é: {groupLabel(g)}
                              </span>
                            ))}
                            {vacCount > 0 && (
                              <span className="chip bg-success-soft font-semibold text-success">
                                {vacCount} vacina(s) do PEC
                              </span>
                            )}
                            {examesCount > 0 && (
                              <span className="chip bg-info-soft font-semibold text-info">
                                {examesCount}/6 exames
                              </span>
                            )}
                            {r.ultimaPa && <span className="chip">PA {formatPaDisplay(r.ultimaPa)}</span>}
                            {r.ultimoPeso && <span className="chip">Peso {r.ultimoPeso} kg</span>}
                          </div>

                          {r.notaExtra && (
                            <div className="text-[11px] font-medium text-muted-foreground">{r.notaExtra}</div>
                          )}

                          {r.selecionado && (
                            <div className="grid gap-2 border-t pt-2 sm:grid-cols-3">
                              <div>
                                <label className="text-[11px] font-semibold text-muted-foreground">
                                  Última consulta
                                </label>
                                <input
                                  type="date"
                                  className="input min-h-9 py-1 text-xs"
                                  value={r.ultimaConsulta ?? ""}
                                  onChange={(e) =>
                                    updateRow(r.tempId, { ultimaConsulta: e.target.value || undefined })
                                  }
                                />
                              </div>

                              {r.grupoImportado === "gestante" && (
                                <>
                                  <div>
                                    <label className="text-[11px] font-semibold text-muted-foreground">DUM</label>
                                    <input
                                      type="date"
                                      className="input min-h-9 py-1 text-xs"
                                      value={r.dum ?? ""}
                                      disabled={!r.usarDumDpp}
                                      onChange={(e) => updateRow(r.tempId, { dum: e.target.value || undefined })}
                                    />
                                  </div>
                                  <div>
                                    <label className="text-[11px] font-semibold text-muted-foreground">DPP</label>
                                    <input
                                      type="date"
                                      className="input min-h-9 py-1 text-xs"
                                      value={r.dpp ?? ""}
                                      disabled={!r.usarDumDpp}
                                      onChange={(e) => updateRow(r.tempId, { dpp: e.target.value || undefined })}
                                    />
                                  </div>
                                  <label className="flex cursor-pointer items-center gap-1.5 text-xs sm:col-span-3">
                                    <input
                                      type="checkbox"
                                      checked={r.usarDumDpp}
                                      onChange={(e) => updateRow(r.tempId, { usarDumDpp: e.target.checked })}
                                    />
                                    <span>Aproveitar DUM/DPP deste CSV (desmarque se a IG do PEC não bater)</span>
                                  </label>
                                </>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 border-t p-4">
          <button type="button" onClick={onClose} className="btn-outline">
            Cancelar
          </button>
          <button
            type="button"
            disabled={!selecionados.length}
            onClick={confirmar}
            className="btn-primary"
          >
            <Check className="h-4 w-4" /> Confirmar importação ({selecionados.length})
          </button>
        </div>
      </div>
    </div>
  );
}
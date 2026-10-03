/** Botão SIM (verde) / NÃO (vermelho). `undefined` = não informado. */
export function SimNao({ value, onChange, disabled }: { value: boolean | undefined; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <div className={`inline-grid grid-cols-2 overflow-hidden rounded-xl border ${disabled ? "opacity-40" : ""}`}>
      <button type="button" disabled={disabled} onClick={() => onChange(true)}
        className={`px-4 py-2 text-sm font-bold ${value === true ? "bg-success text-primary-foreground" : "bg-card text-muted-foreground"}`}>SIM</button>
      <button type="button" disabled={disabled} onClick={() => onChange(false)}
        className={`border-l px-4 py-2 text-sm font-bold ${value === false ? "bg-destructive text-destructive-foreground" : "bg-card text-muted-foreground"}`}>NÃO</button>
    </div>
  );
}

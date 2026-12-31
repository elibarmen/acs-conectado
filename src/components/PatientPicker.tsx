import { useEffect, useMemo, useRef, useState } from "react";
import { MapPin, Search, User, X } from "lucide-react";
import { ageLabel, matchPatientQuery, type Patient } from "@/lib/acs";

type PatientPickerProps = {
  patients: Patient[];
  value: string;
  onChange: (patientId: string) => void;
  placeholder?: string | undefined;
};

export function PatientPicker({
  patients,
  value,
  onChange,
  placeholder = "Digite nome, CPF, CNS ou rua...",
}: PatientPickerProps) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const selected = useMemo(() => patients.find((p) => p.id === value) ?? null, [patients, value]);

  const results = useMemo(() => {
    const q = query.trim();
    const list = q ? patients.filter((p) => matchPatientQuery(p, q)) : patients;
    return {
      total: list.length,
      items: list.slice(0, q ? 25 : 15),
    };
  }, [patients, query]);

  useEffect(() => {
    function handleOutside(e: MouseEvent | TouchEvent) {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("touchstart", handleOutside);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("touchstart", handleOutside);
    };
  }, []);

  if (selected) {
    return (
      <div className="flex items-start justify-between gap-3 rounded-xl border-2 border-primary/40 bg-info-soft/40 p-3">
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex items-center gap-1.5 text-sm font-bold text-foreground">
            <User className="h-4 w-4 shrink-0 text-primary" />
            <span className="truncate">{selected.nome}</span>
            <span className="shrink-0 text-xs font-semibold text-muted-foreground">
              ({ageLabel(selected.nascimento)})
            </span>
          </div>
          {selected.endereco ? (
            <div className="flex items-start gap-1.5 text-xs text-foreground">
              <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
              <span>
                {selected.endereco}
                {selected.microarea ? ` · Microárea ${selected.microarea}` : ""}
              </span>
            </div>
          ) : (
            <div className="text-xs text-muted-foreground">Sem endereço cadastrado</div>
          )}
          <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] text-muted-foreground">
            {selected.cpf && <span>CPF: {selected.cpf}</span>}
            {selected.sus && <span>SUS: {selected.sus}</span>}
            {selected.contato && <span>Tel: {selected.contato}</span>}
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            onChange("");
            setQuery("");
            setTimeout(() => {
              setOpen(true);
              inputRef.current?.focus();
            }, 0);
          }}
          title="Trocar paciente ou deixar como Geral da área"
          className="inline-flex shrink-0 items-center gap-1 rounded-lg border bg-card px-2 py-1 text-xs font-bold text-muted-foreground hover:border-destructive/40 hover:text-destructive"
        >
          <X className="h-3.5 w-3.5" /> Trocar
        </button>
      </div>
    );
  }

  return (
    <div ref={boxRef} className="relative">
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <input
          ref={inputRef}
          type="text"
          className="input bg-card pl-9 pr-8"
          value={query}
          placeholder={placeholder}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape") setOpen(false);
          }}
        />
        {query && (
          <button
            type="button"
            aria-label="Limpar busca"
            onClick={() => {
              setQuery("");
              inputRef.current?.focus();
            }}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-muted-foreground hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <p className="mt-1 text-[11px] text-muted-foreground">
        Opcional — se não selecionar ninguém, o lembrete fica como <strong>Geral da área</strong>.
      </p>

      {open && (
        <div className="absolute left-0 right-0 z-30 mt-1 max-h-64 overflow-y-auto rounded-xl border bg-card shadow-lg">
          {results.items.length === 0 ? (
            <div className="px-3 py-3 text-xs text-muted-foreground">
              Nenhum paciente encontrado para <strong>"{query}"</strong>.
            </div>
          ) : (
            <div className="divide-y">
              {results.items.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    onChange(p.id);
                    setQuery("");
                    setOpen(false);
                  }}
                  className="flex w-full flex-col gap-0.5 px-3 py-2.5 text-left transition hover:bg-info-soft/50"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-sm font-bold text-foreground">{p.nome}</span>
                    <span className="shrink-0 text-[11px] font-semibold text-muted-foreground">
                      {ageLabel(p.nascimento)}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-muted-foreground">
                    {p.cpf && <span>CPF {p.cpf}</span>}
                    {p.sus && <span>SUS {p.sus}</span>}
                  </div>
                  {p.endereco && (
                    <div className="flex items-center gap-1 truncate text-xs text-primary">
                      <MapPin className="h-3 w-3 shrink-0" />
                      <span className="truncate">{p.endereco}</span>
                    </div>
                  )}
                </button>
              ))}
              {results.total > results.items.length && (
                <div className="bg-muted/40 px-3 py-2 text-center text-[11px] font-semibold text-muted-foreground">
                  Mostrando {results.items.length} de {results.total} pacientes — continue digitando para refinar
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
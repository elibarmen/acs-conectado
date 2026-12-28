import { Activity } from "lucide-react";
import { fmtDate, parsePa, type Consulta } from "@/lib/acs";

export function PatientCharts({ consultas }: { consultas: Consulta[] }) {
  const realizadas = [...consultas]
    .filter((c) => c.status === "realizada")
    .sort((a, b) => a.data.localeCompare(b.data));

  const pesos = realizadas
    .map((c) => {
      const val = Number(String(c.peso ?? "").replace(",", "."));
      return Number.isFinite(val) && val > 0 ? { data: c.data, val } : null;
    })
    .filter((x): x is { data: string; val: number } => x !== null)
    .slice(-8);

  const pas = realizadas
    .map((c) => {
      const parsed = parsePa(c.pa);
      return parsed ? { data: c.data, sis: parsed.sis, dia: parsed.dia } : null;
    })
    .filter((x): x is { data: string; sis: number; dia: number } => x !== null)
    .slice(-8);

  if (!pesos.length && !pas.length) {
    return (
      <section className="card space-y-1">
        <h3 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-muted-foreground">
          <Activity className="h-4 w-4 text-primary" /> Gráficos de evolução clínica
        </h3>
        <p className="text-xs text-muted-foreground">
          Registre peso ou pressão arterial nas consultas para visualizar automaticamente os gráficos de evolução aqui.
        </p>
      </section>
    );
  }

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      {pesos.length > 0 && <PesoChart pontos={pesos} />}
      {pas.length > 0 && <PaChart pontos={pas} />}
    </div>
  );
}

function PesoChart({ pontos }: { pontos: { data: string; val: number }[] }) {
  const W = 340;
  const H = 160;
  const padX = 34;
  const padTop = 22;
  const padBottom = 26;
  const vals = pontos.map((p) => p.val);
  const minVal = Math.floor(Math.min(...vals) - 2);
  const maxVal = Math.ceil(Math.max(...vals) + 2);
  const span = Math.max(1, maxVal - minVal);
  const first = pontos[0];
  const last = pontos[pontos.length - 1];
  const delta = pontos.length > 1 ? last.val - first.val : null;

  const getX = (i: number) =>
    pontos.length === 1 ? W / 2 : padX + (i / (pontos.length - 1)) * (W - padX * 2);
  const getY = (v: number) => padTop + (1 - (v - minVal) / span) * (H - padTop - padBottom);

  const poly = pontos.map((p, i) => `${getX(i)},${getY(p.val)}`).join(" ");

  return (
    <section className="card space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-bold">Evolução do Peso (kg)</h3>
        <div className="flex items-center gap-2 text-xs font-semibold">
          <span className="text-primary">Atual: {last.val.toFixed(1).replace(".", ",")} kg</span>
          {delta !== null && (
            <span className="rounded-full bg-muted px-2 py-0.5 text-muted-foreground">
              {delta >= 0 ? "+" : ""}
              {delta.toFixed(1).replace(".", ",")} kg
            </span>
          )}
        </div>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} className="h-40 w-full overflow-visible">
        <line x1={padX} y1={padTop} x2={W - padX} y2={padTop} stroke="currentColor" strokeOpacity="0.1" />
        <line x1={padX} y1={H - padBottom} x2={W - padX} y2={H - padBottom} stroke="currentColor" strokeOpacity="0.15" />
        {pontos.length > 1 && (
          <polyline fill="none" stroke="#0f766e" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" points={poly} />
        )}
        {pontos.map((p, i) => {
          const x = getX(i);
          const y = getY(p.val);
          return (
            <g key={`${p.data}-${i}`}>
              <circle cx={x} cy={y} r="4.5" fill="#0f766e" stroke="#ffffff" strokeWidth="1.5" />
              <text x={x} y={y - 9} textAnchor="middle" fontSize="10" fontWeight="700" fill="currentColor">
                {String(p.val).replace(".", ",")}
              </text>
              <text x={x} y={H - 8} textAnchor="middle" fontSize="9" fill="currentColor" opacity="0.65">
                {fmtDate(p.data).slice(0, 5)}
              </text>
            </g>
          );
        })}
      </svg>

      <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#0f766e]" /> Peso registrado em consulta (kg)
        </span>
      </div>
    </section>
  );
}

function PaChart({ pontos }: { pontos: { data: string; sis: number; dia: number }[] }) {
  const W = 340;
  const H = 170;
  const padX = 36;
  const padTop = 22;
  const padBottom = 26;
  const allVals = pontos.flatMap((p) => [p.sis, p.dia]);
  const minVal = Math.min(50, Math.floor(Math.min(...allVals) - 10));
  const maxVal = Math.max(150, Math.ceil(Math.max(...allVals) + 10));
  const span = Math.max(1, maxVal - minVal);
  const last = pontos[pontos.length - 1];

  const getX = (i: number) =>
    pontos.length === 1 ? W / 2 : padX + (i / (pontos.length - 1)) * (W - padX * 2);
  const getY = (v: number) => padTop + (1 - (v - minVal) / span) * (H - padTop - padBottom);

  const polySis = pontos.map((p, i) => `${getX(i)},${getY(p.sis)}`).join(" ");
  const polyDia = pontos.map((p, i) => `${getX(i)},${getY(p.dia)}`).join(" ");
  const ref140Y = getY(140);

  return (
    <section className="card space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-bold">Pressão Arterial (mmHg)</h3>
        <span className={`text-xs font-bold ${last.sis >= 140 || last.dia >= 90 ? "text-destructive" : "text-primary"}`}>
          Última: {last.sis}/{last.dia} mmHg
        </span>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} className="h-44 w-full overflow-visible">
        <line x1={padX} y1={ref140Y} x2={W - padX} y2={ref140Y} stroke="#dc2626" strokeDasharray="4 4" strokeOpacity="0.45" />
        <text x={padX - 4} y={ref140Y + 3} textAnchor="end" fontSize="8.5" fill="#dc2626" opacity="0.8">
          140
        </text>
        <line x1={padX} y1={H - padBottom} x2={W - padX} y2={H - padBottom} stroke="currentColor" strokeOpacity="0.15" />

        {pontos.length > 1 && (
          <>
            <polyline fill="none" stroke="#dc2626" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" points={polySis} />
            <polyline fill="none" stroke="#0284c7" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" points={polyDia} />
          </>
        )}

        {pontos.map((p, i) => {
          const x = getX(i);
          const yS = getY(p.sis);
          const yD = getY(p.dia);
          return (
            <g key={`${p.data}-${i}`}>
              <circle cx={x} cy={yS} r="4.2" fill="#dc2626" stroke="#ffffff" strokeWidth="1.5" />
              <text x={x} y={yS - 8} textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#dc2626">
                {p.sis}
              </text>
              <circle cx={x} cy={yD} r="4.2" fill="#0284c7" stroke="#ffffff" strokeWidth="1.5" />
              <text x={x} y={yD + 13} textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#0284c7">
                {p.dia}
              </text>
              <text x={x} y={H - 7} textAnchor="middle" fontSize="9" fill="currentColor" opacity="0.65">
                {fmtDate(p.data).slice(0, 5)}
              </text>
            </g>
          );
        })}
      </svg>

      <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#dc2626]" /> Sistólica (máx.)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-[#0284c7]" /> Diastólica (mín.)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-0.5 w-3 border-t border-dashed border-[#dc2626]" /> Alerta 140 mmHg
        </span>
      </div>
    </section>
  );
}
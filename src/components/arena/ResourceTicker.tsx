import type { Telemetry } from "@/debate/types";

function Gauge({
  value,
  label,
  detail,
  color,
}: {
  value: number;
  label: string;
  detail: string;
  color: string;
}) {
  const r = 26;
  const c = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(100, value));
  return (
    <div className="flex items-center gap-2">
      <svg viewBox="0 0 64 64" className="h-[clamp(2rem,4.2vh,2.9rem)] w-[clamp(2rem,4.2vh,2.9rem)]">
        <circle cx="32" cy="32" r={r} fill="none" stroke="var(--surface-2)" strokeWidth="7" />
        <circle
          cx="32"
          cy="32"
          r={r}
          fill="none"
          stroke={color}
          strokeWidth="7"
          strokeLinecap="round"
          strokeDasharray={`${(pct / 100) * c} ${c}`}
          transform="rotate(-90 32 32)"
          style={{ transition: "stroke-dasharray 500ms ease-out" }}
        />
        <text
          x="32"
          y="37"
          textAnchor="middle"
          className="fill-foreground font-mono"
          style={{ fontSize: "17px" }}
        >
          {Math.round(pct)}
        </text>
      </svg>
      <div className="leading-tight">
        <p className="text-[0.6rem] tracking-[0.2em] text-muted-foreground uppercase">{label}</p>
        <p className="font-mono text-[0.68rem]">{detail}</p>
      </div>
    </div>
  );
}

export function ResourceTicker({ telemetry }: { telemetry: Telemetry }) {
  const memPct = (telemetry.memoryUsedGb / telemetry.memoryTotalGb) * 100;
  return (
    <div className="flex items-center justify-center gap-[clamp(1rem,4vw,3rem)] border-t border-border bg-surface/60 px-4 py-[clamp(0.25rem,0.8vh,0.6rem)]">
      <Gauge
        value={telemetry.gpuUtilization}
        label="GPU"
        detail={`${telemetry.gpuUtilization}% util`}
        color="var(--judge)"
      />
      <Gauge
        value={memPct}
        label="Memory"
        detail={`${telemetry.memoryUsedGb} / ${telemetry.memoryTotalGb} GB`}
        color="var(--agent-b)"
      />
    </div>
  );
}

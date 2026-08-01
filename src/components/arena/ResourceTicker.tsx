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
    <div className="flex items-center gap-[clamp(0.5rem,1.2vw,1rem)]">
      <svg
        viewBox="0 0 64 64"
        className="h-[clamp(3rem,7vh,4.75rem)] w-[clamp(3rem,7vh,4.75rem)] shrink-0"
      >
        <circle cx="32" cy="32" r={r} fill="none" stroke="var(--surface-2)" strokeWidth="8" />
        <circle
          cx="32"
          cy="32"
          r={r}
          fill="none"
          stroke={color}
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={`${(pct / 100) * c} ${c}`}
          transform="rotate(-90 32 32)"
          style={{ transition: "stroke-dasharray 500ms ease-out" }}
        />
        <text
          x="32"
          y="37"
          textAnchor="middle"
          className="fill-foreground font-mono font-semibold"
          style={{ fontSize: "19px" }}
        >
          {Math.round(pct)}
        </text>
      </svg>
      <div className="leading-tight">
        <p className="text-[clamp(0.6rem,1.3vh,0.85rem)] tracking-[0.22em] text-muted-foreground uppercase">
          {label}
        </p>
        <p className="font-mono text-[clamp(0.7rem,1.6vh,1.05rem)] font-medium">{detail}</p>
      </div>
    </div>
  );
}

export function ResourceTicker({ telemetry }: { telemetry: Telemetry }) {
  const memPct = (telemetry.memoryUsedGb / telemetry.memoryTotalGb) * 100;
  return (
    <div className="flex flex-wrap items-center justify-center gap-x-[clamp(1.25rem,5vw,4rem)] gap-y-2 border-t border-border bg-surface/60 px-4 py-[clamp(0.4rem,1.2vh,0.9rem)]">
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

import type { Telemetry } from "@/debate/types";

export function ResourceTicker({ telemetry }: { telemetry: Telemetry }) {
  return (
    <div className="flex items-center gap-3 border-t border-border bg-surface/60 px-4 py-2 text-[0.7rem] text-muted-foreground">
      <span className="tracking-[0.2em] uppercase">GPU</span>
      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-2">
        <div
          className="h-full rounded-full bg-judge transition-all duration-500 ease-out"
          style={{ width: `${telemetry.gpuUtilization}%` }}
        />
      </div>
      <span className="w-10 text-right font-mono">{telemetry.gpuUtilization}%</span>
      <span className="rounded-full border border-border px-2 py-0.5 font-mono">
        {telemetry.memoryUsedGb} / {telemetry.memoryTotalGb} GB
      </span>
    </div>
  );
}
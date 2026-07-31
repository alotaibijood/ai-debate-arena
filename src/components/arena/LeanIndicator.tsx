import { cn } from "@/lib/utils";
import type { DebateState } from "@/debate/types";

export function LeanIndicator({ state }: { state: DebateState }) {
  const pct = ((state.lean + 1) / 2) * 100;
  return (
    <div className="w-full">
      <div className="mb-1.5 flex items-center justify-between text-[0.65rem] tracking-[0.25em] uppercase">
        <span className="text-agent-a">{state.agents.alpha.name}</span>
        <span className="text-muted-foreground">Lean</span>
        <span className="text-agent-b">{state.agents.beta.name}</span>
      </div>
      <div className="relative h-4 overflow-hidden rounded-full border border-border bg-surface">
        <div className="absolute inset-y-0 left-0 w-1/2 bg-agent-a-soft" />
        <div className="absolute inset-y-0 right-0 w-1/2 bg-agent-b-soft" />
        <div className="absolute inset-y-0 left-1/2 w-px bg-border" />
        <div
          className={cn(
            "absolute top-1/2 h-7 w-7 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-background transition-[left] duration-700 ease-out",
            state.lean < -0.02
              ? "bg-agent-a shadow-glow-a"
              : state.lean > 0.02
                ? "bg-agent-b shadow-glow-b"
                : "bg-judge",
          )}
          style={{ left: `${pct}%` }}
        />
      </div>
      <div className="mt-2 h-5 text-center">
        {state.currentRationale ? (
          <span className="rise-in text-sm font-semibold tracking-wide text-judge uppercase">
            “{state.currentRationale}”
          </span>
        ) : null}
      </div>
    </div>
  );
}
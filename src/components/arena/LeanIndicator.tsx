import { cn } from "@/lib/utils";
import type { DebateState } from "@/debate/types";

export function LeanIndicator({ state }: { state: DebateState }) {
  const pct = ((state.lean + 1) / 2) * 100;
  const toward = state.lean < -0.02 ? "alpha" : state.lean > 0.02 ? "beta" : "even";
  const intensity = Math.min(1, Math.abs(state.lean) * 1.6);

  return (
    <div className="w-full">
      <div className="mb-[0.3rem] flex items-center justify-between text-[clamp(0.5rem,1vh,0.68rem)] font-semibold tracking-[0.28em] uppercase">
        <span className="text-agent-a">{state.agents.alpha.name}</span>
        <span className="text-muted-foreground">Who's winning</span>
        <span className="text-agent-b">{state.agents.beta.name}</span>
      </div>

      {/* rope / arc track */}
      <div className="relative h-[clamp(1.4rem,3.2vh,2.4rem)]">
        <div
          className="absolute inset-x-0 top-1/2 h-[clamp(0.5rem,1.3vh,0.9rem)] -translate-y-1/2 overflow-hidden rounded-full border border-border"
          style={{
            background:
              "linear-gradient(90deg, var(--agent-a) 0%, var(--agent-a-soft) 34%, var(--surface-2) 50%, var(--agent-b-soft) 66%, var(--agent-b) 100%)",
          }}
        >
          {/* glow trail from centre to the knot */}
          <div
            className="absolute inset-y-0 transition-all duration-700 ease-out"
            style={{
              left: `${Math.min(50, pct)}%`,
              width: `${Math.abs(pct - 50)}%`,
              background:
                toward === "alpha"
                  ? "linear-gradient(90deg, var(--agent-a), transparent)"
                  : "linear-gradient(270deg, var(--agent-b), transparent)",
              opacity: 0.5 + intensity * 0.5,
            }}
          />
        </div>

        {/* centre post */}
        <div className="absolute top-1/2 left-1/2 h-[clamp(1rem,2.4vh,1.7rem)] w-[2px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-border" />

        {/* knot — the wrapper owns the position, the inner node only scales */}
        <div
          className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 transition-[left] duration-700 ease-out"
          style={{ left: `${pct}%` }}
        >
          <div
            className={cn(
              "grid h-[clamp(1.4rem,3.2vh,2.4rem)] w-[clamp(1.4rem,3.2vh,2.4rem)] place-items-center rounded-full border-2 border-background",
              state.judging && "lean-throb",
            )}
            style={{
              background:
                toward === "alpha"
                  ? "var(--agent-a)"
                  : toward === "beta"
                    ? "var(--agent-b)"
                    : "var(--judge)",
              boxShadow: `0 0 ${12 + intensity * 26}px ${2 + intensity * 6}px ${
                toward === "alpha"
                  ? "var(--agent-a-soft)"
                  : toward === "beta"
                    ? "var(--agent-b-soft)"
                    : "var(--judge-soft)"
              }`,
            }}
          >
            <span className="h-[35%] w-[35%] rounded-full bg-background/80" />
          </div>
        </div>
      </div>

      <div className="mt-[0.25rem] h-[clamp(1.6rem,4vh,2.8rem)] text-center">
        {state.currentRationale ? (
          <span className="rise-in text-[clamp(1.1rem,3.4vh,2.2rem)] leading-none font-bold tracking-wide text-judge uppercase">
            “{state.currentRationale}”
          </span>
        ) : null}
      </div>
    </div>
  );
}

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import type { AgentId, DebateState } from "@/debate/types";
import { StatusDot } from "./HeaderRow";
import { agentTheme } from "./tokens";

/**
 * One interpolated source of truth for "where is the lean right now".
 * Both the marker and the trail read this same number on every frame — no
 * independent CSS transitions, so they can never drift apart mid-animation.
 */
function useAnimatedLean(target: number) {
  const [value, setValue] = useState(target);
  const valueRef = useRef(target);
  const targetRef = useRef(target);
  targetRef.current = target;

  useEffect(() => {
    let raf = 0;
    const tick = () => {
      const diff = targetRef.current - valueRef.current;
      if (Math.abs(diff) > 0.0005) {
        valueRef.current += diff * 0.08;
        setValue(valueRef.current);
      } else if (valueRef.current !== targetRef.current) {
        valueRef.current = targetRef.current;
        setValue(valueRef.current);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  return value;
}

function AgentIdentity({ state, id }: { state: DebateState; id: AgentId }) {
  const cfg = state.agents[id];
  const live = state.agentLive[id];
  const t = agentTheme[id];
  const align = id === "alpha" ? "items-start text-left" : "items-end text-right";
  return (
    <div className={cn("flex min-w-0 flex-col gap-[0.15rem]", align)}>
      <div className="flex items-center gap-2">
        {id === "alpha" ? <StatusDot status={live.connection} /> : null}
        <span
          className={cn(
            "truncate text-[clamp(max(0.9rem,2.6vh),2.8vh,1.6rem)] leading-none font-bold tracking-[0.14em] uppercase",
            t.text,
          )}
        >
          {cfg.name}
        </span>
        {id === "beta" ? <StatusDot status={live.connection} /> : null}
      </div>
      <div className="flex items-center gap-2">
        <span
          className={cn(
            "rounded-full px-2 py-[0.1rem] text-[clamp(var(--fs-floor),2.2vh,1.05rem)] font-bold tracking-[0.2em] uppercase",
            t.softBg,
            t.text,
          )}
        >
          {cfg.stance === "for" ? "For" : "Against"}
        </span>
        <span className="truncate font-mono text-[clamp(var(--fs-floor),2.2vh,1.05rem)] text-muted-foreground">
          {live.resolvedModel ?? cfg.model}
        </span>
      </div>
    </div>
  );
}

export function LeanIndicator({ state }: { state: DebateState }) {
  const lean = useAnimatedLean(state.lean);
  const pct = ((lean + 1) / 2) * 100;
  const toward = lean < -0.02 ? "alpha" : lean > 0.02 ? "beta" : "even";
  const intensity = Math.min(1, Math.abs(lean) * 1.6);

  return (
    <div className="w-full">
      <div className="mb-[0.3rem] grid grid-cols-[1fr_auto_1fr] items-end gap-3">
        <AgentIdentity state={state} id="alpha" />
        <span className="text-[clamp(var(--fs-floor),2.2vh,1.05rem)] font-semibold tracking-[0.28em] text-muted-foreground uppercase">
          Who's winning
        </span>
        <AgentIdentity state={state} id="beta" />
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
          {/* single element, centre-anchored scaleX driven by the same `lean` */}
          <div
            className="absolute inset-y-0 left-1/2 w-1/2 origin-left"
            style={{
              transform: `scaleX(${Math.abs(lean)}) scaleX(${lean < 0 ? -1 : 1})`,
              background:
                toward === "alpha"
                  ? "linear-gradient(270deg, var(--agent-a), transparent)"
                  : "linear-gradient(90deg, var(--agent-b), transparent)",
              opacity: 0.5 + intensity * 0.5,
            }}
          />
        </div>

        <div className="absolute top-1/2 left-1/2 h-[clamp(1rem,2.4vh,1.7rem)] w-[2px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-border" />

        <div
          className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2"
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
          <span className="rise-in text-[clamp(1.2rem,3.6vh,2.4rem)] leading-none font-bold tracking-wide text-judge uppercase">
            “{state.currentRationale}”
          </span>
        ) : null}
      </div>
    </div>
  );
}

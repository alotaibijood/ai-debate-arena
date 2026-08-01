import { Loader2, Radio, FlaskConical } from "lucide-react";
import { cn } from "@/lib/utils";
import type { AgentConfig, ConnectionState, DebateState } from "@/debate/types";
import { JudgeAvatar } from "./AgentAvatar";
import { agentTheme } from "./tokens";

function StatusDot({ status }: { status: ConnectionState }) {
  if (status === "checking") return <Loader2 className="h-3 w-3 animate-spin text-judge" />;
  return (
    <span
      className={cn("h-2 w-2 rounded-full", status === "online" ? "bg-agent-b" : "bg-destructive")}
    />
  );
}

function AgentPill({ cfg, side }: { cfg: AgentConfig; side: "alpha" | "beta" }) {
  const t = agentTheme[side];
  return (
    <div className="flex items-center gap-2 rounded-full border border-border bg-surface px-2.5 py-1">
      <StatusDot status={cfg.connection} />
      <span
        className={cn(
          "text-[clamp(0.55rem,1.1vh,0.72rem)] font-semibold tracking-wide uppercase",
          t.text,
        )}
      >
        {cfg.name}
      </span>
      <span className="font-mono text-[clamp(0.5rem,1vh,0.68rem)] text-muted-foreground">
        {cfg.resolvedModel ?? "unresolved"}
      </span>
    </div>
  );
}

export function HeaderRow({ state }: { state: DebateState }) {
  const scored = state.scores.length;
  return (
    <div className="grid grid-cols-1 items-center gap-x-3 gap-y-2 sm:grid-cols-[1fr_auto_1fr]">
      <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
        <span className="rounded-md bg-surface px-2.5 py-1 text-[clamp(0.6rem,1.3vh,0.85rem)] font-semibold tracking-wide uppercase">
          Round {Math.max(1, state.round)} of {state.global.rounds}
        </span>
        <span
          className={cn(
            "flex items-center gap-1.5 rounded-md px-2 py-1 text-[clamp(0.5rem,1.1vh,0.7rem)] font-semibold tracking-wider uppercase",
            state.simulation ? "bg-judge-soft text-judge" : "bg-agent-b-soft text-agent-b",
          )}
        >
          {state.simulation ? (
            <FlaskConical className="h-3.5 w-3.5" />
          ) : (
            <Radio className="h-3.5 w-3.5" />
          )}
          {state.simulation ? "Simulation" : "Live"}
        </span>
      </div>

      <div className="order-last flex flex-col items-center justify-self-center sm:order-none">
        <div className="h-[clamp(3.5rem,11vh,7rem)] w-[clamp(3.2rem,9.5vh,6rem)]">
          <JudgeAvatar emotion={state.judgeEmotion} active={state.judging} />
        </div>
        <div className="flex items-center gap-2">
          <StatusDot status={state.judge.connection} />
          <span className="font-mono text-[clamp(0.5rem,1vh,0.68rem)] text-muted-foreground">
            judge · {state.judge.resolvedModel ?? "unresolved"}
          </span>
        </div>
        {scored > 0 ? (
          <span className="text-[clamp(0.5rem,1vh,0.66rem)] tracking-widest text-judge uppercase">
            {state.judging ? "Scoring…" : `Live · ${scored} turns scored`}
          </span>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-end">
        <AgentPill cfg={state.agents.alpha} side="alpha" />
        <AgentPill cfg={state.agents.beta} side="beta" />
      </div>
    </div>
  );
}

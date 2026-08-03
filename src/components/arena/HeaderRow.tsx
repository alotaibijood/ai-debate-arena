import { Loader2, Radio, FlaskConical } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ConnectionState, DebateState } from "@/debate/types";
import { JudgeAvatar } from "./AgentAvatar";

export function StatusDot({ status }: { status: ConnectionState }) {
  if (status === "checking") return <Loader2 className="h-3 w-3 animate-spin text-judge" />;
  if (status === "unknown")
    return <span className="h-2.5 w-2.5 rounded-full border border-muted-foreground/60" />;
  return (
    <span
      className={cn(
        "h-2.5 w-2.5 rounded-full",
        status === "online" ? "bg-agent-b" : "bg-destructive",
      )}
    />
  );
}

export function HeaderRow({ state }: { state: DebateState }) {
  const scored = state.scores.length;
  const judgeOff = !state.judge.enabled;
  return (
    <div className="grid grid-cols-3 items-center gap-x-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="rounded-md bg-surface px-2.5 py-1 text-[clamp(max(0.72rem,2.2vh),2.4vh,1.05rem)] font-semibold tracking-wide uppercase">
          Round {Math.max(1, state.round)} of {state.global.rounds}
        </span>
        <span
          className={cn(
            "flex items-center gap-1.5 rounded-md px-2 py-1 text-[clamp(max(0.7rem,2.2vh),2.2vh,0.95rem)] font-semibold tracking-wider uppercase",
            state.simulation ? "bg-judge-soft text-judge" : "bg-agent-b-soft text-agent-b",
          )}
        >
          {state.simulation ? (
            <FlaskConical className="h-4 w-4" />
          ) : (
            <Radio className="h-4 w-4" />
          )}
          {state.simulation ? "Simulation" : "Live"}
        </span>
      </div>

      <div className="flex flex-col items-center justify-self-center">
        <div
          className={cn(
            "h-[clamp(3.5rem,11vh,7rem)] w-[clamp(3.2rem,9.5vh,6rem)]",
            judgeOff && "opacity-40 grayscale",
          )}
        >
          <JudgeAvatar emotion={state.judgeEmotion} active={state.judging} />
        </div>
        <div className="flex items-center gap-2">
          <StatusDot status={judgeOff ? "unknown" : state.judgeLive.connection} />
          <span className="font-mono text-[clamp(max(0.7rem,2.2vh),2.2vh,0.95rem)] text-muted-foreground">
            judge · {judgeOff ? "disabled" : (state.judgeLive.resolvedModel ?? "unresolved")}
          </span>
        </div>
        {scored > 0 && !judgeOff ? (
          <span className="text-[clamp(max(0.7rem,2.2vh),2.2vh,0.9rem)] tracking-widest text-judge uppercase">
            {state.judging ? "Scoring…" : `Live · ${scored} turns scored`}
          </span>
        ) : null}
      </div>

      <div />
    </div>
  );
}

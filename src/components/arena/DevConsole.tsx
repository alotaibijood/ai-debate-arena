import { useEffect, useRef } from "react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import type { DebateState, LogSource } from "@/debate/types";

const levelClass: Record<string, string> = {
  info: "text-muted-foreground",
  warn: "text-judge",
  error: "text-destructive",
  req: "text-agent-a",
  res: "text-agent-b",
};

const sourceClass: Record<LogSource, string> = {
  alpha: "text-agent-a",
  beta: "text-agent-b",
  judge: "text-judge",
  system: "text-muted-foreground",
};

export function DevConsole({
  open,
  onOpenChange,
  state,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  state: DebateState;
}) {
  const endRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [state.logs.length, open]);

  const g = state.generation;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full bg-background sm:max-w-lg">
        <SheetHeader>
          <SheetTitle className="font-mono tracking-widest uppercase">Dev console</SheetTitle>
        </SheetHeader>
        <div className="grid grid-cols-2 gap-2 px-4 font-mono text-[0.72rem] text-muted-foreground sm:grid-cols-3">
          <div>round tokens: {g.roundTokenTotal}</div>
          <div>last turn: {g.lastTurnMs}ms</div>
          <div>tok/s: {g.tokensPerSec}</div>
          <div>ttft: {g.ttftMs}ms</div>
          <div>
            ctx: {g.contextUsed}/{state.global.contextWindow}
          </div>
          <div>judge: {state.judge.enabled ? "on" : "off"}</div>
        </div>
        <div className="mx-4 mb-4 h-[70vh] overflow-y-auto rounded-lg border border-border bg-surface/40 p-3 font-mono text-[0.72rem] leading-relaxed">
          {state.logs.map((l, i) => (
            <div key={i} className="flex gap-2">
              <span className="shrink-0 text-muted-foreground/60">{l.ts}</span>
              <span className={cn("shrink-0 uppercase", levelClass[l.level])}>{l.level}</span>
              <span className={cn("shrink-0 font-semibold uppercase", sourceClass[l.source])}>
                {l.source}
              </span>
              <span className="break-all">
                {l.endpoint ? (
                  <span className="text-muted-foreground/70">{l.endpoint} · </span>
                ) : null}
                {l.text}
              </span>
            </div>
          ))}
          <div ref={endRef} />
        </div>
      </SheetContent>
    </Sheet>
  );
}

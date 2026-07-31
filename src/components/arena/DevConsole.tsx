import { useEffect, useRef } from "react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import type { DebateState } from "@/debate/types";

const levelClass: Record<string, string> = {
  info: "text-muted-foreground",
  warn: "text-judge",
  error: "text-destructive",
  req: "text-agent-a",
  res: "text-agent-b",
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

  const t = state.telemetry;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full bg-background sm:max-w-lg">
        <SheetHeader>
          <SheetTitle className="font-mono tracking-widest uppercase">Dev console</SheetTitle>
        </SheetHeader>
        <div className="grid grid-cols-2 gap-2 px-4 font-mono text-[0.7rem] text-muted-foreground sm:grid-cols-3">
          <div>round tokens: {t.roundTokenTotal}</div>
          <div>last turn: {t.lastTurnMs}ms</div>
          <div>tok/s: {t.tokensPerSec}</div>
          <div>ttft: {t.ttftMs}ms</div>
          <div>
            ctx: {t.contextUsed}/{state.global.contextWindow}
          </div>
          <div>gpu: {t.gpuUtilization}%</div>
        </div>
        <div className="mx-4 mb-4 h-[70vh] overflow-y-auto rounded-lg border border-border bg-surface/40 p-3 font-mono text-[0.72rem] leading-relaxed">
          {state.logs.map((l, i) => (
            <div key={i} className="flex gap-2">
              <span className="shrink-0 text-muted-foreground/60">{l.ts}</span>
              <span className={cn("shrink-0 uppercase", levelClass[l.level])}>{l.level}</span>
              <span className="break-all">{l.text}</span>
            </div>
          ))}
          <div ref={endRef} />
        </div>
      </SheetContent>
    </Sheet>
  );
}
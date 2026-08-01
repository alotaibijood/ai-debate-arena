import { useState } from "react";
import { ChevronDown, Brain } from "lucide-react";
import { cn } from "@/lib/utils";
import type { AgentId, Turn } from "@/debate/types";
import { agentTheme } from "./tokens";

export function SpeechBubble({
  turn,
  revealedWords,
  side,
}: {
  turn: Turn;
  revealedWords: number;
  side: AgentId;
}) {
  const [open, setOpen] = useState(false);
  const t = agentTheme[side];
  const words = turn.text.split(" ");

  return (
    <div
      className={cn(
        "rise-in relative flex max-h-full w-full max-w-xl flex-col overflow-hidden rounded-2xl border-2 bg-surface/85 p-[clamp(0.6rem,1.6vh,1.25rem)] shadow-sm backdrop-blur",
        t.border,
      )}
    >
      <p className="min-h-0 overflow-hidden text-[clamp(0.8rem,2.1vh,1.5rem)] leading-snug font-medium">
        {words.map((w, i) => (
          <span
            key={i}
            className={cn(
              "transition-opacity duration-200",
              i < revealedWords ? "opacity-100" : "opacity-0",
            )}
          >
            {w}{" "}
          </span>
        ))}
      </p>

      {turn.reasoning ? (
        <div className="mt-2 shrink-0 border-t border-border pt-1.5">
          <button
            onClick={() => setOpen((v) => !v)}
            className={cn(
              "flex items-center gap-1.5 text-xs tracking-wide uppercase transition-colors",
              "text-muted-foreground hover:text-foreground",
            )}
          >
            <Brain className="h-3.5 w-3.5" />
            Reasoning
            <ChevronDown className={cn("h-3.5 w-3.5 transition-transform", open && "rotate-180")} />
          </button>
          {open ? (
            <p className="mt-2 font-mono text-xs leading-relaxed text-muted-foreground">
              {turn.reasoning}
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
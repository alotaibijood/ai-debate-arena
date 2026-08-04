import { useState } from "react";
import { Loader2, Play, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ALL_TOPICS, TOPIC_CATEGORIES } from "@/debate/mockData";

export function IntakeBar({
  topic,
  generating,
  category,
  onGenerate,
  onPickTopic,
  onStart,
  showTicker,
}: {
  topic: string;
  generating: boolean;
  category: string;
  onGenerate: (id: string) => void;
  onPickTopic: (topic: string) => void;
  onStart: () => void;
  showTicker: boolean;
}) {
  const [hovered, setHovered] = useState(false);

  return (
    <div className="rise-in mx-auto w-full max-w-5xl rounded-2xl border border-border bg-surface p-[clamp(0.5rem,1.4vh,1.15rem)]">
      <div className="flex flex-wrap items-center justify-center gap-2">
        {TOPIC_CATEGORIES.map((c) => (
          <button
            key={c.id}
            onClick={() => onGenerate(c.id)}
            disabled={generating}
            className={cn(
              "flex items-center gap-1.5 rounded-full border px-[clamp(0.7rem,1.6vw,1.4rem)] py-[clamp(0.3rem,0.9vh,0.7rem)] font-semibold tracking-wide uppercase transition-colors",
              c.id === category && !generating
                ? "border-agent-a bg-agent-a-soft text-agent-a"
                : "border-border bg-background text-muted-foreground hover:text-foreground",
            )}
          >
            {generating && c.id === category ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
            {c.label}
          </button>
        ))}

        <Button
          size="lg"
          onClick={onStart}
          disabled={!topic || generating}
          className="h-[clamp(2.4rem,5.2vh,3.25rem)] gap-2"
        >
          <Play className="h-4 w-4" />
          Start debate
        </Button>
      </div>

      <p className="mt-[clamp(0.25rem,0.8vh,0.6rem)] text-center text-muted-foreground">
        {generating
          ? "Generating a resolution…"
          : topic
            ? "Topic ready — press Start."
            : "Tap a category for a fresh topic, or pick one from the ticker below."}
      </p>

      {showTicker ? (
        <div
          className="mt-[clamp(0.25rem,0.8vh,0.6rem)] overflow-hidden border-t border-border pt-[clamp(0.25rem,0.8vh,0.6rem)]"
          onMouseEnter={() => setHovered(true)}
          onMouseLeave={() => setHovered(false)}
        >
          <div
            className={cn("ticker-track flex w-max gap-8 whitespace-nowrap", hovered && "ticker-paused")}
          >
            {[...ALL_TOPICS, ...ALL_TOPICS].map((t, i) => (
              <button
                key={i}
                onClick={() => onPickTopic(t)}
                className={cn(
                  "rounded-full px-3 py-1 tracking-wide transition-colors hover:bg-agent-a-soft hover:text-agent-a",
                  t === topic ? "text-agent-a" : "text-muted-foreground",
                )}
              >
                {t}
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}

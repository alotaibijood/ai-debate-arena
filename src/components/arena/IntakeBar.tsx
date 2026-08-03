import { useState } from "react";
import { Shuffle, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { ALL_TOPICS, TOPIC_CATEGORIES } from "@/debate/mockData";

export function IntakeBar({
  onStart,
  category,
  onCategoryChange,
  showTicker,
}: {
  onStart: (topic: string) => void;
  category: string;
  onCategoryChange: (id: string) => void;
  showTicker: boolean;
}) {
  const [value, setValue] = useState("");
  const active = TOPIC_CATEGORIES.find((c) => c.id === category) ?? TOPIC_CATEGORIES[0]!;

  const pickRandom = () => {
    const t = ALL_TOPICS[Math.floor(Math.random() * ALL_TOPICS.length)]!;
    setValue(t);
    onStart(t);
  };

  return (
    <div className="rise-in mx-auto w-full max-w-5xl rounded-2xl border border-border bg-surface p-[clamp(0.5rem,1.4vh,1.15rem)]">
      <form
        className="flex flex-col gap-2 sm:flex-row"
        onSubmit={(e) => {
          e.preventDefault();
          if (value.trim()) onStart(value.trim());
        }}
      >
        <Input
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Enter a debate resolution…"
          className="h-[clamp(2.4rem,5.2vh,3.25rem)] flex-1 bg-background text-[clamp(max(0.85rem,2.4vh),2.4vh,1.25rem)]"
        />
        <Button
          type="submit"
          size="lg"
          className="h-[clamp(2.4rem,5.2vh,3.25rem)] gap-2 text-[clamp(max(0.8rem,2.2vh),2.2vh,1.1rem)]"
          disabled={!value.trim()}
        >
          <Play className="h-4 w-4" />
          Start debate
        </Button>
      </form>

      {/* category tabs */}
      <div className="mt-2 flex flex-wrap justify-center gap-1.5">
        {TOPIC_CATEGORIES.map((c) => (
          <button
            key={c.id}
            onClick={() => onCategoryChange(c.id)}
            className={cn(
              "rounded-full border px-3 py-1 text-[clamp(max(0.72rem,2.2vh),2.2vh,1rem)] font-semibold tracking-wide uppercase transition-colors",
              c.id === active.id
                ? "border-judge bg-judge-soft text-judge"
                : "border-border bg-background text-muted-foreground hover:text-foreground",
            )}
          >
            {c.label}
          </button>
        ))}
      </div>

      {/* topics for the active category */}
      <div className="mt-2 flex flex-wrap justify-center gap-1.5">
        {active.topics.map((t) => (
          <button
            key={t}
            onClick={() => setValue(t)}
            className="max-w-full truncate rounded-full border border-border bg-background px-3 py-1 text-[clamp(max(0.72rem,2.2vh),2.2vh,1rem)] text-muted-foreground transition-colors hover:border-judge hover:text-foreground"
          >
            {t}
          </button>
        ))}
        <button
          onClick={pickRandom}
          className="flex items-center gap-1.5 rounded-full border border-judge bg-judge-soft px-3 py-1 text-[clamp(max(0.72rem,2.2vh),2.2vh,1rem)] font-semibold text-judge"
        >
          <Shuffle className="h-4 w-4" />
          Surprise me
        </button>
      </div>

      {/* attract-mode ticker */}
      {showTicker ? (
        <div className="mt-2 overflow-hidden border-t border-border pt-2">
          <div className="ticker-track flex w-max gap-10 whitespace-nowrap">
            {[...ALL_TOPICS, ...ALL_TOPICS].map((t, i) => (
              <span
                key={i}
                className="text-[clamp(max(0.72rem,2.2vh),2.2vh,1rem)] tracking-wide text-muted-foreground"
              >
                {t}
              </span>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}

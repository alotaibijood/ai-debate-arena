import { useState } from "react";
import { Shuffle, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SUGGESTED_TOPICS } from "@/debate/mockData";

export function IntakeBar({ onStart }: { onStart: (topic: string) => void }) {
  const [value, setValue] = useState("");

  const pickRandom = () => {
    const t = SUGGESTED_TOPICS[Math.floor(Math.random() * SUGGESTED_TOPICS.length)]!;
    setValue(t);
    onStart(t);
  };

  return (
    <div className="rise-in mx-auto w-full max-w-4xl rounded-2xl border border-border bg-surface p-[clamp(0.5rem,1.4vh,1.15rem)]">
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
          className="h-[clamp(2.25rem,5vh,3rem)] flex-1 bg-background text-base"
        />
        <Button
          type="submit"
          size="lg"
          className="h-[clamp(2.25rem,5vh,3rem)] gap-2"
          disabled={!value.trim()}
        >
          <Play className="h-4 w-4" />
          Start debate
        </Button>
      </form>

      <div className="mt-2 flex flex-wrap justify-center gap-1.5">
        {SUGGESTED_TOPICS.slice(0, 3).map((t) => (
          <button
            key={t}
            onClick={() => setValue(t)}
            className="max-w-full truncate rounded-full border border-border bg-background px-3 py-1 text-[clamp(0.6rem,1.2vh,0.78rem)] text-muted-foreground transition-colors hover:border-judge hover:text-foreground"
          >
            {t}
          </button>
        ))}
        <button
          onClick={pickRandom}
          className="flex items-center gap-1.5 rounded-full border border-judge bg-judge-soft px-3 py-1 text-[clamp(0.6rem,1.2vh,0.78rem)] font-semibold text-judge"
        >
          <Shuffle className="h-3.5 w-3.5" />
          Surprise me
        </button>
      </div>
    </div>
  );
}
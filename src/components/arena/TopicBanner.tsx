export function TopicBanner({ topic }: { topic: string }) {
  return (
    <div className="flex min-w-0 flex-col items-center gap-[0.15rem]">
      <span className="text-[clamp(0.55rem,1.1vh,0.7rem)] tracking-[0.35em] text-muted-foreground uppercase">
        Now debating
      </span>
      <div className="max-w-[min(60rem,92vw)] rounded-full border border-border bg-surface px-[clamp(0.9rem,2vw,1.75rem)] py-[clamp(0.25rem,0.9vh,0.6rem)] text-center shadow-sm">
        <p className="font-display text-[clamp(1rem,2.6vh,1.9rem)] leading-tight font-semibold text-balance">
          {topic || "Awaiting a resolution…"}
        </p>
      </div>
    </div>
  );
}

export function TopicBanner({ topic }: { topic: string }) {
  return (
    <div className="flex flex-col items-center gap-1">
      <span className="text-[0.65rem] tracking-[0.3em] text-muted-foreground uppercase">
        Now debating
      </span>
      <div className="max-w-3xl rounded-full border border-border bg-surface px-5 py-2 text-center">
        <p className="text-sm leading-tight font-medium text-balance sm:text-base lg:text-lg">
          {topic || "Awaiting a resolution…"}
        </p>
      </div>
    </div>
  );
}
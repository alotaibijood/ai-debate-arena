import { cn } from "@/lib/utils";
import type { AgentId, EmotionalState } from "@/debate/types";
import { agentTheme } from "./tokens";

const emotionShape: Record<EmotionalState, string> = {
  idle: "rounded-[46%_54%_52%_48%/50%_46%_54%_50%] opacity-60",
  listening: "rounded-[55%_45%_50%_50%/52%_48%_52%_48%] opacity-75",
  speaking: "blob opacity-100",
  pointed: "rounded-[18%_46%_18%_46%] rotate-3 opacity-100",
  conceding: "rounded-full opacity-85 scale-95",
};

export function AgentAvatar({
  agent,
  emotion,
  active,
  size = "lg",
}: {
  agent: AgentId;
  emotion: EmotionalState;
  active: boolean;
  size?: "lg" | "sm";
}) {
  const t = agentTheme[agent];
  return (
    <div
      className={cn(
        "relative grid place-items-center transition-all duration-700",
        size === "lg" ? "h-32 w-32 sm:h-40 sm:w-40 lg:h-48 lg:w-48" : "h-14 w-14",
      )}
    >
      <div
        className={cn(
          "absolute inset-0 transition-all duration-700",
          t.softBg,
          emotionShape[emotion],
          active && "pulse-soft",
        )}
      />
      <div
        className={cn(
          "absolute inset-[18%] transition-all duration-700",
          t.bg,
          emotionShape[emotion],
          active ? t.glow : "opacity-70",
        )}
      />
      <div
        className={cn(
          "absolute inset-[38%] bg-background transition-all duration-700",
          emotionShape[emotion],
        )}
      />
    </div>
  );
}

export function JudgeAvatar({ active }: { active: boolean }) {
  return (
    <div className="relative grid h-12 w-12 place-items-center">
      <div
        className={cn(
          "absolute inset-0 bg-judge-soft transition-all duration-500",
          active ? "blob" : "rounded-[46%_54%_52%_48%/50%_46%_54%_50%]",
        )}
      />
      <div
        className={cn(
          "absolute inset-[22%] rotate-45 bg-judge transition-all duration-500",
          active ? "shadow-glow-judge opacity-100" : "opacity-70",
        )}
        style={{ clipPath: "polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)" }}
      />
    </div>
  );
}
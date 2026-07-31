import type { AgentId } from "@/debate/types";

export const agentTheme = {
  alpha: {
    text: "text-agent-a",
    bg: "bg-agent-a",
    softBg: "bg-agent-a-soft",
    border: "border-agent-a",
    ring: "ring-agent-a",
    glow: "shadow-glow-a",
  },
  beta: {
    text: "text-agent-b",
    bg: "bg-agent-b",
    softBg: "bg-agent-b-soft",
    border: "border-agent-b",
    ring: "ring-agent-b",
    glow: "shadow-glow-b",
  },
} satisfies Record<AgentId, Record<string, string>>;
import type { DebateState } from "@/debate/types";
import { CRITERIA } from "@/debate/types";
import type { Turn } from "@/debate/types";

export function buildTranscript(state: DebateState, turns: Turn[]): string {
  const lines: string[] = [];
  lines.push(`# AI Debate Arena — Transcript`);
  lines.push("");
  lines.push(`**Resolution:** ${state.topic || "(none)"}`);
  lines.push(`**Mode:** ${state.simulation ? "Simulation" : "Live"}`);
  lines.push(`**Rounds:** ${state.global.rounds}`);
  lines.push(
    `**Stances:** ${state.agents.alpha.name} ${state.agents.alpha.stance.toUpperCase()} · ${state.agents.beta.name} ${state.agents.beta.stance.toUpperCase()}`,
  );
  lines.push(`**Judge:** ${state.judge.enabled ? "enabled" : "disabled"}`);
  lines.push(
    `**Models:** Alpha \`${state.agentLive.alpha.resolvedModel ?? state.agents.alpha.model}\` · Beta \`${state.agentLive.beta.resolvedModel ?? state.agents.beta.model}\` · Judge \`${state.judgeLive.resolvedModel ?? state.judge.model}\``,
  );
  lines.push("");
  lines.push("## Turns");
  const played = turns.slice(0, state.turnIndex + 1);
  played.forEach((t) => {
    const name = state.agents[t.agent].name;
    lines.push("");
    lines.push(`### Round ${t.round} — ${name}`);
    lines.push("");
    lines.push(t.text);
    if (t.reasoning) {
      lines.push("");
      lines.push(`> **Reasoning:** ${t.reasoning}`);
    }
  });

  lines.push("");
  lines.push("## Judge scorecard");
  lines.push("");
  lines.push(
    `Max score per criterion: ${state.judge.maxScore} · Draw threshold: ${state.judge.drawThreshold}`,
  );
  lines.push(`House rules: ${state.judge.houseRules}`);
  lines.push("");
  state.scores.forEach((s) => {
    lines.push(`### Round ${s.round} — ${state.agents[s.agent].name} — ${s.score}/${state.judge.maxScore} ("${s.rationale}")`);
    lines.push("");
    lines.push("| Criterion | Score | Weight | Reason |");
    lines.push("| --- | --- | --- | --- |");
    CRITERIA.forEach((c) => {
      lines.push(`| ${c} | ${s.criteria[c]} | ${state.judge.weights[c]}x | ${s.reasons[c]} |`);
    });
    lines.push("");
  });

  const alpha = state.scores.filter((s) => s.agent === "alpha").reduce((a, b) => a + b.score, 0);
  const beta = state.scores.filter((s) => s.agent === "beta").reduce((a, b) => a + b.score, 0);
  lines.push("## Verdict");
  lines.push("");
  lines.push(`Weighted total — Alpha: ${alpha.toFixed(1)} · Beta: ${beta.toFixed(1)}`);
  lines.push(
    `Winner: ${state.winner ? (state.winner === "draw" ? "Draw" : state.agents[state.winner].name) : "Undecided (debate in progress)"}`,
  );
  return lines.join("\n");
}

export function downloadTranscript(state: DebateState, turns: Turn[]) {
  const blob = new Blob([buildTranscript(state, turns)], { type: "text/markdown" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "debate-transcript.md";
  a.click();
  URL.revokeObjectURL(url);
}
import type {
  AgentConfig,
  AgentId,
  Criterion,
  DebateState,
  GlobalConfig,
  JudgeConfig,
  LogLine,
  Turn,
  TurnScore,
} from "./types";
import { CRITERIA } from "./types";

export const SUGGESTED_TOPICS = [
  "This house believes AI models should run on-device, not in the cloud.",
  "This house would ban targeted political advertising outright.",
  "This house believes universal basic income beats a jobs guarantee.",
  "This house would give autonomous vehicles priority over human drivers in cities.",
];

export const TONE_PRESETS: Record<string, string> = {
  Aggressive:
    "You are a relentless debater. Attack the weakest premise immediately, name the fallacy, and refuse to concede ground. Short, hard-hitting sentences.",
  Diplomatic:
    "You are a measured debater. Acknowledge the strongest version of the opposing case, then dismantle it with evidence and calm precision.",
  Playful:
    "You are a witty debater. Use vivid analogies and light humour, but always land a substantive point. Never sacrifice the argument for the joke.",
  Analytical:
    "You are a rigorous debater. Structure every turn as claim, warrant, evidence, impact. Quantify wherever possible.",
};

const RATIONALES = [
  "Sharper",
  "Bolder",
  "Grounded",
  "Evasive",
  "Surgical",
  "Warmer",
  "Punchy",
  "Overreached",
];

const ALPHA_LINES = [
  "Every second of latency you ship to a datacentre is a second of trust you hand to someone else's uptime. On-device inference is not a preference — it is the only architecture where the user's data never leaves the room.",
  "My opponent wants to talk about scale. Fine. Scale is exactly where centralised systems fail: one bad deploy, one region outage, and forty million people lose the service simultaneously. Distribution is resilience.",
  "Let's be concrete. The cost curve has already crossed. A single accelerator on a desk now runs models that needed a rack two years ago — and it runs them with no per-token bill and no third party reading the transcript.",
];

const BETA_LINES = [
  "Resilience is a lovely word until you have to patch a security flaw on eleven million devices you don't control. Centralised serving means one fix, deployed once, protecting everyone before lunch.",
  "My opponent's cost curve conveniently omits the hardware sitting idle ninety-five percent of the day. Shared infrastructure is not a compromise — it is the only responsible use of scarce silicon and scarce power.",
  "Privacy is a policy problem wearing an engineering costume. Encrypted, audited, contractually bound processing protects users far better than hoping every consumer device on earth was configured correctly.",
];

const REASONING = [
  "Opponent leaned on scale; strongest counter is the outage-blast-radius framing. Avoid conceding the cost point directly — reframe to total cost of ownership.",
  "They will pivot to security patching. Pre-empt by separating 'update cadence' from 'data custody'.",
  "Close on the concrete number. Emotional beat: 'nobody reading the transcript'.",
];

function criteriaScores(base: number): Record<Criterion, number> {
  const out = {} as Record<Criterion, number>;
  CRITERIA.forEach((c, i) => {
    out[c] = Math.max(0, Math.min(10, Math.round(base + Math.sin(base + i * 1.7) * 2)));
  });
  return out;
}

function criteriaReasons(agent: AgentId): Record<Criterion, string> {
  const who = agent === "alpha" ? "Alpha" : "Beta";
  return {
    logic: `${who} kept the chain of inference intact with no unsupported leap.`,
    evidence: `${who} cited a concrete figure but did not source it.`,
    rebuttal: `${who} engaged the opposing premise directly rather than restating.`,
    clarity: `${who} used short declaratives; easy to follow from a distance.`,
    persuasion: `${who} landed a memorable closing image.`,
  };
}

export function buildTurns(rounds: number): Turn[] {
  const turns: Turn[] = [];
  for (let r = 1; r <= rounds; r++) {
    (["alpha", "beta"] as AgentId[]).forEach((agent) => {
      const lines = agent === "alpha" ? ALPHA_LINES : BETA_LINES;
      const idx = (r - 1) % lines.length;
      turns.push({
        id: `r${r}-${agent}`,
        agent,
        round: r,
        text: lines[idx]!,
        reasoning: REASONING[idx]!,
        emotion: r % 2 === 0 && agent === "beta" ? "conceding" : "pointed",
        tokens: 180 + idx * 37 + (agent === "beta" ? 24 : 0),
        durationMs: 3200 + idx * 480,
        ttftMs: 210 + idx * 35,
      });
    });
  }
  return turns;
}

export function scoreTurn(turn: Turn, judge: JudgeConfig): TurnScore {
  const seed = turn.round * 3 + (turn.agent === "alpha" ? 1 : 2);
  const criteria = criteriaScores(5.5 + ((seed * 1.7) % 3));
  const weightSum = CRITERIA.reduce((s, c) => s + judge.weights[c], 0) || 1;
  const weighted =
    CRITERIA.reduce((s, c) => s + criteria[c] * judge.weights[c], 0) / weightSum;
  const score = Math.round(((weighted / 10) * judge.maxScore + Number.EPSILON) * 10) / 10;
  return {
    turnId: turn.id,
    agent: turn.agent,
    round: turn.round,
    score,
    criteria,
    rationale: RATIONALES[(seed * 3) % RATIONALES.length]!,
    reasons: criteriaReasons(turn.agent),
  };
}

function agent(name: string, port: number, model: string, voice: string): AgentConfig {
  return {
    name,
    endpoint: `http://localhost:${port}/api/chat`,
    model,
    resolvedModel: model,
    temperature: 0.7,
    topP: 0.9,
    thinking: 1,
    tonePreset: "Diplomatic",
    systemPrompt: TONE_PRESETS["Diplomatic"]!,
    voice,
    connection: "checking",
    testResult: null,
  };
}

export const initialJudge: JudgeConfig = {
  endpoint: "http://localhost:11437/api/chat",
  model: "qwen3-32b-judge",
  resolvedModel: "qwen3-32b-judge",
  connection: "checking",
  testResult: null,
  weights: { logic: 1.5, evidence: 1.5, rebuttal: 1, clarity: 1, persuasion: 1 },
  maxScore: 10,
  drawThreshold: 1.5,
  rubric:
    "Score each turn on its own merits, independent of the other side. Reward warranted claims and direct engagement with the opposing premise. Penalise restatement, unsourced statistics, and rhetorical padding.",
  houseRules:
    "No ad hominem. Unsourced numbers cap Evidence at 4. A dropped rebuttal caps Rebuttal at 3.",
};

export const initialGlobal: GlobalConfig = {
  ttsEndpoints: ["http://localhost:8880/v1/audio/speech"],
  ttsEnabled: true,
  executionMode: "auto",
  rounds: 3,
  contextWindow: 32768,
};

export const seedLogs: LogLine[] = [
  { ts: "10:02:11.402", level: "info", text: "arena boot · build 2.4.1 · device GB10" },
  { ts: "10:02:11.884", level: "req", text: "GET http://localhost:11435/api/tags" },
  { ts: "10:02:12.019", level: "res", text: "200 OK · 7 models installed" },
  { ts: "10:02:12.140", level: "req", text: "GET http://localhost:11436/api/tags" },
  { ts: "10:02:12.311", level: "res", text: "200 OK · 7 models installed" },
  { ts: "10:02:12.480", level: "warn", text: "tts endpoint slow to respond (842ms) — continuing" },
];

export function initialState(): DebateState {
  return {
    status: "intake",
    topic: "",
    round: 0,
    turnIndex: -1,
    activeAgent: null,
    currentTurn: null,
    revealedWords: 0,
    paused: false,
    emotions: { alpha: "idle", beta: "idle" },
    judgeEmotion: "idle",
    scores: [],
    lean: 0,
    currentRationale: null,
    judging: false,
    winner: null,
    telemetry: {
      gpuUtilization: 6,
      memoryUsedGb: 94,
      memoryTotalGb: 128,
      tokensPerSec: 0,
      ttftMs: 0,
      roundTokenTotal: 0,
      lastTurnMs: 0,
      contextUsed: 0,
    },
    logs: seedLogs,
    agents: {
      alpha: agent("Agent Alpha", 11435, "gemma-4-26b", "af_heart"),
      beta: agent("Agent Beta", 11436, "llama-4-30b", "am_onyx"),
    },
    judge: initialJudge,
    global: initialGlobal,
    simulation: true,
  };
}
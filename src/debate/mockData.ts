import type {
  AgentConfig,
  AgentId,
  Criterion,
  DebateState,
  EndpointLive,
  GlobalConfig,
  JudgeConfig,
  LogLine,
  TopicCategory,
  Turn,
  TurnScore,
} from "./types";
import { CRITERIA } from "./types";

export const TOPIC_CATEGORIES: TopicCategory[] = [
  {
    id: "everyday-ai",
    label: "AI in Everyday Life",
    topics: [
      "This house believes your personal assistant should work with the internet switched off.",
      "This house would give every household a private AI that never shares what it hears.",
      "This house believes an assistant that answers instantly beats one that answers perfectly.",
      "This house would let AI read your calendar if it saved you an hour a day.",
      "This house believes family photos should never be sent away to be organised.",
    ],
  },
  {
    id: "business",
    label: "Business & Strategy",
    topics: [
      "This house believes AI pair programmers make engineers better, not lazier.",
      "This house would let every employee build their own internal tools.",
      "This house believes open-weight models will out-compete closed ones.",
      "This house would put a human sign-off on every automated decision.",
      "This house believes the four-day week is a competitive advantage, not a perk.",
    ],
  },
  {
    id: "consumer-tech",
    label: "Consumer Tech & Culture",
    topics: [
      "This house believes smartphones should drop physical buttons entirely.",
      "This house would ship every device with privacy-first settings by default.",
      "This house believes the repairable gadget will outsell the sealed one.",
      "This house would trade a thinner laptop for a longer battery every time.",
      "This house believes group chats have replaced the phone call for good.",
    ],
  },
];

/** Mock stand-in for backend topic generation within a category. */
export function generateTopicFor(categoryId: string, avoid?: string): string {
  const pool = TOPIC_CATEGORIES.find((c) => c.id === categoryId)?.topics ?? ALL_TOPICS;
  const options = pool.filter((t) => t !== avoid);
  return options[Math.floor(Math.random() * options.length)] ?? pool[0]!;
}

/** Coin-flip FOR/AGAINST assignment, re-rolled at the start of every debate. */
export function randomStances(): Record<AgentId, AgentConfig["stance"]> {
  const alphaFor = Math.random() < 0.5;
  return {
    alpha: alphaFor ? "for" : "against",
    beta: alphaFor ? "against" : "for",
  };
}

export const ALL_TOPICS = TOPIC_CATEGORIES.flatMap((c) => c.topics);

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
  const weighted = CRITERIA.reduce((s, c) => s + criteria[c] * judge.weights[c], 0) / weightSum;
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

function agent(
  name: string,
  port: number,
  model: string,
  voice: string,
  stance: AgentConfig["stance"],
): AgentConfig {
  return {
    name,
    endpoint: `http://localhost:${port}/api/chat`,
    model,
    temperature: 0.7,
    topP: 0.9,
    thinking: 1,
    tonePreset: "Diplomatic",
    systemPrompt: TONE_PRESETS["Diplomatic"]!,
    voice,
    stance,
  };
}

export const initialAgents: Record<AgentId, AgentConfig> = {
  alpha: agent("Agent Alpha", 11435, "gemma-4-26b", "af_heart", "for"),
  beta: agent("Agent Beta", 11436, "llama-4-30b", "am_onyx", "against"),
};

export const initialJudge: JudgeConfig = {
  enabled: true,
  endpoint: "http://localhost:11437/api/chat",
  model: "qwen3-32b-judge",
  temperature: 0.2,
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

export const freshLive = (): EndpointLive => ({
  connection: "unknown",
  resolvedModel: null,
  testResult: null,
});

export const seedLogs: LogLine[] = [
  {
    ts: "10:02:11.402",
    level: "info",
    source: "system",
    endpoint: null,
    text: "arena boot · build 2.6.0 · device GB10",
  },
  {
    ts: "10:02:11.884",
    level: "req",
    source: "alpha",
    endpoint: "http://localhost:11435/api/tags",
    text: "GET /api/tags",
  },
  {
    ts: "10:02:12.019",
    level: "res",
    source: "alpha",
    endpoint: "http://localhost:11435/api/tags",
    text: "200 OK · 7 models installed",
  },
  {
    ts: "10:02:12.140",
    level: "req",
    source: "beta",
    endpoint: "http://localhost:11436/api/tags",
    text: "GET /api/tags",
  },
  {
    ts: "10:02:12.311",
    level: "res",
    source: "beta",
    endpoint: "http://localhost:11436/api/tags",
    text: "200 OK · 7 models installed",
  },
  {
    ts: "10:02:12.480",
    level: "warn",
    source: "system",
    endpoint: "http://localhost:8880/v1/audio/speech",
    text: "tts endpoint slow to respond (842ms) — continuing",
  },
];

export function initialState(): DebateState {
  return {
    status: "intake",
    topic: "",
    category: TOPIC_CATEGORIES[0]!.id,
    generatingTopic: false,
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
    hardware: { gpuUtilization: 6, memoryUsedGb: 94, memoryTotalGb: 128 },
    generation: { tokensPerSec: 0, ttftMs: 0, roundTokenTotal: 0, lastTurnMs: 0, contextUsed: 0 },
    logs: seedLogs,
    agents: initialAgents,
    agentLive: { alpha: freshLive(), beta: freshLive() },
    judge: initialJudge,
    judgeLive: freshLive(),
    global: initialGlobal,
    simulation: true,
  };
}

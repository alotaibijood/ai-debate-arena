export type AgentId = "alpha" | "beta";

export type ConnectionState = "unknown" | "checking" | "online" | "offline";

export type Stance = "for" | "against";

export type EmotionalState =
  | "idle"
  | "speaking"
  | "happy"
  | "frustrated"
  | "smug"
  | "dejected"
  | "draw";

export type JudgeEmotionalState = "idle" | "deliberating" | "delivering-verdict";

export type DebateStatus = "intake" | "round_in_progress" | "judging" | "complete";

export type ExecutionMode = "auto" | "live" | "simulation";

export const CRITERIA = ["logic", "evidence", "rebuttal", "clarity", "persuasion"] as const;
export type Criterion = (typeof CRITERIA)[number];

/** Persisted, user-edited settings only. Never contains live/derived state. */
export interface AgentConfig {
  name: string;
  endpoint: string;
  model: string;
  temperature: number;
  topP: number;
  thinking: number;
  tonePreset: string;
  systemPrompt: string;
  voice: string;
  stance: Stance;
}

/** Live/derived endpoint state — never persisted. */
export interface EndpointLive {
  connection: ConnectionState;
  resolvedModel: string | null;
  testResult: string | null;
}

export interface JudgeConfig {
  enabled: boolean;
  endpoint: string;
  model: string;
  temperature: number;
  weights: Record<Criterion, number>;
  maxScore: number;
  drawThreshold: number;
  rubric: string;
  houseRules: string;
}

export interface GlobalConfig {
  ttsEndpoints: string[];
  ttsEnabled: boolean;
  executionMode: ExecutionMode;
  rounds: number;
  contextWindow: number;
}

export interface TopicCategory {
  id: string;
  label: string;
  topics: string[];
}

export interface TurnScore {
  turnId: string;
  agent: AgentId;
  round: number;
  /** independent score of this turn alone, 0..judge.maxScore */
  score: number;
  criteria: Record<Criterion, number>;
  rationale: string;
  reasons: Record<Criterion, string>;
}

export interface Turn {
  id: string;
  agent: AgentId;
  round: number;
  text: string;
  reasoning?: string;
  tokens: number;
  durationMs: number;
  ttftMs: number;
}

/** Audience-facing hardware load — drives the resource ticker. */
export interface HardwareStats {
  gpuUtilization: number;
  memoryUsedGb: number;
  memoryTotalGb: number;
}

/** Developer-facing generation stats — drives the dev console. */
export interface GenerationStats {
  tokensPerSec: number;
  ttftMs: number;
  roundTokenTotal: number;
  lastTurnMs: number;
  contextUsed: number;
}

export type LogSource = AgentId | "judge" | "system";

export interface LogLine {
  ts: string;
  level: "info" | "warn" | "error" | "req" | "res";
  source: LogSource;
  endpoint: string | null;
  text: string;
}

export interface PersistedConfig {
  agents: Record<AgentId, AgentConfig>;
  judge: JudgeConfig;
  global: GlobalConfig;
}

export interface DebateState {
  status: DebateStatus;
  topic: string;
  category: string;
  /** mocked "generating a topic…" state for the category tap */
  generatingTopic: boolean;
  round: number;
  turnIndex: number;
  activeAgent: AgentId | null;
  currentTurn: Turn | null;
  revealedWords: number;
  paused: boolean;
  emotions: Record<AgentId, EmotionalState>;
  judgeEmotion: JudgeEmotionalState;
  scores: TurnScore[];
  lean: number; // -1 (alpha) .. 1 (beta)
  currentRationale: string | null;
  judging: boolean;
  winner: AgentId | "draw" | null;
  hardware: HardwareStats;
  generation: GenerationStats;
  logs: LogLine[];
  agents: Record<AgentId, AgentConfig>;
  agentLive: Record<AgentId, EndpointLive>;
  judge: JudgeConfig;
  judgeLive: EndpointLive;
  global: GlobalConfig;
  simulation: boolean;
}

export type AgentId = "alpha" | "beta";

export type ConnectionState = "checking" | "online" | "offline";

export type EmotionalState = "idle" | "listening" | "speaking" | "pointed" | "conceding";

export type JudgeEmotionalState = "idle" | "attentive" | "deliberating" | "pleased" | "serious";

export type DebateStatus = "intake" | "round_in_progress" | "judging" | "complete";

export type ExecutionMode = "auto" | "live" | "simulation";

export const CRITERIA = ["logic", "evidence", "rebuttal", "clarity", "persuasion"] as const;
export type Criterion = (typeof CRITERIA)[number];

export interface AgentConfig {
  name: string;
  endpoint: string;
  model: string;
  resolvedModel: string | null;
  temperature: number;
  topP: number;
  thinking: number;
  tonePreset: string;
  systemPrompt: string;
  voice: string;
  connection: ConnectionState;
  testResult: string | null;
}

export interface JudgeConfig {
  endpoint: string;
  model: string;
  resolvedModel: string | null;
  connection: ConnectionState;
  testResult: string | null;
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
  emotion: EmotionalState;
  tokens: number;
  durationMs: number;
  ttftMs: number;
}

export interface Telemetry {
  gpuUtilization: number;
  memoryUsedGb: number;
  memoryTotalGb: number;
  tokensPerSec: number;
  ttftMs: number;
  roundTokenTotal: number;
  lastTurnMs: number;
  contextUsed: number;
}

export interface LogLine {
  ts: string;
  level: "info" | "warn" | "error" | "req" | "res";
  text: string;
}

export interface DebateState {
  status: DebateStatus;
  topic: string;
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
  telemetry: Telemetry;
  logs: LogLine[];
  agents: Record<AgentId, AgentConfig>;
  judge: JudgeConfig;
  global: GlobalConfig;
  simulation: boolean;
}
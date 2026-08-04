import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  buildTurns,
  freshLive,
  generateTopicFor,
  initialAgents,
  initialGlobal,
  initialJudge,
  initialState,
  randomStances,
  scoreTurn,
  TONE_PRESETS,
} from "./mockData";
import type {
  AgentConfig,
  AgentId,
  DebateState,
  GlobalConfig,
  JudgeConfig,
  LogLine,
  LogSource,
  PersistedConfig,
  Turn,
} from "./types";

const STORAGE_KEY = "debate-arena-config-v1";

const now = () => new Date().toISOString().slice(11, 23);

function log(
  state: DebateState,
  level: LogLine["level"],
  source: LogSource,
  endpoint: string | null,
  text: string,
): LogLine[] {
  return [...state.logs, { ts: now(), level, source, endpoint, text }].slice(-200);
}

/** Turn score -> lean delta. Neutral at half the max score. */
function leanDelta(score: number, max: number, agent: AgentId) {
  const normalized = (score - max / 2) / (max / 2); // -1..1
  const magnitude = 0.09 + Math.abs(normalized) * 0.16;
  const dir = agent === "alpha" ? -1 : 1;
  return normalized >= 0 ? dir * magnitude : -dir * magnitude * 0.6;
}

function loadPersisted(): Partial<PersistedConfig> | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Partial<PersistedConfig>) : null;
  } catch {
    return null;
  }
}

export function useDebate() {
  const [state, setState] = useState<DebateState>(initialState);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const revealTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  /** monotonic turn token — any pending completion from an older token is ignored */
  const seq = useRef(0);
  const pausedRef = useRef(false);

  const turns = useMemo(() => buildTurns(state.global.rounds), [state.global.rounds]);
  const turnsRef = useRef(turns);
  turnsRef.current = turns;

  pausedRef.current = state.paused;

  const clearTimers = useCallback(() => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  }, []);

  const later = useCallback((fn: () => void, ms: number) => {
    const id = setTimeout(fn, ms);
    timers.current.push(id);
    return id;
  }, []);

  const stopReveal = useCallback(() => {
    if (revealTimer.current) clearInterval(revealTimer.current);
    revealTimer.current = null;
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
  }, []);

  /** hard stop of anything in flight; invalidates every pending completion */
  const abortInFlight = useCallback(() => {
    seq.current += 1;
    stopReveal();
    clearTimers();
  }, [clearTimers, stopReveal]);

  // Load persisted settings (settings only — never live state)
  useEffect(() => {
    const saved = loadPersisted();
    if (!saved) return;
    setState((s) => ({
      ...s,
      agents: {
        alpha: { ...initialAgents.alpha, ...saved.agents?.alpha },
        beta: { ...initialAgents.beta, ...saved.agents?.beta },
      },
      judge: { ...initialJudge, ...saved.judge },
      global: { ...initialGlobal, ...saved.global },
    }));
  }, []);

  // Persist settings only
  useEffect(() => {
    try {
      const payload: PersistedConfig = {
        agents: state.agents,
        judge: state.judge,
        global: state.global,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      /* ignore quota / private mode */
    }
  }, [state.agents, state.judge, state.global]);

  // Connection check on mount: unknown -> checking -> online
  useEffect(() => {
    setState((s) => ({
      ...s,
      agentLive: {
        alpha: { ...s.agentLive.alpha, connection: "checking" },
        beta: { ...s.agentLive.beta, connection: "checking" },
      },
      judgeLive: { ...s.judgeLive, connection: "checking" },
    }));
    const t = setTimeout(() => {
      setState((s) => ({
        ...s,
        agentLive: {
          alpha: { ...s.agentLive.alpha, connection: "online", resolvedModel: s.agents.alpha.model },
          beta: { ...s.agentLive.beta, connection: "online", resolvedModel: s.agents.beta.model },
        },
        judgeLive: { ...s.judgeLive, connection: "online", resolvedModel: s.judge.model },
        simulation: s.global.executionMode !== "live",
        logs: log(s, "info", "system", null, "health check complete · alpha ok · beta ok · judge ok"),
      }));
    }, 1400);
    return () => clearTimeout(t);
  }, []);

  // Ambient hardware ticker
  useEffect(() => {
    const id = setInterval(() => {
      setState((s) => {
        const speaking = s.activeAgent !== null && s.revealedWords > 0 && !s.paused;
        const target = speaking ? 68 + Math.random() * 28 : 4 + Math.random() * 8;
        const gpu = s.hardware.gpuUtilization + (target - s.hardware.gpuUtilization) * 0.35;
        const memTarget = speaking ? 108 : 94;
        const mem = s.hardware.memoryUsedGb + (memTarget - s.hardware.memoryUsedGb) * 0.15;
        return {
          ...s,
          hardware: {
            ...s.hardware,
            gpuUtilization: Math.round(gpu),
            memoryUsedGb: Math.round(mem),
          },
        };
      });
    }, 450);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    return () => {
      stopReveal();
      clearTimers();
    };
  }, [clearTimers, stopReveal]);

  /** forward declaration so finishTurn can autoplay into the next turn */
  const nextTurnRef = useRef<() => void>(() => {});

  const finishTurn = useCallback(
    (turn: Turn, token: number) => {
      if (token !== seq.current) return;
      setState((s) => ({
        ...s,
        status: "judging",
        judging: s.judge.enabled,
        judgeEmotion: s.judge.enabled ? "deliberating" : s.judgeEmotion,
        revealedWords: turn.text.split(" ").length,
        logs: log(
          s,
          "info",
          "judge",
          s.judge.endpoint,
          `scoring ${turn.id} · interim · weights ${Object.values(s.judge.weights).join("/")}`,
        ),
      }));

      later(() => {
        if (token !== seq.current) return;
        setState((s) => {
          const judged = scoreTurn(turn, s.judge);
          const scores = [...s.scores.filter((x) => x.turnId !== turn.id), judged];
          const lean = Math.max(
            -1,
            Math.min(1, s.lean + leanDelta(judged.score, s.judge.maxScore, turn.agent)),
          );
          const isLast = turn.id === `r${s.global.rounds}-beta`;
          const alphaTotal = scores
            .filter((x) => x.agent === "alpha")
            .reduce((a, b) => a + b.score, 0);
          const betaTotal = scores
            .filter((x) => x.agent === "beta")
            .reduce((a, b) => a + b.score, 0);
          const winner = !isLast
            ? null
            : Math.abs(alphaTotal - betaTotal) <= s.judge.drawThreshold
              ? ("draw" as const)
              : alphaTotal > betaTotal
                ? ("alpha" as const)
                : ("beta" as const);
          const gained = judged.score >= s.judge.maxScore / 2;
          const opponent: AgentId = turn.agent === "alpha" ? "beta" : "alpha";
          const reaction: DebateState["emotions"] = {
            ...s.emotions,
            [turn.agent]: gained ? "happy" : "frustrated",
            [opponent]: gained ? "frustrated" : "happy",
          };
          const endEmotions: DebateState["emotions"] =
            winner === "draw"
              ? { alpha: "draw", beta: "draw" }
              : winner === "alpha"
                ? { alpha: "smug", beta: "dejected" }
                : { alpha: "dejected", beta: "smug" };
          return {
            ...s,
            judging: false,
            scores,
            lean,
            currentRationale: judged.rationale,
            status: isLast ? "complete" : "round_in_progress",
            judgeEmotion: isLast ? "delivering-verdict" : "idle",
            winner,
            currentTurn: isLast ? null : s.currentTurn,
            activeAgent: isLast ? null : s.activeAgent,
            emotions: isLast ? endEmotions : reaction,
            generation: {
              ...s.generation,
              lastTurnMs: turn.durationMs,
              ttftMs: turn.ttftMs,
              tokensPerSec: Math.round((turn.tokens / turn.durationMs) * 1000 * 10) / 10,
              roundTokenTotal: s.generation.roundTokenTotal + turn.tokens,
              contextUsed: Math.min(
                s.global.contextWindow,
                s.generation.contextUsed + turn.tokens * 4,
              ),
            },
            logs: log(
              s,
              "res",
              "judge",
              s.judge.endpoint,
              `${turn.id} · ${judged.score}/${s.judge.maxScore} "${judged.rationale}" · ${turn.tokens} tok · ${turn.durationMs}ms · ${Math.round((turn.tokens / turn.durationMs) * 1000)} tok/s · ttft ${turn.ttftMs}ms`,
            ),
          };
        });

        // autoplay into the next turn, respecting pause
        const advance = () => {
          if (token !== seq.current) return;
          if (pausedRef.current) {
            later(advance, 400);
            return;
          }
          nextTurnRef.current();
        };
        later(advance, 2200);
      }, 900);
    },
    [later],
  );

  const speak = useCallback(
    (turn: Turn, token: number) => {
      stopReveal();
      const words = turn.text.split(" ").length;
      const wantVoice = state.global.ttsEnabled && !state.simulation;

      const runReveal = (durationMs: number) => {
        let i = 0;
        const step = Math.max(45, durationMs / words);
        revealTimer.current = setInterval(() => {
          if (token !== seq.current) {
            stopReveal();
            return;
          }
          if (pausedRef.current) return;
          i += 1;
          setState((s) => ({ ...s, revealedWords: Math.min(words, i) }));
          if (i >= words) {
            stopReveal();
            finishTurn(turn, token);
          }
        }, step);
      };

      if (!wantVoice) {
        setState((s) => ({ ...s, revealedWords: 0 }));
        runReveal(turn.durationMs);
        return;
      }

      // best-effort TTS; never blocks the debate
      const endpoint = state.global.ttsEndpoints[0];
      const voice = state.agents[turn.agent].voice;
      if (!endpoint) {
        runReveal(turn.durationMs);
        return;
      }
      fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ input: turn.text, voice, response_format: "mp3" }),
      })
        .then((r) => (r.ok ? r.blob() : Promise.reject(new Error(String(r.status)))))
        .then((blob) => {
          if (token !== seq.current) return;
          const audio = new Audio(URL.createObjectURL(blob));
          audioRef.current = audio;
          audio.onloadedmetadata = () => runReveal((audio.duration || 4) * 1000);
          void audio.play().catch(() => runReveal(turn.durationMs));
        })
        .catch(() => {
          if (token !== seq.current) return;
          setState((s) => ({
            ...s,
            logs: log(s, "warn", "system", endpoint, "tts unavailable — text-only reveal"),
          }));
          runReveal(turn.durationMs);
        });
    },
    [finishTurn, state.agents, state.global, state.simulation, stopReveal],
  );

  const nextTurn = useCallback(() => {
    setState((s) => {
      if (s.status === "intake" || s.status === "complete") return s;
      const idx = s.turnIndex + 1;
      const turn = turnsRef.current[idx];
      if (!turn) return s;
      // invalidate anything still pending from the previous turn, then claim a token
      seq.current += 1;
      const token = seq.current;
      stopReveal();
      clearTimers();
      queueMicrotask(() => speak(turn, token));
      return {
        ...s,
        status: "round_in_progress",
        turnIndex: idx,
        round: turn.round,
        activeAgent: turn.agent,
        currentTurn: turn,
        revealedWords: 0,
        currentRationale: null,
        paused: false,
        judgeEmotion: "idle",
        emotions: {
          alpha: turn.agent === "alpha" ? "speaking" : "idle",
          beta: turn.agent === "beta" ? "speaking" : "idle",
        },
        logs: log(
          s,
          "req",
          turn.agent,
          s.agents[turn.agent].endpoint,
          `POST /api/chat · model ${s.agents[turn.agent].model} · round ${turn.round}`,
        ),
      };
    });
  }, [clearTimers, speak, stopReveal]);

  nextTurnRef.current = nextTurn;

  const start = useCallback(
    (topicArg?: string) => {
      abortInFlight();
      setState((s) => {
        const topic = topicArg ?? s.topic;
        if (!topic) return s;
        // FOR/AGAINST is re-rolled fresh for every debate; turn order is not.
        const stances = randomStances();
        return {
          ...initialState(),
          agents: {
            alpha: { ...s.agents.alpha, stance: stances.alpha },
            beta: { ...s.agents.beta, stance: stances.beta },
          },
          agentLive: s.agentLive,
          judge: s.judge,
          judgeLive: s.judgeLive,
          global: s.global,
          category: s.category,
          simulation: s.simulation,
          logs: log(
            s,
            "info",
            "system",
            null,
            `debate start · "${topic}" · alpha ${stances.alpha} / beta ${stances.beta}`,
          ),
          topic,
          status: "round_in_progress",
          round: 1,
          turnIndex: -1,
          emotions: { alpha: "idle", beta: "idle" },
        };
      });
      later(() => nextTurnRef.current(), 400);
    },
    [abortInFlight, later],
  );

  const reset = useCallback(() => {
    abortInFlight();
    setState((s) => ({
      ...initialState(),
      agents: s.agents,
      agentLive: s.agentLive,
      judge: s.judge,
      judgeLive: s.judgeLive,
      global: s.global,
      category: s.category,
      simulation: s.simulation,
      logs: log(s, "info", "system", null, "arena reset"),
    }));
  }, [abortInFlight]);

  const togglePause = useCallback(() => {
    setState((s) => {
      const paused = !s.paused;
      pausedRef.current = paused;
      if (audioRef.current) {
        if (paused) audioRef.current.pause();
        else void audioRef.current.play().catch(() => {});
      }
      return {
        ...s,
        paused,
        logs: log(s, "info", "system", null, paused ? "paused" : "resumed"),
      };
    });
  }, []);

  /** Tapping a category mocks backend topic generation within that category. */
  const generateTopic = useCallback(
    (category: string) => {
      abortInFlight();
      setState((s) => ({
        ...s,
        category,
        generatingTopic: true,
        topic: "",
        logs: log(s, "req", "judge", s.judge.endpoint, `generate topic · category ${category}`),
      }));
      later(() => {
        setState((s) => {
          const topic = generateTopicFor(category, s.topic);
          return {
            ...s,
            topic,
            generatingTopic: false,
            logs: log(s, "res", "judge", s.judge.endpoint, `topic generated · "${topic}"`),
          };
        });
      }, 1300);
    },
    [abortInFlight, later],
  );

  /** Clicking a topic off the idle ticker — already-finished text, no generation. */
  const pickTopic = useCallback((topic: string) => {
    setState((s) => ({
      ...s,
      topic,
      generatingTopic: false,
      logs: log(s, "info", "system", null, `topic selected · "${topic}"`),
    }));
  }, []);

  const rescore = useCallback(() => {
    setState((s) => ({
      ...s,
      judging: true,
      judgeEmotion: "deliberating",
      logs: log(s, "info", "judge", s.judge.endpoint, "re-score requested"),
    }));
    later(() => {
      setState((s) => {
        const scores = s.scores.map((sc) => {
          const turn = turnsRef.current.find((t) => t.id === sc.turnId);
          return turn ? scoreTurn(turn, s.judge) : sc;
        });
        const lean = scores.reduce(
          (acc, sc) =>
            Math.max(-1, Math.min(1, acc + leanDelta(sc.score, s.judge.maxScore, sc.agent))),
          0,
        );
        return {
          ...s,
          scores,
          lean,
          judging: false,
          judgeEmotion: s.status === "complete" ? "delivering-verdict" : "idle",
          logs: log(s, "res", "judge", s.judge.endpoint, "re-score complete"),
        };
      });
    }, 800);
  }, [later]);

  const updateAgent = useCallback((id: AgentId, patch: Partial<AgentConfig>) => {
    setState((s) => ({ ...s, agents: { ...s.agents, [id]: { ...s.agents[id], ...patch } } }));
  }, []);

  const setTonePreset = useCallback(
    (id: AgentId, preset: string) => {
      updateAgent(id, { tonePreset: preset, systemPrompt: TONE_PRESETS[preset] ?? "" });
    },
    [updateAgent],
  );

  const updateJudge = useCallback((patch: Partial<JudgeConfig>) => {
    setState((s) => ({ ...s, judge: { ...s.judge, ...patch } }));
  }, []);

  const updateGlobal = useCallback((patch: Partial<GlobalConfig>) => {
    setState((s) => {
      const global = { ...s.global, ...patch };
      const simulation =
        global.executionMode === "simulation"
          ? true
          : global.executionMode === "live"
            ? false
            : s.agentLive.alpha.connection !== "online" ||
              s.agentLive.beta.connection !== "online";
      return { ...s, global, simulation };
    });
  }, []);

  const testConnection = useCallback(
    (target: AgentId | "judge") => {
      setState((s) =>
        target === "judge"
          ? { ...s, judgeLive: { ...freshLive(), connection: "checking" } }
          : {
              ...s,
              agentLive: {
                ...s.agentLive,
                [target]: { ...freshLive(), connection: "checking" },
              },
            },
      );
      later(() => {
        setState((s) => {
          const cfg = target === "judge" ? s.judge : s.agents[target];
          const reachable = cfg.endpoint.trim().length > 0 && !cfg.endpoint.includes("unreachable");
          const result = reachable
            ? "Reachable · 7 models installed"
            : "Unreachable · connection refused";
          const logs = log(
            s,
            reachable ? "res" : "error",
            target,
            cfg.endpoint,
            `test connection · ${result}`,
          );
          const live = {
            connection: reachable ? ("online" as const) : ("offline" as const),
            testResult: result,
            resolvedModel: reachable ? cfg.model : null,
          };
          if (target === "judge") return { ...s, logs, judgeLive: live };
          return { ...s, logs, agentLive: { ...s.agentLive, [target]: live } };
        });
      }, 1200);
    },
    [later],
  );

  const copyEndpointToAll = useCallback((from: AgentId | "judge") => {
    setState((s) => {
      const url = from === "judge" ? s.judge.endpoint : s.agents[from].endpoint;
      return {
        ...s,
        agents: {
          alpha: { ...s.agents.alpha, endpoint: url },
          beta: { ...s.agents.beta, endpoint: url },
        },
        judge: { ...s.judge, endpoint: url },
        logs: log(s, "info", "system", url, "endpoint copied to all three"),
      };
    });
  }, []);

  return {
    state,
    turns,
    start,
    nextTurn,
    reset,
    togglePause,
    rescore,
    generateTopic,
    pickTopic,
    updateAgent,
    setTonePreset,
    updateJudge,
    updateGlobal,
    testConnection,
    copyEndpointToAll,
  };
}

export type DebateController = ReturnType<typeof useDebate>;

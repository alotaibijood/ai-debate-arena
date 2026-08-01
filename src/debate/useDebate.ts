import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { buildTurns, initialState, scoreTurn, TONE_PRESETS } from "./mockData";
import type {
  AgentConfig,
  AgentId,
  DebateState,
  GlobalConfig,
  JudgeConfig,
  LogLine,
  Turn,
} from "./types";

const now = () => new Date().toISOString().slice(11, 23);

function log(state: DebateState, level: LogLine["level"], text: string): LogLine[] {
  return [...state.logs, { ts: now(), level, text }].slice(-200);
}

/** Turn score -> lean delta. Neutral at half the max score. */
function leanDelta(score: number, max: number, agent: AgentId) {
  const normalized = (score - max / 2) / (max / 2); // -1..1
  const magnitude = 0.09 + Math.abs(normalized) * 0.16;
  const dir = agent === "alpha" ? -1 : 1;
  return normalized >= 0 ? dir * magnitude : -dir * magnitude * 0.6;
}

export function useDebate() {
  const [state, setState] = useState<DebateState>(initialState);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const revealTimer = useRef<ReturnType<typeof setInterval> | null>(null);

  const turns = useMemo(() => buildTurns(state.global.rounds), [state.global.rounds]);

  const stopReveal = useCallback(() => {
    if (revealTimer.current) clearInterval(revealTimer.current);
    revealTimer.current = null;
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
  }, []);

  // Connection check on mount: checking -> online/offline
  useEffect(() => {
    const t = setTimeout(() => {
      setState((s) => ({
        ...s,
        agents: {
          alpha: { ...s.agents.alpha, connection: "online" },
          beta: { ...s.agents.beta, connection: "online" },
        },
        judge: { ...s.judge, connection: "online" },
        simulation: s.global.executionMode !== "live",
        logs: log(s, "info", "health check complete · alpha ok · beta ok · judge ok"),
      }));
    }, 1400);
    return () => clearTimeout(t);
  }, []);

  // Ambient GPU ticker
  useEffect(() => {
    const id = setInterval(() => {
      setState((s) => {
        const speaking = s.activeAgent !== null && s.revealedWords > 0 && !s.paused;
        const target = speaking ? 68 + Math.random() * 28 : 4 + Math.random() * 8;
        const gpu = s.telemetry.gpuUtilization + (target - s.telemetry.gpuUtilization) * 0.35;
        return { ...s, telemetry: { ...s.telemetry, gpuUtilization: Math.round(gpu) } };
      });
    }, 450);
    return () => clearInterval(id);
  }, []);

  useEffect(() => stopReveal, [stopReveal]);

  const finishTurn = useCallback((turn: Turn) => {
    setState((s) => ({
      ...s,
      status: "judging",
      judging: true,
      judgeEmotion: "deliberating",
      revealedWords: turn.text.split(" ").length,
      logs: log(
        s,
        "info",
        `judge · scoring ${turn.id} · interim · weights ${Object.values(s.judge.weights).join("/")}`,
      ),
    }));

    setTimeout(() => {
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
        const betaTotal = scores.filter((x) => x.agent === "beta").reduce((a, b) => a + b.score, 0);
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
            ? { alpha: "idle", beta: "idle" }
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
          judgeEmotion: isLast ? "verdict" : "idle",
          winner,
          currentTurn: isLast ? null : s.currentTurn,
          activeAgent: isLast ? null : s.activeAgent,
          emotions: isLast ? endEmotions : reaction,
          telemetry: {
            ...s.telemetry,
            lastTurnMs: turn.durationMs,
            ttftMs: turn.ttftMs,
            tokensPerSec: Math.round((turn.tokens / turn.durationMs) * 1000 * 10) / 10,
            roundTokenTotal: s.telemetry.roundTokenTotal + turn.tokens,
            contextUsed: Math.min(
              s.global.contextWindow,
              s.telemetry.contextUsed + turn.tokens * 4,
            ),
          },
          logs: log(
            s,
            "res",
            `judge · ${turn.id} · ${judged.score}/${s.judge.maxScore} "${judged.rationale}" · ${turn.tokens} tok · ${turn.durationMs}ms · ${Math.round((turn.tokens / turn.durationMs) * 1000)} tok/s · ttft ${turn.ttftMs}ms`,
          ),
        };
      });
    }, 900);
  }, []);

  const speak = useCallback(
    (turn: Turn) => {
      stopReveal();
      const words = turn.text.split(" ").length;
      const wantVoice = state.global.ttsEnabled && !state.simulation;

      const runReveal = (durationMs: number) => {
        let i = 0;
        const step = Math.max(45, durationMs / words);
        revealTimer.current = setInterval(() => {
          i += 1;
          setState((s) => (s.paused ? s : { ...s, revealedWords: Math.min(words, i) }));
          if (i >= words) {
            stopReveal();
            finishTurn(turn);
          }
        }, step);
      };

      if (!wantVoice) {
        // instant reveal when voice is off
        setState((s) => ({ ...s, revealedWords: words }));
        setTimeout(() => finishTurn(turn), 600);
        return;
      }

      // best-effort TTS; never blocks the debate
      const endpoint = state.global.ttsEndpoints[0];
      const voice = state.agents[turn.agent].voice;
      if (!endpoint) return runReveal(turn.durationMs);
      fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ input: turn.text, voice, response_format: "mp3" }),
      })
        .then((r) => (r.ok ? r.blob() : Promise.reject(new Error(String(r.status)))))
        .then((blob) => {
          const audio = new Audio(URL.createObjectURL(blob));
          audioRef.current = audio;
          audio.onloadedmetadata = () => runReveal((audio.duration || 4) * 1000);
          void audio.play().catch(() => runReveal(turn.durationMs));
        })
        .catch(() => {
          setState((s) => ({ ...s, logs: log(s, "warn", "tts unavailable — text-only reveal") }));
          runReveal(turn.durationMs);
        });
    },
    [finishTurn, state.agents, state.global, state.simulation, stopReveal],
  );

  const nextTurn = useCallback(() => {
    setState((s) => {
      if (s.status === "intake" || s.status === "complete") return s;
      const idx = s.turnIndex + 1;
      const turn = turns[idx];
      if (!turn) return s;
      queueMicrotask(() => speak(turn));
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
          `POST ${s.agents[turn.agent].endpoint} · model ${s.agents[turn.agent].model} · round ${turn.round}`,
        ),
      };
    });
  }, [speak, turns]);

  const start = useCallback(
    (topic: string) => {
      stopReveal();
      setState((s) => ({
        ...initialState(),
        agents: s.agents,
        judge: s.judge,
        global: s.global,
        simulation: s.simulation,
        logs: log(s, "info", `debate start · "${topic}"`),
        topic,
        status: "round_in_progress",
        round: 1,
        turnIndex: -1,
        emotions: { alpha: "idle", beta: "idle" },
      }));
      setTimeout(() => nextTurn(), 60);
    },
    [nextTurn, stopReveal],
  );

  const reset = useCallback(() => {
    stopReveal();
    setState((s) => ({
      ...initialState(),
      agents: s.agents,
      judge: s.judge,
      global: s.global,
      simulation: s.simulation,
      logs: log(s, "info", "arena reset"),
    }));
  }, [stopReveal]);

  const togglePause = useCallback(() => {
    setState((s) => {
      const paused = !s.paused;
      if (audioRef.current) {
        if (paused) audioRef.current.pause();
        else void audioRef.current.play().catch(() => {});
      }
      return { ...s, paused, logs: log(s, "info", paused ? "paused" : "resumed") };
    });
  }, []);

  const rescore = useCallback(() => {
    setState((s) => ({
      ...s,
      judging: true,
      judgeEmotion: "deliberating",
      logs: log(s, "info", "judge · re-score requested"),
    }));
    setTimeout(() => {
      setState((s) => {
        const scores = s.scores.map((sc) => {
          const turn = turns.find((t) => t.id === sc.turnId);
          return turn ? scoreTurn(turn, s.judge) : sc;
        });
        const lean = scores.reduce(
          (acc, sc) => Math.max(-1, Math.min(1, acc + leanDelta(sc.score, s.judge.maxScore, sc.agent))),
          0,
        );
        return {
          ...s,
          scores,
          lean,
          judging: false,
          judgeEmotion: s.status === "complete" ? "verdict" : "idle",
          logs: log(s, "res", "judge · re-score complete"),
        };
      });
    }, 800);
  }, [turns]);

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
            : s.agents.alpha.connection !== "online" || s.agents.beta.connection !== "online";
      return { ...s, global, simulation };
    });
  }, []);

  const testConnection = useCallback(
    (target: AgentId | "judge") => {
      const key = target === "judge" ? "judge" : target;
      setState((s) =>
        target === "judge"
          ? { ...s, judge: { ...s.judge, connection: "checking", testResult: null } }
          : {
              ...s,
              agents: {
                ...s.agents,
                [target]: { ...s.agents[target], connection: "checking", testResult: null },
              },
            },
      );
      setTimeout(() => {
        setState((s) => {
          const cfg = target === "judge" ? s.judge : s.agents[target];
          const reachable = cfg.endpoint.trim().length > 0 && !cfg.endpoint.includes("unreachable");
          const found = 7;
          const result = reachable
            ? `Reachable · ${found} models installed`
            : "Unreachable · connection refused";
          const logs = log(
            s,
            reachable ? "res" : "error",
            `test ${key} · ${cfg.endpoint} · ${result}`,
          );
          if (target === "judge") {
            return {
              ...s,
              logs,
              judge: {
                ...s.judge,
                connection: reachable ? "online" : "offline",
                testResult: result,
                resolvedModel: reachable ? s.judge.model : null,
              },
            };
          }
          return {
            ...s,
            logs,
            agents: {
              ...s.agents,
              [target]: {
                ...s.agents[target],
                connection: reachable ? "online" : "offline",
                testResult: result,
                resolvedModel: reachable ? s.agents[target].model : null,
              },
            },
          };
        });
      }, 1200);
    },
    [],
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
        logs: log(s, "info", `endpoint ${url} copied to all three`),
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
    updateAgent,
    setTonePreset,
    updateJudge,
    updateGlobal,
    testConnection,
    copyEndpointToAll,
  };
}

export type DebateController = ReturnType<typeof useDebate>;
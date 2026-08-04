import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { SlidersHorizontal, TerminalSquare, Trophy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useDebate } from "@/debate/useDebate";
import { AgentAvatar } from "@/components/arena/AgentAvatar";
import { SpeechBubble } from "@/components/arena/SpeechBubble";
import { TopicBanner } from "@/components/arena/TopicBanner";
import { HeaderRow } from "@/components/arena/HeaderRow";
import { LeanIndicator } from "@/components/arena/LeanIndicator";
import { ResourceTicker } from "@/components/arena/ResourceTicker";
import { IntakeBar } from "@/components/arena/IntakeBar";
import { ControlBar } from "@/components/arena/ControlBar";
import { Configurator } from "@/components/arena/Configurator";
import { DevConsole } from "@/components/arena/DevConsole";
import type { AgentId } from "@/debate/types";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "AI Debate Arena — Live Two-Model Debate Stage" },
      {
        name: "description",
        content:
          "A booth-scale arena where two local AI agents debate a resolution across timed rounds while a configurable judge scores every turn.",
      },
      { property: "og:title", content: "AI Debate Arena — Live Two-Model Debate Stage" },
      {
        property: "og:description",
        content:
          "Two local AI agents debate live; a configurable judge scores every turn and a tug-of-war lean indicator shows who's ahead.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Arena,
});

type DebateControllerProp = ReturnType<typeof useDebate>;

function AgentStage({ id, ctrl }: { id: AgentId; ctrl: DebateControllerProp }) {
  const { state } = ctrl;
  const active = state.activeAgent === id;
  const hasBubble = active && state.currentTurn !== null;
  const speaking = active && state.revealedWords > 0 && !state.paused;
  return (
    <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-[clamp(0.2rem,1vh,0.75rem)] landscape:justify-start">
      <div className="h-[clamp(5rem,21vh,20rem)] w-[clamp(4.5rem,17vh,16rem)] shrink-0">
        <AgentAvatar agent={id} emotion={state.emotions[id]} active={active} />
      </div>
      <div className="flex h-[clamp(0.9rem,2.4vh,1.75rem)] shrink-0 items-end gap-[3px]">
        {speaking
          ? [0, 1, 2, 3].map((i) => (
              <span
                key={i}
                className={
                  "eq-bar block w-[clamp(3px,0.5vh,6px)] rounded-full " +
                  (id === "alpha" ? "bg-agent-a" : "bg-agent-b")
                }
                style={{ height: "100%", animationDelay: `${i * 0.13}s` }}
              />
            ))
          : null}
      </div>
      <div
        className={
          "flex w-full items-center justify-center landscape:items-start " +
          (hasBubble ? "min-h-0 flex-1" : "landscape:min-h-0 landscape:flex-1")
        }
      >
        {hasBubble && state.currentTurn ? (
          <SpeechBubble turn={state.currentTurn} revealedWords={state.revealedWords} side={id} />
        ) : null}
      </div>
    </div>
  );
}

function Arena() {
  const ctrl = useDebate();
  const { state } = ctrl;
  const [configOpen, setConfigOpen] = useState(false);
  const [devOpen, setDevOpen] = useState(false);

  const winnerName =
    state.winner === "draw" ? "Draw" : state.winner ? state.agents[state.winner].name : null;

  return (
    <div className="flex min-h-[100dvh] flex-col bg-background">
      <div className="flex items-center justify-between gap-2 px-3 pt-[clamp(0.25rem,1vh,0.75rem)]">
        <Button variant="ghost" size="sm" className="shrink-0 gap-2" onClick={() => setConfigOpen(true)}>
          <SlidersHorizontal className="h-4 w-4" />
          <span className="hidden sm:inline">Configure</span>
        </Button>
        <TopicBanner topic={state.topic} />
        <Button variant="ghost" size="sm" className="shrink-0 gap-2" onClick={() => setDevOpen(true)}>
          <TerminalSquare className="h-4 w-4" />
          <span className="hidden sm:inline">Dev</span>
        </Button>
      </div>

      <div className="px-3 pt-[clamp(0.2rem,0.8vh,0.6rem)]">
        <HeaderRow state={state} />
      </div>

      <div className="px-[clamp(0.75rem,4vw,3rem)] pt-[clamp(0.25rem,1vh,0.9rem)]">
        <LeanIndicator state={state} />
      </div>

      <main className="flex min-h-0 flex-1 flex-col items-stretch justify-evenly gap-[clamp(0.4rem,1.5vh,1.5rem)] px-[clamp(0.75rem,3vw,2.5rem)] py-[clamp(0.25rem,0.8vh,0.9rem)] landscape:flex-row landscape:items-stretch landscape:justify-center">
        <AgentStage id="alpha" ctrl={ctrl} />
        <div className="hidden w-px bg-border landscape:block" />
        <AgentStage id="beta" ctrl={ctrl} />
      </main>

      {state.status === "complete" && winnerName ? (
        <div className="rise-in winner-sheen mx-3 mb-[clamp(0.2rem,0.8vh,0.6rem)] rounded-2xl border border-judge bg-judge-soft px-4 py-[clamp(0.35rem,1.2vh,1rem)] text-center">
          <Trophy className="mx-auto mb-1 h-[clamp(1rem,2.4vh,1.6rem)] w-[clamp(1rem,2.4vh,1.6rem)] text-judge" />
          <p className="text-[clamp(0.5rem,1vh,0.7rem)] tracking-[0.3em] text-muted-foreground uppercase">
            Verdict
          </p>
          <p className="text-[clamp(1rem,3vh,2rem)] font-bold text-judge">{winnerName} wins</p>
        </div>
      ) : null}

      {state.status === "intake" || state.status === "complete" ? (
        <div className="px-3 pb-[clamp(0.15rem,0.6vh,0.5rem)]">
          <IntakeBar
            onStart={ctrl.start}
            category={state.category}
            onCategoryChange={ctrl.setCategory}
            showTicker={state.status === "intake"}
          />
        </div>
      ) : null}

      <div className="px-3 pb-[clamp(0.15rem,0.5vh,0.4rem)]">
        <ControlBar ctrl={ctrl} />
      </div>

      <ResourceTicker hardware={state.hardware} />

      <Configurator open={configOpen} onOpenChange={setConfigOpen} ctrl={ctrl} />
      <DevConsole open={devOpen} onOpenChange={setDevOpen} state={state} />
    </div>
  );
}

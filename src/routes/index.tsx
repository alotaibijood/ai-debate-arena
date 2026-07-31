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

function AgentStage({ id, ctrl }: { id: AgentId; ctrl: DebateControllerProp }) {
  const { state } = ctrl;
  const active = state.activeAgent === id;
  const cfg = state.agents[id];
  return (
    <div className="flex flex-1 flex-col items-center justify-start gap-4">
      <AgentAvatar agent={id} emotion={state.emotions[id]} active={active} />
      <span
        className={
          "text-sm font-semibold tracking-[0.2em] uppercase " +
          (id === "alpha" ? "text-agent-a" : "text-agent-b")
        }
      >
        {cfg.name}
      </span>
      <div className="flex min-h-[9rem] w-full justify-center">
        {active && state.currentTurn ? (
          <SpeechBubble turn={state.currentTurn} revealedWords={state.revealedWords} side={id} />
        ) : null}
      </div>
    </div>
  );
}

type DebateControllerProp = ReturnType<typeof useDebate>;

function Arena() {
  const ctrl = useDebate();
  const { state } = ctrl;
  const [configOpen, setConfigOpen] = useState(false);
  const [devOpen, setDevOpen] = useState(false);

  const winnerName =
    state.winner === "draw" ? "Draw" : state.winner ? state.agents[state.winner].name : null;

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <div className="flex items-center justify-between px-4 pt-3">
        <Button variant="ghost" size="sm" className="gap-2" onClick={() => setConfigOpen(true)}>
          <SlidersHorizontal className="h-4 w-4" />
          <span className="hidden sm:inline">Configure</span>
        </Button>
        <TopicBanner topic={state.topic} />
        <Button variant="ghost" size="sm" className="gap-2" onClick={() => setDevOpen(true)}>
          <TerminalSquare className="h-4 w-4" />
          <span className="hidden sm:inline">Dev</span>
        </Button>
      </div>

      <div className="px-4 pt-3">
        <HeaderRow state={state} />
      </div>

      <div className="px-4 pt-4">
        <LeanIndicator state={state} />
      </div>

      <main className="flex flex-1 flex-col items-stretch justify-center gap-6 px-4 py-6 lg:flex-row lg:items-center lg:gap-10 lg:px-10">
        <AgentStage id="alpha" ctrl={ctrl} />
        <div className="hidden w-px bg-border lg:block" />
        <AgentStage id="beta" ctrl={ctrl} />
      </main>

      {state.status === "complete" && winnerName ? (
        <div className="rise-in mx-4 mb-4 rounded-2xl border border-judge bg-judge-soft p-5 text-center winner-sheen">
          <Trophy className="mx-auto mb-2 h-7 w-7 text-judge" />
          <p className="text-xs tracking-[0.3em] text-muted-foreground uppercase">Verdict</p>
          <p className="text-2xl font-bold text-judge sm:text-3xl">{winnerName} wins</p>
        </div>
      ) : null}

      {state.status === "intake" || state.status === "complete" ? (
        <div className="px-4 pb-3">
          <IntakeBar onStart={ctrl.start} />
        </div>
      ) : null}

      <div className="px-4 pb-2">
        <ControlBar ctrl={ctrl} />
      </div>

      <ResourceTicker telemetry={state.telemetry} />

      <Configurator open={configOpen} onOpenChange={setConfigOpen} ctrl={ctrl} />
      <DevConsole open={devOpen} onOpenChange={setDevOpen} state={state} />
    </div>
  );
}

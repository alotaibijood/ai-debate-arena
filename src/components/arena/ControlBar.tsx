import {
  Play,
  Pause,
  SkipForward,
  RotateCcw,
  Download,
  Volume2,
  VolumeX,
  Gavel,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { DebateController } from "@/debate/useDebate";
import { downloadTranscript } from "@/lib/transcript";

export function ControlBar({ ctrl }: { ctrl: DebateController }) {
  const { state, turns } = ctrl;
  const running = state.status !== "intake";

  return (
    <div className="flex flex-wrap items-center justify-center gap-1.5">
      <Button
        variant="ghost"
        size="sm"
        className="gap-1.5"
        disabled={!running}
        onClick={ctrl.togglePause}
      >
        {state.paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
        {state.paused ? "Resume" : "Pause"}
      </Button>
      <Button
        variant="ghost"
        size="sm"
        className="gap-1.5"
        disabled={!running || state.status === "complete"}
        onClick={ctrl.nextTurn}
      >
        <SkipForward className="h-4 w-4" />
        Next turn
      </Button>
      <Button
        variant="ghost"
        size="sm"
        className="gap-1.5"
        disabled={state.scores.length === 0}
        onClick={ctrl.rescore}
      >
        <Gavel className="h-4 w-4" />
        Re-score
      </Button>
      <Button variant="ghost" size="sm" className="gap-1.5" onClick={ctrl.reset}>
        <RotateCcw className="h-4 w-4" />
        Reset
      </Button>
      <Button
        variant="ghost"
        size="sm"
        className="gap-1.5"
        onClick={() => downloadTranscript(state, turns)}
      >
        <Download className="h-4 w-4" />
        Transcript
      </Button>
      <Button
        variant="ghost"
        size="sm"
        className={cn("gap-1.5", state.global.ttsEnabled && "text-judge")}
        onClick={() => ctrl.updateGlobal({ ttsEnabled: !state.global.ttsEnabled })}
      >
        {state.global.ttsEnabled ? (
          <Volume2 className="h-4 w-4" />
        ) : (
          <VolumeX className="h-4 w-4" />
        )}
        Voice {state.global.ttsEnabled ? "on" : "off"}
      </Button>
    </div>
  );
}
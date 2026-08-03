import { RefreshCw, Copy, Loader2, Trash2 } from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { TONE_PRESETS } from "@/debate/mockData";
import { CRITERIA, type AgentId, type ExecutionMode, type Stance } from "@/debate/types";
import type { DebateController } from "@/debate/useDebate";

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs tracking-widest text-muted-foreground uppercase">{label}</Label>
      {children}
    </div>
  );
}

function SliderRow({
  label,
  value,
  min,
  max,
  step,
  onChange,
  hint,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
  hint?: string;
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <Label className="text-xs tracking-widest text-muted-foreground uppercase">{label}</Label>
        <span className="font-mono text-xs">{hint ?? value}</span>
      </div>
      <Slider
        value={[value]}
        min={min}
        max={max}
        step={step}
        onValueChange={(v) => onChange(v[0]!)}
      />
    </div>
  );
}

function AgentTab({ id, ctrl }: { id: AgentId; ctrl: DebateController }) {
  const cfg = ctrl.state.agents[id];
  const live = ctrl.state.agentLive[id];
  const thinkLabels = ["Brief", "Balanced", "Deep"];
  return (
    <div className="space-y-5 pb-10">
      <Row label="Endpoint URL">
        <div className="flex gap-2">
          <Input
            value={cfg.endpoint}
            onChange={(e) => ctrl.updateAgent(id, { endpoint: e.target.value })}
            className="font-mono text-xs"
          />
          <Button variant="outline" size="icon" onClick={() => ctrl.copyEndpointToAll(id)} title="Copy to all endpoints">
            <Copy className="h-4 w-4" />
          </Button>
        </div>
      </Row>
      <Row label="Model">
        <div className="flex gap-2">
          <Input
            value={cfg.model}
            onChange={(e) => ctrl.updateAgent(id, { model: e.target.value })}
            className="font-mono text-xs"
          />
          <Button variant="outline" size="icon" onClick={() => ctrl.testConnection(id)} title="Test connection">
            {live.connection === "checking" ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <RefreshCw className="h-4 w-4" />
            )}
          </Button>
        </div>
        {live.testResult ? (
          <p className="font-mono text-[0.7rem] text-muted-foreground">{live.testResult}</p>
        ) : null}
      </Row>
      <Row label="Display name">
        <Input value={cfg.name} onChange={(e) => ctrl.updateAgent(id, { name: e.target.value })} />
      </Row>
      <Row label="Stance on the resolution">
        <Select
          value={cfg.stance}
          onValueChange={(v) => ctrl.updateAgent(id, { stance: v as Stance })}
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="for">For</SelectItem>
            <SelectItem value="against">Against</SelectItem>
          </SelectContent>
        </Select>
      </Row>
      <SliderRow
        label="Temperature"
        value={cfg.temperature}
        min={0}
        max={2}
        step={0.05}
        onChange={(v) => ctrl.updateAgent(id, { temperature: v })}
      />
      <SliderRow
        label="Top P"
        value={cfg.topP}
        min={0}
        max={1}
        step={0.01}
        onChange={(v) => ctrl.updateAgent(id, { topP: v })}
      />
      <SliderRow
        label="Thinking level"
        value={cfg.thinking}
        min={0}
        max={2}
        step={1}
        hint={thinkLabels[cfg.thinking] ?? "Balanced"}
        onChange={(v) => ctrl.updateAgent(id, { thinking: v })}
      />
      <Row label="Tone preset">
        <Select value={cfg.tonePreset} onValueChange={(v) => ctrl.setTonePreset(id, v)}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {Object.keys(TONE_PRESETS).map((k) => (
              <SelectItem key={k} value={k}>
                {k}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Row>
      <Row label="System prompt / persona">
        <Textarea
          rows={6}
          value={cfg.systemPrompt}
          onChange={(e) => ctrl.updateAgent(id, { systemPrompt: e.target.value })}
          className="text-xs"
        />
      </Row>
      <Row label="Voice ID">
        <Input
          value={cfg.voice}
          onChange={(e) => ctrl.updateAgent(id, { voice: e.target.value })}
          className="font-mono text-xs"
        />
      </Row>
    </div>
  );
}

function JudgeTab({ ctrl }: { ctrl: DebateController }) {
  const j = ctrl.state.judge;
  const live = ctrl.state.judgeLive;
  return (
    <div className="space-y-5 pb-10">
      <div className="flex items-center justify-between rounded-lg border border-border p-3">
        <Label className="text-xs tracking-widest text-muted-foreground uppercase">
          Judge enabled
        </Label>
        <Switch checked={j.enabled} onCheckedChange={(v) => ctrl.updateJudge({ enabled: v })} />
      </div>
      <Row label="Endpoint URL">
        <div className="flex gap-2">
          <Input
            value={j.endpoint}
            onChange={(e) => ctrl.updateJudge({ endpoint: e.target.value })}
            className="font-mono text-xs"
          />
          <Button variant="outline" size="icon" onClick={() => ctrl.copyEndpointToAll("judge")}>
            <Copy className="h-4 w-4" />
          </Button>
        </div>
      </Row>
      <Row label="Model">
        <div className="flex gap-2">
          <Input
            value={j.model}
            onChange={(e) => ctrl.updateJudge({ model: e.target.value })}
            className="font-mono text-xs"
          />
          <Button variant="outline" size="icon" onClick={() => ctrl.testConnection("judge")}>
            {live.connection === "checking" ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <RefreshCw className="h-4 w-4" />
            )}
          </Button>
        </div>
        {live.testResult ? (
          <p className="font-mono text-[0.7rem] text-muted-foreground">{live.testResult}</p>
        ) : null}
      </Row>

      <SliderRow
        label="Judge temperature"
        value={j.temperature}
        min={0}
        max={1}
        step={0.05}
        onChange={(v) => ctrl.updateJudge({ temperature: v })}
      />

      <div className="space-y-4 rounded-lg border border-border p-3">
        <p className="text-xs tracking-widest text-judge uppercase">Criteria weights (0 = drop)</p>
        {CRITERIA.map((c) => (
          <SliderRow
            key={c}
            label={c}
            value={j.weights[c]}
            min={0}
            max={3}
            step={0.25}
            hint={`${j.weights[c]}x`}
            onChange={(v) => ctrl.updateJudge({ weights: { ...j.weights, [c]: v } })}
          />
        ))}
      </div>

      <SliderRow
        label="Max score per criterion"
        value={j.maxScore}
        min={5}
        max={20}
        step={1}
        onChange={(v) => ctrl.updateJudge({ maxScore: v })}
      />
      <SliderRow
        label="Draw threshold"
        value={j.drawThreshold}
        min={0}
        max={5}
        step={0.5}
        onChange={(v) => ctrl.updateJudge({ drawThreshold: v })}
      />
      <Row label="Rubric / system prompt">
        <Textarea
          rows={5}
          value={j.rubric}
          onChange={(e) => ctrl.updateJudge({ rubric: e.target.value })}
          className="text-xs"
        />
      </Row>
      <Row label="House scoring rules">
        <Textarea
          rows={4}
          value={j.houseRules}
          onChange={(e) => ctrl.updateJudge({ houseRules: e.target.value })}
          className="text-xs"
        />
      </Row>
    </div>
  );
}

export function Configurator({
  open,
  onOpenChange,
  ctrl,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  ctrl: DebateController;
}) {
  const g = ctrl.state.global;
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="left" className="w-full overflow-y-auto bg-surface sm:max-w-md">
        <SheetHeader>
          <SheetTitle className="tracking-widest uppercase">Configurator</SheetTitle>
        </SheetHeader>
        <div className="space-y-6 px-4">
          <Tabs defaultValue="alpha">
            <TabsList className="w-full">
              <TabsTrigger value="alpha" className="flex-1">
                Alpha
              </TabsTrigger>
              <TabsTrigger value="beta" className="flex-1">
                Beta
              </TabsTrigger>
              <TabsTrigger value="judge" className="flex-1">
                Judge
              </TabsTrigger>
            </TabsList>
            <TabsContent value="alpha" className="mt-4">
              <AgentTab id="alpha" ctrl={ctrl} />
            </TabsContent>
            <TabsContent value="beta" className="mt-4">
              <AgentTab id="beta" ctrl={ctrl} />
            </TabsContent>
            <TabsContent value="judge" className="mt-4">
              <JudgeTab ctrl={ctrl} />
            </TabsContent>
          </Tabs>

          <div className="space-y-5 border-t border-border pt-5 pb-10">
            <p className="text-xs tracking-widest text-judge uppercase">Global</p>
            {g.ttsEndpoints.map((ep, i) => (
              <Row key={i} label={`TTS endpoint ${i + 1}`}>
                <div className="flex items-center gap-2">
                  <Input
                    value={ep}
                    className="font-mono text-xs"
                    onChange={(e) => {
                      const next = [...g.ttsEndpoints];
                      next[i] = e.target.value;
                      ctrl.updateGlobal({ ttsEndpoints: next });
                    }}
                  />
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Remove TTS endpoint ${i + 1}`}
                    className="shrink-0 text-muted-foreground hover:text-destructive"
                    onClick={() =>
                      ctrl.updateGlobal({
                        ttsEndpoints: g.ttsEndpoints.filter((_, idx) => idx !== i),
                      })
                    }
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </Row>
            ))}
            <Button
              variant="outline"
              size="sm"
              onClick={() => ctrl.updateGlobal({ ttsEndpoints: [...g.ttsEndpoints, ""] })}
            >
              Add TTS endpoint
            </Button>
            <Row label="Execution mode">
              <Select
                value={g.executionMode}
                onValueChange={(v) => ctrl.updateGlobal({ executionMode: v as ExecutionMode })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="auto">Auto — live if reachable</SelectItem>
                  <SelectItem value="live">Force live</SelectItem>
                  <SelectItem value="simulation">Force simulation</SelectItem>
                </SelectContent>
              </Select>
            </Row>
            <SliderRow
              label="Debate rounds"
              value={g.rounds}
              min={1}
              max={6}
              step={1}
              onChange={(v) => ctrl.updateGlobal({ rounds: v })}
            />
            <SliderRow
              label="Context window"
              value={g.contextWindow}
              min={4096}
              max={131072}
              step={4096}
              hint={`${Math.round(g.contextWindow / 1024)}k`}
              onChange={(v) => ctrl.updateGlobal({ contextWindow: v })}
            />
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
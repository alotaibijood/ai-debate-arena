import { cn } from "@/lib/utils";
import type { AgentId, EmotionalState, JudgeEmotionalState } from "@/debate/types";

/* ------------------------------------------------------------------ */
/* Expression maps                                                      */
/* ------------------------------------------------------------------ */

type Face = {
  /** eye vertical radius (10 = wide open, 2 = narrowed) */
  eyeRy: number;
  eyeRx: number;
  /** brow tilt in degrees, positive = angry/determined inward */
  brow: number;
  browOpacity: number;
  /** mouth path */
  mouth: string;
  glow: number;
};

const agentFaces: Record<EmotionalState, Face> = {
  idle: {
    eyeRy: 7,
    eyeRx: 7,
    brow: 0,
    browOpacity: 0,
    mouth: "M 42 74 Q 60 78 78 74",
    glow: 0.35,
  },
  listening: {
    eyeRy: 9,
    eyeRx: 8,
    brow: -6,
    browOpacity: 0.5,
    mouth: "M 44 74 Q 60 80 76 74",
    glow: 0.5,
  },
  speaking: {
    eyeRy: 8,
    eyeRx: 8,
    brow: -3,
    browOpacity: 0.4,
    mouth: "M 42 72 Q 60 88 78 72 Q 60 80 42 72",
    glow: 1,
  },
  pointed: {
    eyeRy: 4.5,
    eyeRx: 8.5,
    brow: 16,
    browOpacity: 1,
    mouth: "M 44 76 Q 60 68 76 76",
    glow: 1,
  },
  conceding: {
    eyeRy: 5,
    eyeRx: 6,
    brow: -14,
    browOpacity: 0.8,
    mouth: "M 44 78 Q 60 70 76 78",
    glow: 0.4,
  },
};

const judgeFaces: Record<JudgeEmotionalState, Face> = {
  idle: { eyeRy: 6, eyeRx: 6, brow: 0, browOpacity: 0, mouth: "M 46 76 L 74 76", glow: 0.3 },
  attentive: {
    eyeRy: 9,
    eyeRx: 8,
    brow: -8,
    browOpacity: 0.6,
    mouth: "M 46 76 L 74 76",
    glow: 0.55,
  },
  deliberating: {
    eyeRy: 3,
    eyeRx: 8,
    brow: 10,
    browOpacity: 0.9,
    mouth: "M 48 78 Q 60 72 72 78",
    glow: 1,
  },
  serious: {
    eyeRy: 5,
    eyeRx: 8,
    brow: 13,
    browOpacity: 1,
    mouth: "M 46 78 L 74 78",
    glow: 0.8,
  },
  pleased: {
    eyeRy: 7,
    eyeRx: 8,
    brow: -4,
    browOpacity: 0.5,
    mouth: "M 44 72 Q 60 86 76 72",
    glow: 1,
  },
};

/* ------------------------------------------------------------------ */
/* Agent robot                                                          */
/* ------------------------------------------------------------------ */

export function AgentAvatar({
  agent,
  emotion,
  active,
  className,
}: {
  agent: AgentId;
  emotion: EmotionalState;
  active: boolean;
  className?: string;
}) {
  const f = agentFaces[emotion];
  const accent = agent === "alpha" ? "var(--agent-a)" : "var(--agent-b)";
  const lean = agent === "alpha" ? 1 : -1;

  return (
    <svg
      viewBox="0 0 120 150"
      role="img"
      aria-label={`${agent === "alpha" ? "Agent Alpha" : "Agent Beta"} robot, ${emotion}`}
      className={cn("h-full w-full overflow-visible", active && "float-soft", className)}
      style={{ color: accent }}
    >
      {/* ambient halo */}
      <ellipse
        cx="60"
        cy="72"
        rx="52"
        ry="56"
        fill="currentColor"
        opacity={active ? 0.14 : 0.06}
        style={{ transition: "opacity 600ms" }}
      />

      {/* torso */}
      <path
        d="M 26 150 L 30 116 Q 32 104 44 102 L 76 102 Q 88 104 90 116 L 94 150 Z"
        fill="var(--surface)"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      {/* chest accent panel */}
      <rect x="50" y="112" width="20" height="14" rx="4" fill="currentColor" opacity="0.85" />
      <rect x="50" y="112" width="20" height="14" rx="4" fill="currentColor" opacity={f.glow * 0.6}>
        <animate
          attributeName="opacity"
          values={`${f.glow * 0.3};${f.glow};${f.glow * 0.3}`}
          dur="2.2s"
          repeatCount="indefinite"
        />
      </rect>
      {/* shoulder joints */}
      <circle cx="30" cy="112" r="7" fill="currentColor" opacity="0.5" />
      <circle cx="90" cy="112" r="7" fill="currentColor" opacity="0.5" />

      {/* neck */}
      <rect x="54" y="94" width="12" height="12" rx="3" fill="currentColor" opacity="0.45" />

      {/* head */}
      <g style={{ transition: "transform 600ms", transform: `rotate(${lean * (f.brow > 8 ? 2 : 0)}deg)`, transformOrigin: "60px 60px" }}>
        {/* antenna */}
        <line x1="60" y1="20" x2="60" y2="10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
        <circle cx="60" cy="7" r="4.5" fill="currentColor">
          <animate
            attributeName="opacity"
            values={`${0.35 + f.glow * 0.3};1;${0.35 + f.glow * 0.3}`}
            dur="1.8s"
            repeatCount="indefinite"
          />
        </circle>

        <rect
          x="20"
          y="20"
          width="80"
          height="76"
          rx="26"
          fill="var(--surface)"
          stroke="currentColor"
          strokeWidth="3"
        />
        {/* ear pods */}
        <rect x="12" y="48" width="9" height="22" rx="4.5" fill="currentColor" opacity="0.75" />
        <rect x="99" y="48" width="9" height="22" rx="4.5" fill="currentColor" opacity="0.75" />

        {/* face screen */}
        <rect x="29" y="31" width="62" height="54" rx="20" fill="currentColor" opacity="0.12" />

        {/* brows */}
        <g opacity={f.browOpacity} style={{ transition: "opacity 400ms" }}>
          <line
            x1="34"
            y1="44"
            x2="50"
            y2="44"
            stroke="currentColor"
            strokeWidth="3.5"
            strokeLinecap="round"
            style={{ transition: "transform 400ms", transform: `rotate(${f.brow}deg)`, transformOrigin: "42px 44px" }}
          />
          <line
            x1="70"
            y1="44"
            x2="86"
            y2="44"
            stroke="currentColor"
            strokeWidth="3.5"
            strokeLinecap="round"
            style={{ transition: "transform 400ms", transform: `rotate(${-f.brow}deg)`, transformOrigin: "78px 44px" }}
          />
        </g>

        {/* eyes */}
        {[42, 78].map((cx) => (
          <ellipse
            key={cx}
            cx={cx}
            cy="58"
            rx={f.eyeRx}
            ry={f.eyeRy}
            fill="currentColor"
            style={{ transition: "all 400ms" }}
          >
            <animate
              attributeName="ry"
              values={`${f.eyeRy};${f.eyeRy};0.8;${f.eyeRy}`}
              keyTimes="0;0.93;0.96;1"
              dur="5.2s"
              repeatCount="indefinite"
            />
          </ellipse>
        ))}

        {/* mouth */}
        <path
          d={f.mouth}
          fill="none"
          stroke="currentColor"
          strokeWidth="4"
          strokeLinecap="round"
          style={{ transition: "d 400ms" }}
        />
      </g>
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Judge robot — different silhouette, visible brain core               */
/* ------------------------------------------------------------------ */

export function JudgeAvatar({
  emotion,
  active,
  className,
}: {
  emotion: JudgeEmotionalState;
  active: boolean;
  className?: string;
}) {
  const f = judgeFaces[emotion];
  return (
    <svg
      viewBox="0 0 120 150"
      role="img"
      aria-label={`Judge robot, ${emotion}`}
      className={cn("h-full w-full overflow-visible", className)}
      style={{ color: "var(--judge)" }}
    >
      <ellipse cx="60" cy="76" rx="50" ry="58" fill="currentColor" opacity={active ? 0.16 : 0.06} />

      {/* wide, plinth-like base — distinct from the agents' shouldered torso */}
      <path
        d="M 18 150 L 26 118 Q 30 108 44 108 L 76 108 Q 90 108 94 118 L 102 150 Z"
        fill="var(--surface)"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <line x1="30" y1="132" x2="90" y2="132" stroke="currentColor" strokeWidth="2" opacity="0.4" />

      {/* chest core */}
      <circle cx="60" cy="120" r="9" fill="currentColor" opacity="0.25" />
      <circle cx="60" cy="120" r="5" fill="currentColor" className={active ? "brain-glow" : ""} />

      {/* collar */}
      <path d="M 44 108 L 60 100 L 76 108 Z" fill="currentColor" opacity="0.5" />

      {/* hexagonal head */}
      <path
        d="M 60 12 L 98 34 L 98 78 L 60 100 L 22 78 L 22 34 Z"
        fill="var(--surface)"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinejoin="round"
      />

      {/* glowing brain dome inside the upper head */}
      <path
        d="M 60 18 L 90 36 L 90 48 L 30 48 L 30 36 Z"
        fill="currentColor"
        opacity="0.14"
      />
      <g className={active ? "brain-glow" : ""} opacity={f.glow}>
        <path
          d="M 48 42 Q 46 30 56 29 Q 60 24 64 29 Q 74 30 72 42"
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <line x1="60" y1="27" x2="60" y2="42" stroke="currentColor" strokeWidth="2" opacity="0.7" />
        <circle cx="52" cy="35" r="2" fill="currentColor" />
        <circle cx="68" cy="35" r="2" fill="currentColor" />
      </g>

      {/* face screen */}
      <rect x="32" y="52" width="56" height="34" rx="12" fill="currentColor" opacity="0.12" />

      <g opacity={f.browOpacity} style={{ transition: "opacity 400ms" }}>
        <line
          x1="40"
          y1="61"
          x2="53"
          y2="61"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
          style={{ transition: "transform 400ms", transform: `rotate(${f.brow}deg)`, transformOrigin: "46px 61px" }}
        />
        <line
          x1="67"
          y1="61"
          x2="80"
          y2="61"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
          style={{ transition: "transform 400ms", transform: `rotate(${-f.brow}deg)`, transformOrigin: "74px 61px" }}
        />
      </g>

      {[46, 74].map((cx) => (
        <ellipse
          key={cx}
          cx={cx}
          cy="70"
          rx={f.eyeRx}
          ry={f.eyeRy}
          fill="currentColor"
          style={{ transition: "all 400ms" }}
        >
          <animate
            attributeName="ry"
            values={`${f.eyeRy};${f.eyeRy};0.8;${f.eyeRy}`}
            keyTimes="0;0.94;0.97;1"
            dur="6s"
            repeatCount="indefinite"
          />
        </ellipse>
      ))}

      <path
        d={f.mouth}
        fill="none"
        stroke="currentColor"
        strokeWidth="3.5"
        strokeLinecap="round"
        style={{ transition: "d 400ms" }}
      />
    </svg>
  );
}

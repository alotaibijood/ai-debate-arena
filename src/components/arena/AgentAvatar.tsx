import { cn } from "@/lib/utils";
import type { AgentId, EmotionalState, JudgeEmotionalState } from "@/debate/types";

/* ------------------------------------------------------------------ */
/* Expression maps — few, bold, generously spaced features             */
/* ------------------------------------------------------------------ */

type Face = {
  /** eye vertical radius (8 = wide open, 2 = narrowed) */
  eyeRy: number;
  eyeRx: number;
  /** left brow tilt in degrees, positive = inward/angry */
  brow: number;
  browOpacity: number;
  /** vertical brow offset */
  browDy: number;
  /** right brow tilt override (asymmetric expressions) */
  browRight?: number;
  /** right brow vertical offset override */
  browRightDy?: number;
  /** eye horizontal gaze shift */
  gazeDx?: number;
  /** whole-head tilt in degrees */
  tilt?: number;
  /** mouth path */
  mouth: string;
  /** filled mouth (open) */
  mouthFill?: boolean;
  glow: number;
};

const agentFaces: Record<EmotionalState, Face> = {
  idle: {
    eyeRy: 7,
    eyeRx: 7,
    brow: 0,
    browOpacity: 0,
    browDy: 0,
    mouth: "M 48 80 Q 60 84 72 80",
    glow: 0.3,
  },
  speaking: {
    eyeRy: 7.5,
    eyeRx: 7.5,
    brow: -4,
    browOpacity: 0.55,
    browDy: 0,
    mouth: "M 48 76 Q 60 92 72 76 Q 60 84 48 76",
    mouthFill: true,
    glow: 1,
  },
  happy: {
    eyeRy: 8,
    eyeRx: 8,
    brow: -8,
    browOpacity: 0.7,
    browDy: -3,
    mouth: "M 46 76 Q 60 92 74 76",
    glow: 0.9,
  },
  frustrated: {
    // understated: sharpened focus, not cartoon anger
    eyeRy: 5,
    eyeRx: 7.5,
    brow: 5,
    browOpacity: 0.7,
    browDy: 1,
    mouth: "M 50 82 L 70 82",
    glow: 0.7,
  },
  smug: {
    eyeRy: 3.5,
    eyeRx: 8,
    brow: -14,
    browOpacity: 0.9,
    browDy: -2,
    mouth: "M 46 82 Q 58 82 74 74",
    glow: 0.85,
  },
  draw: {
    // level, unresolved: flat brows, steady gaze, straight mouth
    eyeRy: 6.5,
    eyeRx: 7,
    brow: -2,
    browRight: 2,
    browOpacity: 0.5,
    browDy: -1,
    mouth: "M 49 82 L 71 82",
    glow: 0.5,
  },
  dejected: {
    eyeRy: 5.5,
    eyeRx: 6,
    brow: -18,
    browOpacity: 0.85,
    browDy: 3,
    mouth: "M 48 86 Q 60 76 72 86",
    glow: 0.25,
  },
};

const judgeFaces: Record<JudgeEmotionalState, Face> = {
  idle: {
    eyeRy: 6.5,
    eyeRx: 6.5,
    brow: 0,
    browOpacity: 0,
    browDy: 0,
    mouth: "M 50 84 L 70 84",
    glow: 0.3,
  },
  deliberating: {
    // calm concentration: one raised brow, softly narrowed averted gaze, head tilt
    eyeRy: 4.5,
    eyeRx: 7,
    brow: -10,
    browRight: 0,
    browDy: -4,
    browRightDy: 1,
    browOpacity: 0.8,
    gazeDx: 4,
    tilt: -5,
    mouth: "M 52 84 Q 61 82 69 84",
    glow: 1,
  },
  "delivering-verdict": {
    eyeRy: 6,
    eyeRx: 7.5,
    brow: -5,
    browOpacity: 0.6,
    browDy: -2,
    mouth: "M 50 82 Q 60 90 70 82",
    glow: 0.8,
  },
};

function Features({
  f,
  eyeCx,
  eyeCy,
  browY,
  strokeWidth,
  blinkDur,
}: {
  f: Face;
  eyeCx: [number, number];
  eyeCy: number;
  browY: number;
  strokeWidth: number;
  blinkDur: string;
}) {
  const [lx, rx] = eyeCx;
  const halfBrow = 8;
  const gaze = f.gazeDx ?? 0;
  const rightTilt = f.browRight ?? -f.brow;
  const rightDy = f.browRightDy ?? f.browDy;
  return (
    <>
      {/* brows */}
      <g opacity={f.browOpacity} style={{ transition: "opacity 400ms" }}>
        <line
          x1={lx - halfBrow}
          y1={browY}
          x2={lx + halfBrow}
          y2={browY}
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          style={{
            transition: "transform 400ms",
            transform: `translateY(${f.browDy}px) rotate(${f.brow}deg)`,
            transformOrigin: `${lx}px ${browY}px`,
          }}
        />
        <line
          x1={rx - halfBrow}
          y1={browY}
          x2={rx + halfBrow}
          y2={browY}
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          style={{
            transition: "transform 400ms",
            transform: `translateY(${rightDy}px) rotate(${rightTilt}deg)`,
            transformOrigin: `${rx}px ${browY}px`,
          }}
        />
      </g>

      {/* eyes */}
      {[lx, rx].map((cx) => (
        <ellipse
          key={cx}
          cx={cx + gaze}
          cy={eyeCy}
          rx={f.eyeRx}
          ry={f.eyeRy}
          fill="currentColor"
          style={{ transition: "all 400ms" }}
        >
          <animate
            attributeName="ry"
            values={`${f.eyeRy};${f.eyeRy};0.8;${f.eyeRy}`}
            keyTimes="0;0.94;0.97;1"
            dur={blinkDur}
            repeatCount="indefinite"
          />
        </ellipse>
      ))}

      {/* mouth */}
      <path
        d={f.mouth}
        fill={f.mouthFill ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth={strokeWidth + 0.5}
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{ transition: "d 400ms" }}
      />
    </>
  );
}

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
        cy="74"
        rx="52"
        ry="58"
        fill="currentColor"
        opacity={active ? 0.14 : 0.05}
        style={{ transition: "opacity 600ms" }}
      />

      {/* torso */}
      <path
        d="M 28 150 L 32 122 Q 34 112 46 110 L 74 110 Q 86 112 88 122 L 92 150 Z"
        fill="var(--surface)"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <rect x="51" y="120" width="18" height="12" rx="4" fill="currentColor" opacity="0.8">
        <animate
          attributeName="opacity"
          values={`${0.25 + f.glow * 0.2};${0.5 + f.glow * 0.5};${0.25 + f.glow * 0.2}`}
          dur="2.4s"
          repeatCount="indefinite"
        />
      </rect>

      {/* neck */}
      <rect x="55" y="102" width="10" height="10" rx="3" fill="currentColor" opacity="0.45" />

      {/* head */}
      <g>
        <line
          x1="60"
          y1="18"
          x2="60"
          y2="9"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <circle cx="60" cy="6" r="4" fill="currentColor" opacity={0.4 + f.glow * 0.6} />

        <rect
          x="20"
          y="18"
          width="80"
          height="86"
          rx="28"
          fill="var(--surface)"
          stroke="currentColor"
          strokeWidth="3"
        />

        <Features
          f={f}
          eyeCx={[43, 77]}
          eyeCy={58}
          browY={40}
          strokeWidth={4}
          blinkDur="5.4s"
        />
      </g>
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* Judge — different silhouette: round head, wide capped plinth body    */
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
      <ellipse cx="60" cy="78" rx="52" ry="58" fill="currentColor" opacity={active ? 0.16 : 0.05} />

      {/* wide angular plinth base — no shoulders, clearly not a debater */}
      <path
        d="M 16 150 L 30 118 L 90 118 L 104 150 Z"
        fill="var(--surface)"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <line x1="34" y1="136" x2="86" y2="136" stroke="currentColor" strokeWidth="2" opacity="0.35" />

      {/* neck column */}
      <rect x="54" y="106" width="12" height="14" rx="2" fill="currentColor" opacity="0.45" />

      {/* pentagonal head — rigid geometry signals the impartial third entity */}
      <g
        style={{
          transition: "transform 500ms",
          transform: `rotate(${f.tilt ?? 0}deg)`,
          transformOrigin: "60px 100px",
        }}
      >
        <path
          d="M 60 16 L 105 49 L 88 106 L 32 106 L 15 49 Z"
          fill="var(--judge)"
          stroke="currentColor"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
        <path
          d="M 60 26 L 97 53 L 83 99 L 37 99 L 23 53 Z"
          fill="none"
          stroke="var(--background)"
          strokeWidth="1.5"
          opacity="0.35"
          strokeLinejoin="round"
        />
        <g style={{ color: "var(--background)" }}>
          <Features
            f={f}
            eyeCx={[46, 74]}
            eyeCy={68}
            browY={52}
            strokeWidth={3.5}
            blinkDur="6.2s"
          />
        </g>
      </g>
    </svg>
  );
}

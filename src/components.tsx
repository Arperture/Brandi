import React from "react";
import { Easing, interpolate, interpolateColors, spring, useCurrentFrame } from "remotion";
import {
  CARD_RADIUS,
  CARD_SHADOW,
  CARD_SHADOW_LIT,
  CYAN,
  FOG,
  FONT,
  FPS,
  GHOST,
  MAGENTA,
  NAVY,
  PAPER,
  SECONDARY,
} from "./theme";
import { MARK_B, MARK_B_W, MARK_DOT, MARK_LOOP, MARK_LOOP_HOLE, MARK_LOOP_W } from "./world";

/* ---------------- helpers ---------------- */

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

export const ramp = (frame: number, from: number, to: number, easing = Easing.out(Easing.cubic)) =>
  interpolate(frame, [from, to], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing });

/** critically damped spring — settles fully, no overshoot */
export const settle = (frame: number, delay: number, durationInFrames = 18) =>
  spring({ frame: frame - delay, fps: FPS, config: { damping: 200, stiffness: 170, mass: 1 }, durationInFrames });

/** soft spring, overshoot under 3% */
export const pop = (frame: number, delay: number) =>
  frame < delay ? 0 : spring({ frame: frame - delay, fps: FPS, config: { damping: 17, stiffness: 160, mass: 0.9 } });

/** 200 ms "lit" pulse: 2% scale settle + deeper shadow */
export const pulse = (frame: number, at: number) =>
  interpolate(frame, [at - 3, at, at + 6], [0, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

export type LineSpec = { w: number };
export const greek = (n: number, seed = 1): LineSpec[] => {
  const out: LineSpec[] = [];
  let s = seed * 9301 + 49297;
  for (let i = 0; i < n; i++) {
    s = (s * 9301 + 49297) % 233280;
    out.push({ w: 0.52 + (s / 233280) * 0.46 });
  }
  return out;
};

/* ---------------- answer cards ---------------- */

/** Small unlit archive card (greeked Ghost text). Positioned by its centre. */
export const GhostCard: React.FC<{
  x: number;
  y: number;
  w: number;
  h: number;
  scale: number;
  lines: LineSpec[];
  opacity: number;
  blur: number;
}> = ({ x, y, w, h, scale, lines, opacity, blur }) => {
  const pad = h * 0.14;
  const lh = (h - pad * 2) / (lines.length * 1.9);
  return (
    <div
      style={{
        position: "absolute",
        left: x - w / 2,
        top: y - h / 2,
        width: w,
        height: h,
        borderRadius: CARD_RADIUS,
        background: PAPER,
        border: `1px solid ${FOG}`,
        boxShadow: CARD_SHADOW,
        opacity,
        filter: blur > 0.2 ? `blur(${blur}px)` : undefined,
        transform: `scale(${scale})`,
        padding: pad,
        boxSizing: "border-box",
        display: "flex",
        flexDirection: "column",
        gap: lh * 0.9,
      }}
    >
      {lines.map((ln, i) => (
        <div key={i} style={{ height: lh, width: `${ln.w * 100}%`, borderRadius: lh / 2, background: GHOST }} />
      ))}
    </div>
  );
};

/**
 * Hero answer card. `wipe` (0..1) is how far the thread has travelled across the card:
 * each greeked line darkens Ghost → Navy behind it; one line turns magenta (the citation).
 */
export const HeroCard: React.FC<{
  rect: { x: number; y: number; w: number; h: number };
  lines: LineSpec[];
  wipe: number;
  magentaIndex: number;
  pulse: number;
}> = ({ rect, lines, wipe, magentaIndex, pulse: p }) => {
  const pad = 46;
  const lh = 18;
  const gap = (rect.h - pad * 2 - lines.length * lh) / (lines.length - 1);
  return (
    <div
      style={{
        position: "absolute",
        left: rect.x - rect.w / 2,
        top: rect.y - rect.h / 2,
        width: rect.w,
        height: rect.h,
        borderRadius: CARD_RADIUS,
        background: PAPER,
        border: `1px solid ${FOG}`,
        boxShadow: p > 0.01 || wipe >= 1 ? CARD_SHADOW_LIT : CARD_SHADOW,
        transform: `scale(${1 + 0.02 * p})`,
        padding: pad,
        boxSizing: "border-box",
        display: "flex",
        flexDirection: "column",
        gap,
      }}
    >
      {lines.map((ln, i) => (
        <div
          key={i}
          style={{ height: lh, width: `${ln.w * 100}%`, borderRadius: lh / 2, background: GHOST, overflow: "hidden" }}
        >
          <div
            style={{
              height: "100%",
              width: `${clamp01(wipe / ln.w) * 100}%`,
              borderRadius: lh / 2,
              background: i === magentaIndex ? MAGENTA : NAVY,
            }}
          />
        </div>
      ))}
    </div>
  );
};

/* ---------------- type ---------------- */

/** Headline: rises 24px over 220 ms with a 12-frame opacity ramp; exits by a cut. One accent word. */
export const Headline: React.FC<{
  text: string;
  accent: string;
  at: number;
  y: number;
  size?: number;
  secondary?: string;
  secondaryAt?: number;
}> = ({ text, accent, at, y, size = 68, secondary, secondaryAt }) => {
  const frame = useCurrentFrame();
  if (frame < at) return null;
  const rise = ramp(frame, at, at + 7);
  const fade = ramp(frame, at, at + 12, Easing.linear);
  const idx = text.indexOf(accent);
  const sAt = secondaryAt ?? at + 8;
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: y, textAlign: "center", fontFamily: FONT }}>
      <div
        style={{
          fontSize: size,
          fontWeight: 800,
          color: NAVY,
          letterSpacing: "-0.012em",
          lineHeight: 1.1,
          opacity: fade,
          transform: `translateY(${(1 - rise) * 24}px)`,
        }}
      >
        {text.slice(0, idx)}
        <span style={{ color: MAGENTA }}>{accent}</span>
        {text.slice(idx + accent.length)}
      </div>
      {secondary && frame >= sAt ? (
        <div
          style={{
            marginTop: size * 0.22,
            fontSize: size * 0.4,
            fontWeight: 400,
            color: SECONDARY,
            letterSpacing: "0.01em",
            opacity: ramp(frame, sAt, sAt + 12, Easing.linear),
            transform: `translateY(${(1 - ramp(frame, sAt, sAt + 7)) * 24}px)`,
          }}
        >
          {secondary}
        </div>
      ) : null}
    </div>
  );
};

/* ---------------- the brandi mark ---------------- */

/**
 * The b: a heavy navy stroke (stem → bowl), the magenta loop at the top, a cyan dot in the bowl.
 * loopW 0..1 swells the loop from thread weight to full weight; bDraw 0..1 draws the navy stroke
 * down from the loop; dot / hole are spring scales. `k` is the on-screen scale.
 */
export const Mark: React.FC<{
  x: number;
  y: number;
  k: number;
  loopW?: number;
  bDraw?: number;
  dot?: number;
  hole?: number;
  holeColor?: string;
}> = ({ x, y, k, loopW = 1, bDraw = 1, dot = 1, hole = 1, holeColor = PAPER }) => (
  <svg
    width={780}
    height={900}
    viewBox="0 0 780 900"
    style={{ position: "absolute", left: x, top: y, overflow: "visible", transformOrigin: "0 0", transform: `scale(${k})` }}
  >
    <path
      d={MARK_LOOP}
      fill="none"
      stroke={MAGENTA}
      strokeWidth={3 / k + (MARK_LOOP_W - 3 / k) * clamp01(loopW)}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    {hole > 0 ? <circle cx={MARK_LOOP_HOLE.x} cy={MARK_LOOP_HOLE.y} r={MARK_LOOP_HOLE.r * hole} fill={holeColor} /> : null}
    {bDraw > 0 ? (
      <path
        d={MARK_B}
        pathLength={1}
        fill="none"
        stroke={NAVY}
        strokeWidth={MARK_B_W}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray={`${clamp01(bDraw)} 2`}
      />
    ) : null}
    {dot > 0 ? (
      <g transform={`translate(${MARK_DOT.x} ${MARK_DOT.y}) scale(${dot})`}>
        <circle r={MARK_DOT.r} fill={CYAN} />
        <circle r={MARK_DOT.hole} fill={holeColor} />
      </g>
    ) : null}
  </svg>
);

export const mixBg = (t: number, a: string, b: string) => interpolateColors(clamp01(t), [0, 1], [a, b]);

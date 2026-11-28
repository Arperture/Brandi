import React, { useMemo } from "react";
import { AbsoluteFill, Audio, Easing, interpolate, staticFile, useCurrentFrame } from "remotion";
import { GhostCard, HeroCard, Headline, Mark, clamp01, greek, mixBg, pop, pulse, ramp, settle } from "./components";
import { CARD_RADIUS, CARD_SHADOW, CARD_SHADOW_LIT, CYAN, FOG, FONT, GHOST, GROUND, H, MAGENTA, NAVY, PAPER, SECONDARY, W } from "./theme";
import {
  CARD1,
  CARD2,
  F,
  FINAL_CAM,
  MARK_BOX,
  MARK_CENTER,
  MARK_K,
  PANEL,
  RING_R,
  STACK,
  THREAD_D,
  THREAD_LEN,
  cameraAt,
  diveCross,
  lenAt,
  pointAt,
  riseCross,
  stackY,
  threadU,
} from "./world";

type Cam = { x: number; y: number; s: number };

/* ------------------------------------------------------------------ */
/* the archive: dozens of unlit answer cards drifting at depth         */
/* ------------------------------------------------------------------ */

type ArchiveCard = { x: number; y: number; w: number; h: number; d: number; seed: number; phase: number; n: number };

const makeArchive = (count: number): ArchiveCard[] => {
  let s = 20260907;
  const rnd = () => {
    s = (s * 1103515245 + 12345) % 2147483648;
    return s / 2147483648;
  };
  const out: ArchiveCard[] = [];
  for (let i = 0; i < count; i++) {
    const d = 0.2 + Math.pow(rnd(), 1.4) * 0.44; // 1 = the hero plane; most cards sit far back
    const w = 420 + rnd() * 260;
    out.push({
      x: -9000 + rnd() * 26000,
      y: -5200 + rnd() * 9000,
      w,
      h: w * (0.56 + rnd() * 0.16),
      d,
      seed: i + 1,
      phase: rnd() * Math.PI * 2,
      n: 3 + Math.floor(rnd() * 3),
    });
  }
  return out.sort((a, b) => a.d - b.d);
};

const Archive: React.FC<{ cam: Cam; frame: number; opacity: number }> = ({ cam, frame, opacity }) => {
  const cards = useMemo(() => makeArchive(560), []);
  if (opacity <= 0.001) return null;
  return (
    <AbsoluteFill style={{ opacity }}>
      {cards.map((c, i) => {
        const sc = cam.s * c.d;
        const drift = Math.sin(frame / 80 + c.phase) * 26;
        const sx = W / 2 + (c.x + drift * 0.5 - cam.x) * sc;
        const sy = H / 2 + (c.y + drift - cam.y) * sc;
        if (sx < -c.w * sc || sx > W + c.w * sc || sy < -c.h * sc || sy > H + c.h * sc) return null;
        return (
          <GhostCard
            key={i}
            x={sx}
            y={sy}
            w={c.w}
            h={c.h}
            scale={sc}
            lines={greek(c.n, c.seed)}
            opacity={0.3 + c.d * 0.9}
            blur={c.d < 0.42 ? (0.42 - c.d) * 10 : 0}
          />
        );
      })}
    </AbsoluteFill>
  );
};

/** bright cyclorama: Paper with a barely-there Ground floor */
const Studio: React.FC = () => (
  <AbsoluteFill style={{ background: `linear-gradient(180deg, ${PAPER} 0%, ${PAPER} 60%, ${GROUND} 100%)` }} />
);
/** the floor swallows distant cards so type always sits on clean paper */
const Floor: React.FC = () => (
  <AbsoluteFill
    style={{
      background: `linear-gradient(180deg, rgba(255,255,255,0) 56%, rgba(255,255,255,0.95) 72%, #FAFBFD 86%, ${GROUND} 100%)`,
    }}
  />
);

/* ------------------------------------------------------------------ */
/* world elements                                                      */
/* ------------------------------------------------------------------ */

const World: React.FC<{ cam: Cam; children: React.ReactNode }> = ({ cam, children }) => (
  <AbsoluteFill
    style={{
      transformOrigin: "0 0",
      transform: `translate(${W / 2 - cam.s * cam.x}px, ${H / 2 - cam.s * cam.y}px) scale(${cam.s})`,
    }}
  >
    {children}
  </AbsoluteFill>
);

const Thread: React.FC<{ cam: Cam; head: number; tail: number; showHead: boolean }> = ({ cam, head, tail, showHead }) => {
  if (head <= tail) return null;
  const hp = pointAt(head);
  const dash = { strokeDasharray: `${head - tail} ${THREAD_LEN + 10}`, strokeDashoffset: -tail };
  const w = 3 / cam.s; // always 3px on screen
  return (
    <svg width={10} height={10} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
      {/* 2px soft edge, same flat colour — no glow */}
      <path d={THREAD_D} fill="none" stroke={MAGENTA} strokeOpacity={0.25} strokeWidth={w + 2 / cam.s} strokeLinecap="round" {...dash} />
      <path d={THREAD_D} fill="none" stroke={MAGENTA} strokeWidth={w} strokeLinecap="round" {...dash} />
      {showHead ? <circle cx={hp.x} cy={hp.y} r={5.5 / cam.s} fill={MAGENTA} /> : null}
    </svg>
  );
};

const Ring: React.FC<{ frame: number }> = ({ frame }) => {
  const c = 2 * Math.PI * RING_R;
  const draw = ramp(frame, 112, 148, Easing.inOut(Easing.cubic));
  return (
    <svg width={10} height={10} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
      <circle cx={CARD2.x} cy={CARD2.y} r={RING_R} fill="none" stroke={FOG} strokeWidth={3} opacity={ramp(frame, 106, 114, Easing.linear)} />
      {draw > 0 ? (
        <circle
          cx={CARD2.x}
          cy={CARD2.y}
          r={RING_R}
          fill="none"
          stroke={CYAN}
          strokeWidth={7}
          strokeLinecap="round"
          strokeDasharray={`${c * draw} ${c}`}
          transform={`rotate(-90 ${CARD2.x} ${CARD2.y})`}
        />
      ) : null}
    </svg>
  );
};

/* ---- dashboard: three lit cards snap together on a Ground panel ---- */

const Bar: React.FC<{ w: number; h?: number; color?: string }> = ({ w, h = 14, color = GHOST }) => (
  <div style={{ width: w, height: h, borderRadius: h / 2, background: color }} />
);

const Dashboard: React.FC<{ frame: number }> = ({ frame }) => {
  const left = PANEL.x - PANEL.w / 2;
  const top = PANEL.y - PANEL.h / 2;
  const tile = (at: number, ox: number, oy: number): React.CSSProperties => {
    const s = settle(frame, at, 14);
    const landed = pulse(frame, at + 11);
    return {
      position: "absolute",
      background: PAPER,
      border: `1px solid ${FOG}`,
      borderRadius: CARD_RADIUS,
      boxShadow: landed > 0.01 ? CARD_SHADOW_LIT : CARD_SHADOW,
      padding: 30,
      boxSizing: "border-box",
      opacity: ramp(frame, at, at + 5, Easing.linear),
      transform: `translate(${(1 - s) * ox}px, ${(1 - s) * oy}px) scale(${1 + 0.02 * landed})`,
    };
  };
  const bar = ramp(frame, 176, 200, Easing.out(Easing.cubic));
  const ring = ramp(frame, 178, 202, Easing.out(Easing.cubic));
  const chart = ramp(frame, 180, 206, Easing.out(Easing.cubic));
  const r = 62;
  const c = 2 * Math.PI * r;
  const pts = [18, 30, 22, 40, 34, 52, 44, 60, 50, 70, 62, 78, 72].map((v, i) => `${i === 0 ? "M" : "L"} ${i * 72} ${118 - v * 1.3}`).join(" ");
  const panelIn = settle(frame, 158, 16);
  return (
    <div style={{ position: "absolute", left, top, width: PANEL.w, height: PANEL.h }}>
      <div
        style={{
          position: "absolute",
          inset: 0,
          borderRadius: 34,
          background: GROUND,
          border: `1px solid ${FOG}`,
          boxShadow: "0 28px 56px rgba(45,73,100,0.10)",
          opacity: ramp(frame, 158, 166, Easing.linear),
          transform: `scale(${0.96 + 0.04 * panelIn})`,
        }}
      />
      {/* AI Share of Voice */}
      <div style={{ ...tile(162, -420, 60), left: 40, top: 40, width: 460, height: 250 }}>
        <div style={{ fontFamily: FONT, fontWeight: 700, fontSize: 26, color: NAVY }}>AI Share of Voice</div>
        <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: 84, color: NAVY, lineHeight: 1.12, marginTop: 6 }}>
          {Math.round(bar * 72)}%
        </div>
        <div style={{ marginTop: 14, height: 20, borderRadius: 10, background: FOG, overflow: "hidden" }}>
          <div style={{ width: `${bar * 72}%`, height: "100%", background: MAGENTA, borderRadius: 10 }} />
        </div>
      </div>
      {/* data ring */}
      <div style={{ ...tile(166, -520, -40), left: 540, top: 40, width: 460, height: 250 }}>
        <Bar w={190} />
        <div style={{ marginTop: 14 }}>
          <Bar w={120} h={10} />
        </div>
        <svg width={170} height={170} style={{ position: "absolute", right: 44, top: 40 }}>
          <circle cx={85} cy={85} r={r} fill="none" stroke={FOG} strokeWidth={16} />
          <circle
            cx={85}
            cy={85}
            r={r}
            fill="none"
            stroke={CYAN}
            strokeWidth={16}
            strokeLinecap="round"
            strokeDasharray={`${c * 0.72 * ring} ${c}`}
            transform="rotate(-90 85 85)"
          />
        </svg>
      </div>
      {/* sentiment line chart */}
      <div style={{ ...tile(170, -300, 160), left: 40, top: 330, width: 960, height: 270 }}>
        <Bar w={230} />
        <svg width={880} height={150} style={{ position: "absolute", left: 40, top: 86, overflow: "visible" }}>
          {[0, 1, 2].map((i) => (
            <line key={i} x1={0} x2={864} y1={20 + i * 48} y2={20 + i * 48} stroke={GHOST} strokeWidth={1.5} />
          ))}
          <path d={pts} pathLength={1} fill="none" stroke={CYAN} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={`${chart} 2`} />
        </svg>
      </div>
    </div>
  );
};

/* ---- the relay stack ---- */

const JITTER = [
  { x: -44, r: -1.2 },
  { x: 36, r: 0.9 },
  { x: -22, r: -0.6 },
  { x: 42, r: 1.1 },
  { x: -32, r: -0.8 },
];
const W1 = [0.62, 0.78, 0.7, 0.82, 0.66];
const W2 = [0.44, 0.56, 0.5, 0.6, 0.48];

const Stack: React.FC<{ frame: number }> = ({ frame }) => (
  <>
    {JITTER.map((j, i) => {
      const at = diveCross(i);
      const lit = ramp(frame, at, at + 6, Easing.out(Easing.quad));
      const align = settle(frame, riseCross(i), 16);
      const p = pulse(frame, at + 3) + pulse(frame, riseCross(i) + 12) * 0.6;
      const col = mixBg(lit, GHOST, NAVY);
      return (
        <div
          key={i}
          style={{
            position: "absolute",
            left: STACK.x - STACK.w / 2 + j.x * (1 - align),
            top: stackY(i) - STACK.h / 2,
            width: STACK.w,
            height: STACK.h,
            borderRadius: 16,
            background: PAPER,
            border: `1px solid ${FOG}`,
            boxShadow: lit > 0.3 ? CARD_SHADOW_LIT : CARD_SHADOW,
            display: "flex",
            alignItems: "center",
            gap: 22,
            padding: "0 26px",
            boxSizing: "border-box",
            transform: `rotate(${j.r * (1 - align)}deg) scale(${1 + 0.02 * p})`,
          }}
        >
          <div style={{ width: 34, height: 34, borderRadius: i % 2 ? 17 : 9, background: col, flexShrink: 0 }} />
          <div style={{ display: "flex", flexDirection: "column", gap: 10, flex: 1 }}>
            <div style={{ height: 13, width: `${W1[i] * 100}%`, borderRadius: 7, background: col }} />
            <div style={{ height: 13, width: `${W2[i] * 100}%`, borderRadius: 7, background: col }} />
          </div>
        </div>
      );
    })}
  </>
);

/* ------------------------------------------------------------------ */
/* lockup (screen space — the camera has settled on the mark)          */
/* ------------------------------------------------------------------ */

const LOCK_K = 0.34;
const WORD_SIZE = 204;
const BASELINE = 548;
const ROW_LEFT = 546;
const MARK_GAP = 46;
const LETTERS = ["b", "r", "a", "n", "d", "ı"]; // dotless i — its dot is the magenta one

const Lockup: React.FC<{ frame: number }> = ({ frame }) => {
  if (frame < F.coilEnd) return null;
  // the loop swells from thread weight; the navy stroke draws down out of it; cyan dot pops
  const loopW = ramp(frame, F.coilEnd, F.coilEnd + 8);
  const hole = pop(frame, F.coilEnd + 6);
  const bDraw = ramp(frame, F.coilEnd + 3, F.coilEnd + 17, Easing.inOut(Easing.cubic));
  const dot = pop(frame, F.coilEnd + 16);

  const move = settle(frame, F.lockup, 18);
  const k = interpolate(move, [0, 1], [MARK_K, LOCK_K]);
  const mx = interpolate(move, [0, 1], [W / 2 - MARK_CENTER.x * MARK_K, ROW_LEFT - MARK_BOX.left * LOCK_K]);
  const my = interpolate(move, [0, 1], [H / 2 - MARK_CENTER.y * MARK_K, BASELINE + 4 - MARK_BOX.bottom * LOCK_K]);
  const slabO = ramp(frame, F.lockup, F.lockup + 10, Easing.linear);
  const wordLeft = ROW_LEFT + (MARK_BOX.right - MARK_BOX.left) * LOCK_K + MARK_GAP;
  const letterAt = (i: number) => F.lockup + 6 + i * 2; // 60 ms apart
  const dotAt = letterAt(5) + 6; // lands last
  const secAt = 398;
  const chipAt = 406;

  return (
    <AbsoluteFill>
      <div
        style={{
          position: "absolute",
          left: W / 2 - 600,
          top: 226,
          width: 1200,
          height: 628,
          borderRadius: 44,
          background: GROUND,
          border: `1px solid ${FOG}`,
          boxShadow: "0 32px 64px rgba(45,73,100,0.12)",
          opacity: slabO,
          transform: `scale(${0.97 + 0.03 * settle(frame, F.lockup, 16)})`,
        }}
      />
      <Mark x={mx} y={my} k={k} loopW={loopW} bDraw={bDraw} dot={dot} hole={hole} holeColor={mixBg(slabO, PAPER, GROUND)} />
      <div
        style={{
          position: "absolute",
          left: wordLeft,
          top: BASELINE - WORD_SIZE * 0.829,
          fontFamily: FONT,
          fontWeight: 900,
          fontSize: WORD_SIZE,
          color: NAVY,
          letterSpacing: "-0.035em",
          lineHeight: 1,
          whiteSpace: "nowrap",
          display: "flex",
        }}
      >
        {LETTERS.map((ch, i) => {
          const at = letterAt(i);
          return (
            <span
              key={i}
              style={{
                position: "relative",
                display: "inline-block",
                opacity: ramp(frame, at, at + 5, Easing.linear),
                transform: `translateX(${(1 - ramp(frame, at, at + 9)) * -46}px)`,
              }}
            >
              {ch}
              {i === 5 ? (
                <span
                  style={{
                    position: "absolute",
                    left: "50%",
                    top: "0.165em",
                    width: "0.2em",
                    height: "0.2em",
                    marginLeft: "-0.136em", // centre over the stem (letter-spacing is trailing)
                    marginTop: "-0.1em",
                    borderRadius: "50%",
                    background: MAGENTA,
                    transform: `translateY(${(1 - pop(frame, dotAt)) * -30}px) scale(${pop(frame, dotAt)})`,
                  }}
                />
              ) : null}
            </span>
          );
        })}
      </div>
      {frame >= secAt ? (
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: 622,
            textAlign: "center",
            fontFamily: FONT,
            fontWeight: 400,
            fontSize: 32,
            letterSpacing: "0.01em",
            color: SECONDARY,
            opacity: ramp(frame, secAt, secAt + 12, Easing.linear),
            transform: `translateY(${(1 - ramp(frame, secAt, secAt + 7)) * 24}px)`,
          }}
        >
          AI Visibility · Generative Engine Optimization
        </div>
      ) : null}
      <div
        style={{
          position: "absolute",
          left: W / 2,
          top: 748,
          transform: `translate(-50%, -50%) scale(${pop(frame, chipAt)})`,
          opacity: ramp(frame, chipAt, chipAt + 4, Easing.linear),
          background: MAGENTA,
          color: PAPER,
          fontFamily: FONT,
          fontWeight: 800,
          fontSize: 34,
          padding: "20px 52px",
          borderRadius: 999,
          whiteSpace: "nowrap",
        }}
      >
        Run a GEO Scan
      </div>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ */
/* the film                                                            */
/* ------------------------------------------------------------------ */

export const Film: React.FC = () => {
  const frame = useCurrentFrame();
  const cam = cameraAt(frame);
  const u = threadU(frame);
  const head = lenAt(u);
  const hp = pointAt(head);
  // once the loop closes, the thread spools into it: the loop IS the thread
  const tail = ramp(frame, F.coilEnd, F.lockup + 2, Easing.inOut(Easing.cubic)) * lenAt(11);

  const lines1 = useMemo(() => greek(8, 11), []);
  const lines2 = useMemo(() => greek(8, 5), []);
  const wipe = (r: { x: number; w: number }) => clamp01((hp.x - (r.x - r.w / 2 + 46)) / (r.w - 92));

  // every lit card fades to 20% and recedes, then clears for the lockup
  const recede = ramp(frame, F.recede, F.recede + 20, Easing.inOut(Easing.cubic));
  const clear = ramp(frame, F.lockup - 6, F.lockup + 8, Easing.linear);
  const cards = (1 - 0.8 * recede) * (1 - clear);
  const archive = (frame < 100 ? 1 : 0.85) * (1 - 0.75 * recede) * (1 - clear);

  return (
    <AbsoluteFill style={{ background: PAPER }}>
      <Studio />
      <Archive cam={cam} frame={frame} opacity={archive} />
      <Floor />
      <World cam={cam}>
        {cards > 0.001 ? (
          <div style={{ opacity: cards, transformOrigin: `${STACK.x}px ${stackY(2)}px`, transform: `scale(${1 - 0.06 * recede})` }}>
            <Ring frame={frame} />
            <HeroCard rect={CARD1} lines={lines1} wipe={frame < F.card1In ? 0 : wipe(CARD1)} magentaIndex={3} pulse={pulse(frame, F.card1Out - 2)} />
            <HeroCard rect={CARD2} lines={lines2} wipe={frame < F.card2In ? 0 : wipe(CARD2)} magentaIndex={4} pulse={pulse(frame, F.card2Out - 2)} />
            {frame >= 156 ? <Dashboard frame={frame} /> : null}
            <Stack frame={frame} />
          </div>
        ) : null}
        <Thread cam={cam} head={head} tail={tail} showHead={frame >= F.enter && frame < F.coilEnd} />
      </World>
      <Lockup frame={frame} />

      {frame < 48 ? <Headline text="AI is answering for you." accent="answering" at={6} y={872} /> : null}
      {frame >= 48 && frame < 102 ? <Headline text="Nobody sees the answer." accent="Nobody" at={48} y={872} /> : null}
      {frame >= 102 && frame < 156 ? (
        <Headline text="Track your AI Share of Voice." accent="Share of Voice" at={102} y={856} secondary="Brand inclusion · Citation frequency" />
      ) : null}
      {frame >= 156 && frame < 210 ? (
        <Headline text="See how models describe you." accent="describe" at={156} y={856} secondary="Sentiment Hub" />
      ) : null}
      {frame >= 210 && frame < F.recede ? (
        <>
          <Headline text="Write for people." accent="people" at={210} y={790} />
          <Headline text="Structure for AI." accent="AI" at={264} y={872} />
        </>
      ) : null}

      <AbsoluteFill style={{ background: PAPER, opacity: ramp(frame, F.fade, F.fade + 6, Easing.linear) }} />
      <Audio src={staticFile("audio/music.wav")} volume={0.9} />
      <Audio src={staticFile("audio/sfx.wav")} volume={1.25} />
    </AbsoluteFill>
  );
};

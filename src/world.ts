import { Easing, interpolate } from "remotion";
import { getLength, getPointAtLength } from "@remotion/paths";

/**
 * One continuous world. Every element lives in world coordinates, a single camera moves
 * through it, and the signal thread is ONE unbroken path from the first frame to the mark.
 */

export const CARD1 = { x: 0, y: 0, w: 560, h: 380 };
export const CARD2 = { x: 1900, y: -200, w: 600, h: 400 };
export const RING_R = 300;
export const PANEL = { x: 4300, y: -150, w: 1040, h: 640 };
export const STACK = { x: 5700, top: -150, w: 640, h: 84, gap: 26, n: 5 };
export const stackY = (i: number) => STACK.top + i * (STACK.h + STACK.gap) + STACK.h / 2;

/* ---- the b mark (local units; traced from the reference lockup) ---- */
export const MARK_LOOP = "M 330 185 C 400 165, 520 175, 520 290 C 520 345, 495 385, 455 410";
export const MARK_B =
  "M 147 165 L 147 560 C 147 690, 240 737, 356 737 C 480 737, 565 690, 565 590 C 565 500, 490 445, 380 438";
export const MARK_LOOP_W = 120;
export const MARK_B_W = 125;
export const MARK_LOOP_HOLE = { x: 330, y: 185, r: 28 };
export const MARK_DOT = { x: 340, y: 435, r: 80, hole: 30 };
export const MARK_CENTER = { x: 356, y: 450 }; // visual centre in local units
export const MARK_BOX = { left: 85, right: 628, top: 100, bottom: 800 };

/** Mark while it forms: centred on the final camera position. */
export const MARK_K = 0.5;
export const FINAL_CAM = { x: 7500, y: 60, s: 1 };
const MO = { x: FINAL_CAM.x - MARK_CENTER.x * MARK_K, y: FINAL_CAM.y - MARK_CENTER.y * MARK_K };
const mw = (x: number, y: number) => `${MO.x + x * MARK_K} ${MO.y + y * MARK_K}`;

/* ---- the thread: 12 chained segments ---- */
const START = "M -1800 1000";
const SEGS = [
  /* 0 enter from bottom-left   */ "C -1250 980, -640 560, -300 200",
  /* 1 slow pass through card 1 */ "C -130 20, 110 -30, 300 -205",
  /* 2 whip to card 2           */ "C 520 -410, 1150 140, 1600 -120",
  /* 3 slow pass through card 2 */ "C 1800 -235, 2000 -170, 2200 -280",
  /* 4 travel to the dashboard  */ "C 2600 -500, 2900 -40, 3300 -300 C 3500 -430, 3640 -500, 3780 -500",
  /* 5 along its top edge       */ "L 4820 -500",
  /* 6 over to the stack        */ "C 5300 -500, 5655 -520, 5655 -200",
  /* 7 dive                     */ "L 5655 395",
  /* 8 turn                     */ "C 5655 455, 5745 455, 5745 395",
  /* 9 rise                     */ "L 5745 -170",
  /* 10 run to frame centre     */ `C 5745 -430, 7100 40, ${mw(330, 185)}`,
  /* 11 coil: the loop of the b */ `C ${mw(400, 165)}, ${mw(520, 175)}, ${mw(520, 290)} C ${mw(520, 345)}, ${mw(495, 385)}, ${mw(455, 410)}`,
];
export const THREAD_D = [START, ...SEGS].join(" ");

const CUM: number[] = [0];
{
  let d = START;
  for (const s of SEGS) {
    d += " " + s;
    CUM.push(getLength(d));
  }
}
export const THREAD_LEN = CUM[CUM.length - 1];
/** length along the thread at segment position u (2.5 = halfway through segment 2) */
export const lenAt = (u: number) => {
  const c = Math.min(SEGS.length, Math.max(0, u));
  const i = Math.min(SEGS.length - 1, Math.floor(c));
  return CUM[i] + (c - i) * (CUM[i + 1] - CUM[i]);
};
export const pointAt = (len: number) =>
  getPointAtLength(THREAD_D, Math.min(THREAD_LEN, Math.max(0, len))) ?? { x: 0, y: 0 };

type Key<T> = { f: number; v: T; ease?: (t: number) => number };
const track = (frame: number, keys: Key<number>[]) => {
  if (frame <= keys[0].f) return keys[0].v;
  for (let i = 1; i < keys.length; i++) {
    if (frame <= keys[i].f) {
      const a = keys[i - 1];
      const b = keys[i];
      return interpolate(frame, [a.f, b.f], [a.v, b.v], { easing: b.ease ?? Easing.linear });
    }
  }
  return keys[keys.length - 1].v;
};

/** Speed ramps: 0.3 s travel between cards, 0.9 s deliberate pass through a card. */
export const F = {
  enter: 8,
  card1In: 58,
  card1Out: 85,
  whip: 102,
  card2In: 111,
  card2Out: 138,
  panelCorner: 204,
  edgeStart: 206,
  edgeEnd: 214,
  diveStart: 220,
  diveEnd: 262,
  riseStart: 268,
  riseEnd: 302,
  recede: 318,
  coilStart: 338,
  coilEnd: 350,
  lockup: 372,
  fade: 444,
};
const io = Easing.inOut(Easing.cubic);
export const threadU = (frame: number) =>
  track(frame, [
    { f: F.enter, v: 0 },
    { f: 48, v: 0.55, ease: Easing.out(Easing.quad) },
    { f: F.card1In, v: 1 },
    { f: F.card1Out, v: 2 },
    { f: F.whip, v: 2.1 },
    { f: F.card2In, v: 3 },
    { f: F.card2Out, v: 4 },
    { f: 156, v: 4.12 },
    { f: 180, v: 4.75 },
    { f: F.panelCorner, v: 5, ease: Easing.out(Easing.quad) },
    { f: F.edgeStart, v: 5 },
    { f: F.edgeEnd, v: 6 },
    { f: F.diveStart, v: 7 },
    { f: F.diveEnd, v: 8 },
    { f: F.riseStart, v: 9 },
    { f: F.riseEnd, v: 10 },
    { f: F.recede, v: 10.05 },
    { f: F.coilStart, v: 11, ease: Easing.in(Easing.quad) },
    { f: F.coilEnd, v: 12 },
  ]);

/** frame at which the head crosses stack card i on the dive / on the rise */
export const diveCross = (i: number) => F.diveStart + ((F.diveEnd - F.diveStart) * (stackY(i) + 200)) / 595;
export const riseCross = (i: number) => F.riseStart + ((F.riseEnd - F.riseStart) * (395 - stackY(i))) / 565;

/* ---- camera: push-in, tracking, one pull-back, one dive and rise ---- */
type CamKey = { f: number; x: number; y: number; s: number; ease?: (t: number) => number };
const CAM: CamKey[] = [
  { f: 0, x: -250, y: 150, s: 0.6 },
  { f: 48, x: -150, y: 120, s: 0.68, ease: Easing.linear },
  { f: 70, x: 0, y: 80, s: 1.2 },
  { f: 100, x: 30, y: 75, s: 1.26, ease: Easing.linear },
  { f: 114, x: 1900, y: -115, s: 1.12 },
  { f: 154, x: 1960, y: -115, s: 1.16, ease: Easing.linear },
  { f: 184, x: 4300, y: -10, s: 0.86 },
  { f: 210, x: 4300, y: -10, s: 0.88, ease: Easing.linear },
  { f: 226, x: 5650, y: 120, s: 0.98 },
  { f: 256, x: 5700, y: 300, s: 0.98, ease: Easing.inOut(Easing.quad) },
  { f: 300, x: 5700, y: 232, s: 0.95 },
  { f: 318, x: 5700, y: 232, s: 0.95 },
  { f: 342, x: FINAL_CAM.x, y: FINAL_CAM.y, s: FINAL_CAM.s },
];
export const cameraAt = (frame: number) => {
  const pick = (k: "x" | "y" | "s") => track(frame, CAM.map((c) => ({ f: c.f, v: c[k], ease: c.ease ?? io })));
  return { x: pick("x"), y: pick("y"), s: pick("s") };
};

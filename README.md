# Brandi — "Signal Thread, Light" launch film

15-second, 16:9, 30 fps SaaS launch film for **brandi** (AI Visibility · Generative Engine
Optimization), built as a [Remotion](https://remotion.dev) composition. One continuous magenta
signal thread carries the eye through six storyboard beats and finally coils into the loop of the
navy "b" mark.

## Run

```bash
npm install
npx remotion studio                       # live preview
npx remotion render BrandiLaunch out/brandi-launch-16x9-15s.mp4 --crf=17
```

`remotion.config.ts` uses a local headless Chromium when it finds one (or `REMOTION_BROWSER=/path/to/chrome`);
otherwise Remotion downloads its own.

The finished render is committed at `renders/brandi-launch-16x9-15s.mp4`.

## Structure

The film is **one continuous world**: every element lives in world coordinates, a single camera
moves through it, and the thread is one unbroken SVG path from the first frame to the mark.

| Path | What |
|---|---|
| `src/theme.ts` | Locked palette (Paper, Ground, Navy, Ink, Magenta, Cyan, Fog, Ghost), fps, size |
| `src/world.ts` | World layout, the thread path (12 chained segments), its speed ramps, camera keyframes, the b-mark geometry |
| `src/components.tsx` | Answer cards, Headline, the b Mark, spring/ramp helpers |
| `src/Film.tsx` | Archive, dashboard, relay stack, lockup, headlines, the two audio layers |
| `public/fonts/Nunito.ttf` | Heavy rounded geometric sans (variable), loaded via `FontFace` |
| `public/audio/music.wav` | Light backing track (D major, 100 BPM, chords change on the cuts) |
| `public/audio/sfx.wav` | Sound design keyed to film frames: thread whooshes, card ticks/thuds, ring sweeps, loop close, CTA pop |
| `tools/gen_audio.py` | Regenerates both WAVs with numpy only (`python3 tools/gen_audio.py public/audio`) |

## Beat sheet (frames @ 30 fps)

| Frames | Beat |
|---|---|
| 0–48 | Wide archive of unlit answer cards, slow push-in; thread enters bottom-left. "AI is answering for you." |
| 48–102 | Camera tracks the thread through card 1; lines darken, one flips magenta. "Nobody sees the answer." |
| 102–156 | 0.3 s whip to card 2, slow pass; cyan ring draws 0→100 %. "Track your AI Share of Voice." |
| 156–210 | Pull-back: three cards snap into the dashboard (72 % bar, ring, line chart). "See how models describe you." |
| 210–264 | Thread runs the dashboard's top edge and dives through five cards, lighting them in relay. "Write for people." |
| 264–318 | Thread rises; the cards click into a clean column. "Structure for AI." |
| 318–372 | Cards recede to 20 %; thread coils into the magenta loop, the navy stroke draws down, the cyan dot pops, the thread spools into the mark. |
| 372–450 | Lockup on a Ground slab: wordmark letter by letter, magenta i-dot last, secondary line, "Run a GEO Scan", hold, 6-frame fade to Paper. |

Secondary lines are set in Navy rather than Fog for legibility — flip `SECONDARY` in `src/theme.ts` to change it.

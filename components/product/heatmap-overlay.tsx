import * as React from "react"

import { cn } from "@/lib/utils"

/* ============================================================================
   HeatmapOverlay — the click-density graphic: organic CONTOUR blobs painted
   over a page screenshot, cool at the rim and hot in the core.

   ★ IT IS THE [client] LINE-PATTERN, FILLED (Bal, 2026-09-09). The brand's
   topographic artwork (assets/[client]/line-pattern.svg, flown by <HmHeroShapes>
   on the marketing heroes) is a stack of nested organic rings drawn as STROKES.
   This draws the same family of rings as FILLS, stepping a thermal ramp from a
   blue rim through green and yellow to a red core — so the product's [client]
   and the brand's hero graphic are visibly the same drawing. It is deliberately
   NOT a photograph of a competitor's [client]: simplified, fewer clusters, one
   ramp, and legible at a glance.

   HOW IT IS BUILT, and why it merges properly:

     The loop is BY RAMP LEVEL, not by blob. For each of `bands` levels (u = 0
     at the blue rim, u = 1 at the red core) every spot contributes ONE closed
     ring, and they are all painted in the same colour before the next level
     starts. Two overlapping spots therefore share their contours the way two
     hills share a contour line on a map, instead of one blob's cool halo
     stacking over the other's hot core. This is the whole trick.

     A ring is a polar wobble — r(θ) = R · (1 + Σ aᵢ·sin(fᵢθ + φᵢ)) — smoothed
     into a closed Catmull-Rom spline. Integer harmonics so the loop closes;
     amplitudes and phases come from the spot's `seed`, so a spot is a stable
     shape across renders (and two spots given the same seed are twins). The
     wobble EASES OUT and the ring DRIFTS toward the spot's peak as the levels
     climb, because a real summit is smoother and off-centre from its foothills.

     One Gaussian blur over the whole group melts the band edges into each other
     and lets the rim fade off rather than end on a hard blue disc.

   Colour is a fixed THERMAL ramp, not a brand ramp: red / orange / yellow /
   green / blue is the convention every analytics product's [client] speaks, and
   a visitor reads it without a legend. (The house sequential ramp — rampColor in
   charts.tsx — is for magnitude in a CHART, where hue must stay one hue.) Alpha
   climbs with the ramp, so the cool end is a haze the screenshot reads through
   and the hot end is opaque.
   ========================================================================== */

/** one click cluster, placed on the shot in PERCENTAGES so a spot set survives
 *  any render width */
export type HeatSpot = {
  /** centre, as a % of the shot's width / height */
  x: number
  y: number
  /** radius as a % of the shot's WIDTH — width for both axes, so a spot is
   *  round on the page rather than squashed by a tall screenshot */
  r: number
  /** vertical stretch: 1 = round, < 1 = wide and flat (a headline, a nav bar),
   *  > 1 = tall (a stacked list) */
  ry?: number
  /** 0..1 — how far up the ramp this cluster's core climbs. 1 is a red core;
   *  0.45 tops out around green, i.e. "some clicks, not many". */
  heat?: number
  /** wobble seed. Same seed = same shape. */
  seed?: number
}

/* ---- the thermal ramp ------------------------------------------------------
   Stops are [position, r, g, b]; alpha is computed from the position (ALPHA
   below) rather than carried per stop, so the fade-out stays one curve you can
   tune in a single place. */
const RAMP: [number, number, number, number][] = [
  [0.0, 0x4c, 0x8d, 0xf0], // blue — the outermost haze
  [0.16, 0x2b, 0xa8, 0xe8], // cyan
  [0.32, 0x27, 0xbe, 0x93],
  [0.46, 0x4a, 0xc9, 0x3a], // green
  [0.6, 0xa8, 0xd4, 0x22],
  [0.72, 0xf2, 0xcd, 0x18], // yellow
  [0.83, 0xf7, 0x99, 0x12], // orange
  [0.92, 0xf1, 0x60, 0x14],
  [1.0, 0xe0, 0x1b, 0x14], // red — the core
]

/** per-band alpha: a haze at the cool end, near-solid at the hot end.
 *
 *  ★ THE CURVE HAS TO BE STEEP, and that is not a taste call. The bands
 *  ACCUMULATE — every level paints over the last — so a level's colour only
 *  survives if its own alpha beats the stack of cooler levels already under it.
 *  A gentle curve gives a blob whose core is a MIX of every band beneath it,
 *  which reads green no matter how hot the number is. The cool end stays low so
 *  the screenshot reads straight through the halo. */
const ALPHA = (u: number) => 0.045 + 0.9 * Math.pow(u, 2.4)

/** radius profile: which fraction of a spot's radius a given ramp level sits at.
 *
 *  ★ IT HAS TO BE THIS LOW. At 0.58 the cool half of the ramp lands between 75%
 *  and 100% of the radius, which is a QUARTER OF THE RADIUS and nearly half the
 *  AREA — every blob then reads as a blue smear with a small hot dot in it. At
 *  0.34 the levels land where a click cluster actually puts them: red out to
 *  ~44%, yellow to ~66%, green to ~82%, and the cyan/blue rim in the last tenth. */
const FALLOFF = 0.34

/** THE ramp, as a HEX colour. Exported because everything that explains this
 *  graphic has to speak the same one — the scrollmap below, a legend, a click
 *  marker. A second ramp anywhere and the picture stops meaning a number. Hex
 *  rather than rgb() so `inkOn` (lib/contrast) can be handed the result and pick
 *  legible text for a marker painted in it. */
export function heatColor(u: number): string {
  const t = Math.max(0, Math.min(1, u))
  let i = 1
  while (i < RAMP.length - 1 && RAMP[i][0] < t) i++
  const [p0, r0, g0, b0] = RAMP[i - 1]
  const [p1, r1, g1, b1] = RAMP[i]
  const f = p1 === p0 ? 0 : (t - p0) / (p1 - p0)
  const mix = (a: number, b: number) => Math.round(a + (b - a) * f).toString(16).padStart(2, "0")
  return `#${mix(r0, r1)}${mix(g0, g1)}${mix(b0, b1)}`
}

/* ---- shape ---------------------------------------------------------------- */

/** mulberry32 — a tiny seeded PRNG, so a spot's wobble is stable across
 *  renders (an SSR/CSR mismatch here would visibly re-shape the blob) */
function rng(seed: number) {
  let a = (seed * 1831565813 + 0x6d2b79f5) >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

type Harmonic = { f: number; a: number; p: number }

/** four integer harmonics (so r(θ) closes on itself) plus an angular warp.
 *
 *  ★ THE MIDDLE HARMONIC IS THE BIGGEST, and that is the whole difference
 *  between a blob and an oval (Bal, 2026-09-09: "they all look like ovals,
 *  basically"). The SECOND harmonic IS an ellipse — f = 2 stretches one axis
 *  and squashes the other — so leading with it, however much you wobble the
 *  rest, draws an egg. Leading with f = 3-5 draws LOBES: a shape with three or
 *  four bulges and the shallow inlets between them, which is what the brand's
 *  contour illustration actually is. f = 4 alone is still avoided (it draws a
 *  rounded square), but as one voice among four it just adds lopsidedness.
 *
 *  The amplitudes are also roughly TRIPLE what they were. r(θ) > 0 makes the
 *  curve a graph over θ, so it can never self-intersect however deep the
 *  inlets go — the old timidity was buying safety that was never at risk. */
function harmonics(seed: number): { waves: Harmonic[]; peak: [number, number]; warp: number; warpP: number } {
  const r = rng(seed)
  /* the DOMINANT slot is 3 or 5, never 4: a strong fourth harmonic is a rounded
     square, and it looked like one. 4 still appears in the third slot, where its
     amplitude is half and it only adds lopsidedness. */
  const picked = [2, r() < 0.5 ? 3 : 5, 4 + Math.floor(r() * 4), 9 + Math.floor(r() * 3)]
  const waves = picked.map((f, i) => ({
    f,
    a: [0.08, 0.16, 0.075, 0.045][i] * (0.72 + r() * 0.56),
    p: r() * Math.PI * 2,
  }))
  // where the summit sits relative to the footprint's centre, as a fraction of
  // the radius: a real cluster's hottest point is never dead centre
  const ang = r() * Math.PI * 2
  const dist = 0.12 + r() * 0.2
  /* THE ANGULAR WARP: sampling θ unevenly stretches the lobes on one side and
     compresses them on the other, so the bulges stop being evenly spaced. It is
     one term, and it is what takes the outline from "wobbly" to "grown". */
  return { waves, peak: [Math.cos(ang) * dist, Math.sin(ang) * dist], warp: 0.16 + r() * 0.2, warpP: r() * Math.PI * 2 }
}

const n2 = (v: number) => Math.round(v * 100) / 100

/** closed Catmull-Rom → cubic bezier: a smooth loop through every sample */
function closedSpline(pts: [number, number][]): string {
  const n = pts.length
  const at = (i: number) => pts[((i % n) + n) % n]
  let d = `M${n2(pts[0][0])},${n2(pts[0][1])}`
  for (let i = 0; i < n; i++) {
    const p0 = at(i - 1)
    const p1 = at(i)
    const p2 = at(i + 1)
    const p3 = at(i + 2)
    const c1x = p1[0] + (p2[0] - p0[0]) / 6
    const c1y = p1[1] + (p2[1] - p0[1]) / 6
    const c2x = p2[0] - (p3[0] - p1[0]) / 6
    const c2y = p2[1] - (p3[1] - p1[1]) / 6
    d += `C${n2(c1x)},${n2(c1y)} ${n2(c2x)},${n2(c2y)} ${n2(p2[0])},${n2(p2[1])}`
  }
  return d + "Z"
}

/* ≥ 6 samples per period of the FASTEST harmonic (f = 11), or the spline aliases
   the fine wobble into a lumpy polygon */
const SAMPLES = 72

function ring(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  waves: Harmonic[],
  wobble: number,
  drift: number,
  warp: number,
  warpP: number
): string {
  const pts: [number, number][] = []
  for (let i = 0; i < SAMPLES; i++) {
    const t = (i / SAMPLES) * Math.PI * 2
    // uneven sampling: the lobes bunch on one side of the blob and spread on
    // the other, the way a real contour does
    const th = t + wobble * warp * Math.sin(t + warpP)
    let k = 1
    // ★ THE FINE HARMONICS HAVE TO DIE FASTER THAN THE COARSE ONES. A ring near
    // the core is small, and a small ring cannot carry eight lobes: damping every
    // wave equally leaves the innermost bands drawn as a visible OCTAGON. The
    // exponent rises with frequency, so the summit rounds off while the
    // foothills keep their shape.
    for (const w of waves) k += Math.pow(wobble, 1 + w.f / 4) * w.a * Math.sin(w.f * th + w.p + drift)
    pts.push([cx + Math.cos(th) * rx * k, cy + Math.sin(th) * ry * k])
  }
  return closedSpline(pts)
}

/* ---- the overlay ----------------------------------------------------------- */

export function HeatmapOverlay({
  spots,
  /** the shot's height ÷ width. The overlay's own box is 1000 units wide and
   *  1000·aspect tall, so a % in a HeatSpot maps straight onto it. */
  aspect,
  /** how many ramp levels are drawn. More = smoother; fewer = a punchier
   *  topographic banding. */
  bands = 18,
  /** Gaussian blur in overlay units (1000 = the shot's width) */
  blur = 3,
  opacity = 0.94,
  className,
  ...props
}: {
  spots: HeatSpot[]
  aspect: number
  bands?: number
  blur?: number
  opacity?: number
} & Omit<React.ComponentProps<"svg">, "opacity">) {
  const uid = React.useId().replace(/[^a-zA-Z0-9]/g, "")
  const W = 1000
  const H = 1000 * aspect

  // shapes are derived from the seeds only, so they are computed once and reused
  // across every ramp level below
  const shaped = React.useMemo(
    () =>
      spots.map((s, i) => ({
        ...harmonics(s.seed ?? i * 97 + 13),
        cx: (s.x / 100) * W,
        cy: (s.y / 100) * 1000 * aspect,
        rx: (s.r / 100) * W,
        ry: ((s.r / 100) * W) * (s.ry ?? 1),
        heat: Math.max(0.08, Math.min(1, s.heat ?? 1)),
      })),
    [spots, aspect]
  )

  const levels = React.useMemo(() => {
  const out: React.ReactElement[] = []
  for (let j = 0; j < bands; j++) {
    const u = j / (bands - 1)
    const fill = heatColor(u)
    const paths: string[] = []
    for (const s of shaped) {
      // a spot stops contributing once the ramp climbs past its own peak heat
      if (u > s.heat) continue
      const k = (s.heat - u) / s.heat // 1 at this spot's rim → 0 at its core
      const scale = Math.pow(k, FALLOFF)
      if (scale < 0.02) continue
      const climb = 1 - k // 0 at the rim → 1 at the core
      paths.push(
        ring(
          s.cx + s.peak[0] * s.rx * climb,
          s.cy + s.peak[1] * s.ry * climb,
          s.rx * scale,
          s.ry * scale,
          s.waves,
          // the summit is smoother than the foothills, and turns as it climbs —
          // but only a little smoother: damping it hard was half of why the
          // cores read as circles inside an organic halo
          1 - 0.3 * climb,
          0.55 * climb,
          s.warp,
          s.warpP
        )
      )
    }
    if (!paths.length) continue
    out.push(<path key={j} d={paths.join(" ")} fill={fill} fillOpacity={ALPHA(u)} fillRule="nonzero" />)
  }
  return out
  }, [shaped, bands])

  return (
    <svg
      viewBox={`0 0 ${W} ${n2(H)}`}
      preserveAspectRatio="none"
      aria-hidden="true"
      className={cn("pointer-events-none block h-full w-full", className)}
      {...props}
    >
      <defs>
        <filter id={`hmb${uid}`} x="-12%" y="-12%" width="124%" height="124%">
          <feGaussianBlur stdDeviation={blur} />
        </filter>
      </defs>
      <g filter={`url(#hmb${uid})`} opacity={opacity}>
        {levels}
      </g>
    </svg>
  )
}

/* ---- the scroll map --------------------------------------------------------
   The same ramp, read down the page instead of across it: at every depth, the
   share of sessions that got that far. It is a plain vertical gradient rather
   than blobs because scroll depth has no x — pretending otherwise would be a
   picture that says more than the data does. */
export function ScrollmapOverlay({
  /** share of sessions reaching each depth, sampled evenly top → bottom */
  reach,
  /** the depth to call out with a line (0.5 = the half-way fold) */
  fold = 0.5,
  opacity = 0.62,
  className,
}: {
  reach: number[]
  fold?: number
  opacity?: number
  className?: string
}) {
  const n = reach.length - 1
  const stops = reach.map((v, i) => `${heatColor(v)} ${((i / n) * 100).toFixed(1)}%`).join(", ")
  // the reach AT the fold, read off the same samples the gradient is built from
  const i = fold * n
  const foldReach = reach[Math.floor(i)] + (reach[Math.min(n, Math.ceil(i))] - reach[Math.floor(i)]) * (i % 1)
  return (
    <div className={cn("pointer-events-none", className)} aria-hidden="true">
      <div className="absolute inset-0" style={{ background: `linear-gradient(180deg, ${stops})`, opacity }} />
      <div className="absolute right-0 left-0 border-t-2 border-dashed border-white/85" style={{ top: `${fold * 100}%` }}>
        <span className="absolute top-1 left-2 rounded-full [corner-shape:round] bg-black/70 px-2 py-[3px] text-[11px] leading-none font-semibold text-white">
          {Math.round(foldReach * 100)}% reach here
        </span>
      </div>
    </div>
  )
}

/* ---- the attention map --------------------------------------------------
   NEW 2026-09-24 for [client].com's Attention Map section (Bal). The product's
   own read, from [client]'s post "Your Click Map Shows You the Last 5% of the
   Decision": the page is cut into 20 BANDS, each 5% of its height, and each
   band carries two numbers. Reach is how many visitors got this far; attention
   is how many of THOSE had it in view long enough to take it in. A click map
   is precise about actions and blind to consideration; this is the
   consideration.

   Drawn the way the scrollmap above is drawn: over the shot, on the same heat
   ramp, so the two read as two views of one page. The ramp is keyed to
   ATTENTION (the number a click map cannot give), and a hairline between bands
   makes them read as bands rather than as a gradient. `focus` names one band to
   call out, with its two numbers on the scrollmap's own pill.

   Each band carries `data-band` and honours `--band-in` (0..1) on itself, so a
   loop can build the map in a band at a time and move the focus without
   re-rendering; with neither driven, it is a still. */
export type AttentionBand = {
  /** share of visitors who reached this band, 0..1 */
  reach: number
  /** of those, the share who had it in view long enough to take it in, 0..1 */
  attention: number
}

export function AttentionOverlay({
  bands,
  focus,
  opacity = 0.5,
  className,
}: {
  bands: AttentionBand[]
  /** the band to call out, by index; none = no pill */
  focus?: number
  opacity?: number
  className?: string
}) {
  const h = 100 / bands.length
  return (
    <div className={cn("pointer-events-none", className)} aria-hidden="true">
      {bands.map((b, i) => (
        /* two custom properties a loop can drive on the band: `--band-in`
           fades the tint in, `--focus-in` the call-out; the props set the still */
        <div
          key={i}
          data-band={i}
          className="absolute right-0 left-0"
          style={{ top: `${i * h}%`, height: `${h}%`, ["--focus-in" as string]: focus === i ? 1 : 0 }}
        >
          <span
            className="absolute inset-0 border-t border-white/70"
            style={{ background: heatColor(b.attention), opacity: `calc(var(--band-in, 1) * ${opacity})` }}
          />
          <span className="absolute inset-0 border-2 border-dashed border-white/90" style={{ opacity: "var(--focus-in, 0)" }}>
            <span className="absolute top-1 left-2 flex items-center gap-2 rounded-full [corner-shape:round] bg-black/70 px-2 py-[3px] text-[11px] leading-none font-semibold whitespace-nowrap text-white">
              <span>Reach {Math.round(b.reach * 100)}%</span>
              <span className="opacity-60">·</span>
              <span>Attention {Math.round(b.attention * 100)}%</span>
            </span>
          </span>
        </div>
      ))}
    </div>
  )
}

/* ---- the graphic, framed --------------------------------------------------
   Screenshot + overlay in one box, which is how both the product page and the
   marketing site want it: the shot sets the height, the overlay stretches to
   exactly that box. `aspect` is passed rather than measured so the overlay is
   correct on the very first paint, before the image has loaded. */
export function HeatmapShot({
  src,
  alt,
  spots,
  aspect,
  overlay,
  className,
  imgClassName,
  loading = "lazy",
  children,
}: {
  src: string
  alt: string
  spots: HeatSpot[]
  /** the SHOT's height ÷ width */
  aspect: number
  /** anything HeatmapOverlay takes, minus the two it is given here */
  overlay?: Omit<React.ComponentProps<typeof HeatmapOverlay>, "spots" | "aspect">
  className?: string
  imgClassName?: string
  loading?: "lazy" | "eager"
  /** markers, labels, a device frame — anything that rides over the heat */
  children?: React.ReactNode
}) {
  return (
    <div className={cn("relative isolate", className)} style={{ aspectRatio: `1 / ${aspect}` }}>
      <img src={src} alt={alt} loading={loading} className={cn("block h-auto w-full", imgClassName)} />
      <div className="absolute inset-0">
        <HeatmapOverlay spots={spots} aspect={aspect} {...overlay} />
      </div>
      {children}
    </div>
  )
}

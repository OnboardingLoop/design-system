import * as React from "react"

import { cn } from "@/lib/utils"
import { Card, CardHeader, CardSurface } from "@/components/base/card"
import { Icon, type IconName } from "@/components/base/icon"

/* ============================================================================
   Charts — a flexible analytics chart kit, built ON the Card system.

   Every chart lives in a <ChartCard>: the title rides the grey tray header, the
   plot lives in the white surface well below it. The bodies are hand-rolled
   inline SVG / CSS (no chart library) so they inherit the design tokens, the
   squircle language and both themes for free, and stay crisp at any size.

   Colour, by job (the curated-hybrid palette):
     • single series / current period  → the BRAND hue (--chart-brand), so the
       chart re-skins with the client. The comparison period is the SAME hue,
       lightened (--chart-compare) — never a second colour.
     • part-to-whole / discrete categories (donut, stacked) → the curated
       CATEGORICAL set (--chart-cat-1..6), assigned in fixed order.
   Text (labels, values, axes, legends) always wears text tokens, never the
   series colour; identity comes from the swatch/mark beside it. Gridlines are a
   recessive hairline; marks carry 4px rounded data-ends and 2px surface gaps.

   Responsiveness is by CARD size, not viewport: the surfaces are `@container`s,
   so a chart re-lays-out (donut legend wraps under, labels shrink) whether it is
   a wide hero card or a small tile in a grid — and it all still reads on mobile.
   ========================================================================== */

// ---- number formatting ------------------------------------------------------

export type Fmt = { currency?: string; unit?: string; decimals?: number }

/** Compact axis / label form: 1,284 → 1.3K, 4.2M, $250K. */
export function compact(n: number, { currency = "", unit = "", decimals = 1 }: Fmt = {}) {
  const sign = n < 0 ? "-" : ""
  const abs = Math.abs(n)
  const trim = (x: number) => x.toFixed(decimals).replace(/\.0+$/, "")
  let body: string
  if (abs >= 1e9) body = trim(abs / 1e9) + "B"
  else if (abs >= 1e6) body = trim(abs / 1e6) + "M"
  else if (abs >= 1e3) body = trim(abs / 1e3) + "K"
  // ★ SMALL NUMBERS KEEP THEIR DECIMALS (2026-09-21). A revenue-per-session
  // axis runs $0.02 to $0.08, and rounding everything under 1 to one decimal
  // printed "$0.1" on every tick. Only a caller asking for MORE than one
  // decimal changes anything; the default is exactly what it was.
  else if (abs < 1 && decimals > 1) body = abs.toFixed(decimals).replace(/(\.\d*?)0+$/, "$1").replace(/\.$/, "")
  else body = String(Math.round(abs * 10) / 10)
  return `${sign}${currency}${body}${unit}`
}

/** Full, comma-grouped form for tooltips + legends: 1,284 → $1,284. */
export function full(n: number, { currency = "", unit = "" }: Fmt = {}) {
  return `${currency}${n.toLocaleString("en-US")}${unit}`
}

const CAT = Array.from({ length: 6 }, (_, i) => `var(--chart-cat-${i + 1})`)

// ---- ChartCard: the shared frame -------------------------------------------

/** Card tray + a title in the header + one white surface well for the plot. */
export function ChartCard({
  title,
  action,
  children,
  className,
  tray,
  padded = true,
}: {
  title: React.ReactNode
  action?: React.ReactNode
  children: React.ReactNode
  className?: string
  tray?: string
  padded?: boolean
}) {
  return (
    <Card className={tray}>
      <CardHeader title={title} action={action} />
      <CardSurface padded={false} className={cn("@container", padded && "p-5", className)}>
        {children}
      </CardSurface>
    </Card>
  )
}

// ---- shared bits: tooltip, legend, delta ------------------------------------

type TipState = { x: number; y: number; node: React.ReactNode } | null

/** A pointer-anchored tooltip scoped to a `relative` chart wrapper. */
function useTip(ref: React.RefObject<HTMLElement | null>) {
  const [tip, setTip] = React.useState<TipState>(null)
  const move = (e: React.PointerEvent | React.MouseEvent, node: React.ReactNode) => {
    const r = ref.current?.getBoundingClientRect()
    if (!r) return
    setTip({ x: e.clientX - r.left, y: e.clientY - r.top, node })
  }
  return { tip, move, hide: () => setTip(null) }
}

function Tip({ tip }: { tip: TipState }) {
  if (!tip) return null
  return (
    <div
      role="tooltip"
      className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-[calc(100%+12px)] rounded-xl [corner-shape:superellipse(1.5)] border border-border bg-popover px-2.5 py-1.5 text-xs whitespace-nowrap text-popover-foreground shadow-[var(--shadow-sm)]"
      style={{ left: tip.x, top: tip.y }}
    >
      {tip.node}
    </div>
  )
}

/** name · value row for a tooltip, with the mark's colour dot. */
function TipRow({ color, label, value }: { color: string; label: React.ReactNode; value: React.ReactNode }) {
  return (
    <span className="flex items-center gap-2">
      <span className="size-2 shrink-0 rounded-full [corner-shape:round]" style={{ background: color }} />
      <span className="text-muted-foreground">{label}</span>
      <b className="ml-auto pl-3 font-semibold tabular-nums text-foreground">{value}</b>
    </span>
  )
}

function Swatch({ color, shape = "dot" }: { color: string; shape?: "dot" | "line" }) {
  if (shape === "line")
    return <span className="inline-block h-[3px] w-3.5 shrink-0 rounded-full [corner-shape:round]" style={{ background: color }} />
  return <span className="size-2.5 shrink-0 rounded-full [corner-shape:round]" style={{ background: color }} />
}

/** A signed change chip, coloured by whether the movement is good. */
export function Delta({
  value,
  period,
  goodWhen = "up",
  className,
}: {
  value: number
  period?: React.ReactNode
  goodWhen?: "up" | "down"
  className?: string
}) {
  const up = value >= 0
  const good = goodWhen === "up" ? up : !up
  return (
    <span className={cn("inline-flex items-baseline gap-1 text-sm", className)}>
      <span className={cn("inline-flex items-center gap-0.5 font-semibold", good ? "text-success" : "text-destructive")}>
        <Icon name={up ? "trending-up" : "trending-down"} size={16} className="translate-y-[1px]" />
        {Math.abs(value)}%
      </span>
      {period && <span className="text-muted-foreground">{period}</span>}
    </span>
  )
}

/** Nice, rounded axis ticks (0 … max) for a value range. */
/** THE sequential brand ramp: one step on it, `f` from 0 to 1.

    It travels in LIGHTNESS and CHROMA off the brand hue — bright and vivid at 0
    through deep and muted at 1 (lime → forest for a green brand; a plain value
    ramp for the neutral default), so it re-skins with the client. The lightness
    endpoints are the --chart-ramp-* tokens, which dark mode re-pitches so the
    deep end stays legible on a dark surface.

    Every sequential shading in the system reads from here — the distribution
    histogram, the journey's flow nodes — so a ramp is never re-derived by eye. */
export function rampColor(f: number) {
  const t = Math.max(0, Math.min(1, f))
  const L = `calc(var(--chart-ramp-hi) + (var(--chart-ramp-lo) - var(--chart-ramp-hi)) * ${t.toFixed(3)})`
  return `oklch(from var(--chart-brand) ${L} calc(c * ${(1.18 - 0.63 * t).toFixed(2)}) h)`
}

function niceTicks(max: number, count = 4) {
  if (max <= 0) return [0, 1]
  const raw = max / (count - 1)
  const mag = Math.pow(10, Math.floor(Math.log10(raw)))
  const norm = raw / mag
  const step = (norm >= 5 ? 10 : norm >= 2 ? 5 : norm >= 1 ? 2 : 1) * mag
  const top = Math.ceil(max / step) * step
  const ticks: number[] = []
  for (let v = 0; v <= top + 1e-9; v += step) ticks.push(Math.round(v * 1e6) / 1e6)
  return ticks
}

// ---- 1 · StatTile: the headline number -------------------------------------

/** A single KPI: label, hero value, optional delta + inline sparkline. */
export function StatTile({
  label,
  value,
  delta,
  period,
  goodWhen = "up",
  spark,
  fmt,
}: {
  label: React.ReactNode
  value: number | string
  delta?: number
  period?: React.ReactNode
  goodWhen?: "up" | "down"
  spark?: number[]
  fmt?: Fmt
}) {
  const shown = typeof value === "number" ? compact(value, fmt) : value
  return (
    <div className="flex flex-col gap-2.5">
      <span className="text-sm font-medium text-muted-foreground">{label}</span>
      <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
        <span className="text-[2rem] leading-none font-semibold tracking-[-0.02em] text-foreground">{shown}</span>
        {spark && spark.length > 1 && <Sparkline values={spark} />}
      </div>
      {delta !== undefined && <Delta value={delta} period={period ?? "vs last period"} goodWhen={goodWhen} />}
    </div>
  )
}

function Sparkline({ values }: { values: number[] }) {
  const W = 96
  const H = 30
  const min = Math.min(...values)
  const max = Math.max(...values)
  const rng = max - min || 1
  const pts = values.map((v, i) => [
    (i / (values.length - 1)) * W,
    H - 3 - ((v - min) / rng) * (H - 6),
  ] as const)
  const d = smoothPath(pts)
  const last = pts[pts.length - 1]
  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} className="overflow-visible" aria-hidden>
      <path d={d} fill="none" stroke="var(--chart-brand)" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={last[0]} cy={last[1]} r={3} fill="var(--chart-brand)" stroke="var(--surface)" strokeWidth={2} />
    </svg>
  )
}

// ---- 1b · MetricSpark: the trend card's mini chart --------------------------

/* The small chart that rides beside a headline number on a metric card: no axes,
   no labels, no tooltip — the number IS the reading, and this says which way it
   has been going. Two shapes for two kinds of measure:

     "line"  a continuous rate (conversion, order value): a smoothed line over a
             soft fade, with a dot on today's value.
     "bars"  a per-day count or total (revenue, page views): one bar per day, so
             the shape of the period is legible rather than averaged away.

   It carries a TONE, not a series colour: green when the metric is moving the
   way you want and orange when it is not, matching the arrow and the number
   above it. That is the same semantic pair the sparklines in the content area
   use, so a good week looks the same everywhere.

   It is deliberately resolution-free: the plot is drawn in a 0–100 box and
   stretched (preserveAspectRatio="none") with non-scaling strokes, so it fills
   whatever width the card gives it without measuring anything. The end dot would
   distort under that stretch, so it is a real element positioned at the right
   edge instead of a circle in the path.

   The faint vertical rules and the dashed cap are the frame the number sits in:
   they say "this is a period, and this is its ceiling" without printing an axis. */
export function MetricSpark({
  values,
  kind = "line",
  tone = "positive",
  height = 44,
  className,
}: {
  values: number[]
  kind?: "line" | "bars"
  tone?: "positive" | "negative"
  height?: number
  className?: string
}) {
  const color = tone === "positive" ? "var(--success)" : "var(--warning)"
  const gridId = React.useId()
  const min = Math.min(...values)
  const max = Math.max(...values)
  const rng = max - min || 1
  const TOP = 7
  const BOT = 3
  const H = height

  if (kind === "bars") {
    return (
      <div className={cn("relative min-w-0 flex-1", className)} style={{ height: H }} aria-hidden>
        <Cap />
        <PeriodRules />
        {/* max-w keeps a bar a BAR: flex-1 alone turns 30 days into 30 slabs the
            moment the card gets wide, and justify-between then spreads them at
            an even rhythm instead of bunching them left */}
        <div className="absolute inset-0 flex items-end justify-between gap-[2px]">
          {values.map((v, i) => (
            <span
              key={i}
              className="min-w-[2px] max-w-[7px] flex-1 rounded-[3px] [corner-shape:round]"
              style={{ height: `${Math.max(8, ((v - min) / rng) * 74 + 20)}%`, background: color }}
            />
          ))}
        </div>
      </div>
    )
  }

  const pts = values.map(
    (v, i) => [(i / (values.length - 1)) * 100, H - BOT - ((v - min) / rng) * (H - TOP - BOT)] as const
  )
  const line = smoothPath(pts)
  const lastY = pts[pts.length - 1][1]
  return (
    // the end dot is a real element half-overhanging the plot's right edge, and
    // a CardSurface clips to its squircle: the plot is inset by the dot's radius
    // so the dot lands inside the card rather than sliced in half by it
    <div className={cn("relative min-w-0 flex-1 pr-[5px]", className)} style={{ height: H }} aria-hidden>
      <Cap className="right-[5px]" />
      <PeriodRules className="right-[5px]" />
      <svg
        width="100%"
        height={H}
        viewBox={`0 0 100 ${H}`}
        preserveAspectRatio="none"
        className="block overflow-visible"
      >
        <defs>
          <linearGradient id={gridId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={color} stopOpacity="0.22" />
            <stop offset="1" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={`${line} L100,${H} L0,${H} Z`} fill={`url(#${gridId})`} />
        <path
          d={line}
          fill="none"
          stroke={color}
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      {/* today's value: a real element, so the stretch above cannot squash it */}
      <span
        className="absolute size-[9px] rounded-full [corner-shape:round]"
        style={{ right: 5, top: lastY, transform: "translate(50%, -50%)", background: color }}
      />
    </div>
  )
}

/* The period's own rules behind a spark: faint, unlabelled, just enough to read
   the shape as sitting IN a span of days. BOTH spark kinds wear it — the design
   draws the identical dividers behind a line and behind bars, and one frame is
   what makes six of these read as one board rather than six drawings. */
export function PeriodRules({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "pointer-events-none absolute inset-0 flex justify-between",
        className
      )}
      aria-hidden
    >
      {Array.from({ length: 13 }, (_, i) => (
        <span key={i} className="w-px bg-[color-mix(in_oklab,var(--foreground)_7%,transparent)]" />
      ))}
    </span>
  )
}

/* the dashed ceiling every spark sits under */
export function Cap({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "pointer-events-none absolute inset-x-0 top-0 border-t border-dashed border-[color-mix(in_oklab,var(--foreground)_14%,transparent)]",
        className
      )}
      aria-hidden
    />
  )
}

// ---- 2 · BarList: horizontal magnitude bars --------------------------------

/** Ranked horizontal bars — magnitude by length, value at the tip. Single series
    → brand gradient. Great for "top N by amount". */
export function BarList({
  data,
  fmt,
  max: maxProp,
}: {
  data: { label: React.ReactNode; value: number }[]
  fmt?: Fmt
  max?: number
}) {
  const wrap = React.useRef<HTMLDivElement>(null)
  const { tip, move, hide } = useTip(wrap)
  const max = maxProp ?? Math.max(...data.map((d) => d.value), 0)
  const [active, setActive] = React.useState<number | null>(null)
  return (
    <div ref={wrap} className="relative flex flex-col gap-5">
      {data.map((d, i) => {
        const pct = max > 0 ? (d.value / max) * 82 : 0
        return (
          <div
            key={i}
            className="flex flex-col gap-2"
            onPointerMove={(e) => move(e, <TipRow color="var(--chart-brand)" label={d.label} value={full(d.value, fmt)} />)}
            onPointerEnter={() => setActive(i)}
            onPointerLeave={() => { setActive(null); hide() }}
          >
            <span className="text-sm font-medium text-muted-foreground">{d.label}</span>
            <div className="flex items-center">
              <div
                className="h-2.5 min-w-[6px] rounded-full [corner-shape:superellipse(1.5)] transition-[opacity,width] duration-300"
                style={{
                  width: `${Math.max(pct, 1.5)}%`,
                  background: "linear-gradient(90deg, var(--chart-brand), var(--chart-brand-2))",
                  opacity: active === null || active === i ? 1 : 0.4,
                }}
              />
              <span className="ml-2.5 text-base font-semibold tabular-nums text-foreground">{compact(d.value, fmt)}</span>
            </div>
          </div>
        )
      })}
      <Tip tip={tip} />
    </div>
  )
}

// ---- 3 · ColumnChart: vertical bars, optional comparison --------------------

/** Vertical columns over categories, optionally a comparison series (current =
    brand, comparison = lighter same hue). Y gridlines + ticks, legend when 2. */
export function ColumnChart({
  data,
  series = ["Current", "Previous"],
  fmt,
  height = 210,
}: {
  data: { label: React.ReactNode; value: number; compare?: number }[]
  series?: [string, string]
  fmt?: Fmt
  height?: number
}) {
  const wrap = React.useRef<HTMLDivElement>(null)
  const { tip, move, hide } = useTip(wrap)
  const hasCompare = data.some((d) => d.compare !== undefined)
  const max = Math.max(...data.flatMap((d) => [d.value, d.compare ?? 0]), 0)
  const ticks = niceTicks(max)
  const top = ticks[ticks.length - 1]
  return (
    <div className="flex flex-col gap-3">
      <div ref={wrap} className="relative flex gap-2.5" style={{ height }}>
        {/* y-axis ticks */}
        <div className="flex w-9 shrink-0 flex-col justify-between py-[2px] text-right text-xs tabular-nums text-muted-foreground">
          {[...ticks].reverse().map((t) => (
            <span key={t} className="-translate-y-1/2 first:translate-y-0 last:translate-y-0 leading-none">
              {compact(t, fmt)}
            </span>
          ))}
        </div>
        {/* plot */}
        <div className="relative flex-1">
          {/* gridlines */}
          {ticks.map((t) => (
            <div
              key={t}
              className="absolute inset-x-0 h-px bg-[var(--chart-grid)]"
              style={{ bottom: `${(t / top) * 100}%` }}
            />
          ))}
          {/* columns */}
          <div className="absolute inset-0 flex items-end justify-around gap-2">
            {data.map((d, i) => (
              <div
                key={i}
                className="flex h-full flex-1 items-end justify-center gap-[3px]"
                onPointerMove={(e) =>
                  move(
                    e,
                    <span className="flex flex-col gap-1">
                      <span className="mb-0.5 font-semibold text-foreground">{d.label}</span>
                      <TipRow color="var(--chart-brand)" label={series[0]} value={full(d.value, fmt)} />
                      {hasCompare && d.compare !== undefined && (
                        <TipRow color="var(--chart-compare)" label={series[1]} value={full(d.compare, fmt)} />
                      )}
                    </span>
                  )
                }
                onPointerLeave={hide}
              >
                <Column heightPct={(d.value / top) * 100} color="var(--chart-brand)" />
                {hasCompare && d.compare !== undefined && (
                  <Column heightPct={(d.compare / top) * 100} color="var(--chart-compare)" />
                )}
              </div>
            ))}
          </div>
        </div>
        <Tip tip={tip} />
      </div>
      {/* x labels */}
      <div className="flex gap-2.5">
        <span className="w-9 shrink-0" />
        <div className="flex flex-1 justify-around gap-2">
          {data.map((d, i) => (
            <span key={i} className="flex-1 truncate text-center text-xs text-muted-foreground">{d.label}</span>
          ))}
        </div>
      </div>
      {hasCompare && <Legend items={[{ color: "var(--chart-brand)", label: series[0] }, { color: "var(--chart-compare)", label: series[1] }]} />}
    </div>
  )
}

function Column({ heightPct, color }: { heightPct: number; color: string }) {
  return (
    <div
      className="w-full max-w-6 rounded-t-[4px] [corner-shape:superellipse(1.5)] transition-[height] duration-500 ease-out group-hover:opacity-90"
      style={{ height: `${Math.max(heightPct, 1)}%`, background: color }}
    />
  )
}

// ---- 4 · TrendChart: line / area over time ---------------------------------

export type TrendSeries = {
  name: string
  values: number[]
  variant?: "brand" | "compare"
  area?: boolean
  /** a colour of its own, for a line that is one of SEVERAL (the [client]
   *  portal's Page Performance boards draw up to four pages side by side, each
   *  in its checkbox's colour). Without it the line is the brand, or the
   *  compare tone when `variant` says so. */
  color?: string
  /** dashed without being the comparison: the "all pages" line beside the
   *  chosen ones */
  dashed?: boolean
}

/** A time trend: line/area series (current solid brand + comparison dashed
    lighter, or several lines each in a colour of its own), y gridlines, x
    labels, an optional hero stat above the plot. The series draw themselves in
    left to right on mount (kit.css .bp-draw-in): key the chart on what it draws
    and a change is seen happening. */
export function TrendChart({
  series,
  labels,
  stat,
  fmt,
  height = 190,
  vGrid,
}: {
  series: TrendSeries[]
  labels: string[]
  stat?: { label?: React.ReactNode; value: number | string; delta?: number; period?: React.ReactNode; goodWhen?: "up" | "down" }
  fmt?: Fmt
  height?: number
  /** draw a gridline at each x tick too. Off by default — on a dashboard tile
   *  they are noise; on a full-width detail chart they let you read a point back
   *  to its day, which is why the Figma's Analyze chart has them. */
  vGrid?: boolean
}) {
  const wrap = React.useRef<HTMLDivElement>(null)
  const { tip, move, hide } = useTip(wrap)
  const [hoverX, setHoverX] = React.useState<number | null>(null)
  // measured plot width → how many x labels fit before they collide. The axis
  // thins to first / evenly-stepped / last instead of squeezing all of them.
  const [plotW, setPlotW] = React.useState(0)
  React.useEffect(() => {
    const el = wrap.current
    if (!el || !window.ResizeObserver) return
    const ro = new ResizeObserver((es) => setPlotW(es[0].contentRect.width))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  const uid = React.useId().replace(/:/g, "")
  const W = 640
  const H = height
  const padT = 10
  const padB = 6
  const all = series.flatMap((s) => s.values)
  const max = Math.max(...all, 0)
  const ticks = niceTicks(max, 4)
  const top = ticks[ticks.length - 1]
  const n = labels.length
  const xOf = (i: number) => (n <= 1 ? W / 2 : (i / (n - 1)) * W)
  const yOf = (v: number) => padT + (1 - v / top) * (H - padT - padB)
  const colorOf = (s: TrendSeries) => s.color ?? (s.variant === "compare" ? "var(--chart-compare)" : "var(--chart-brand)")
  const dashedOf = (s: TrendSeries) => s.variant === "compare" || !!s.dashed

  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const r = wrap.current?.getBoundingClientRect()
    if (!r) return
    const rel = (e.clientX - r.left) / r.width
    const i = Math.max(0, Math.min(n - 1, Math.round(rel * (n - 1))))
    setHoverX(i)
    move(
      e,
      <span className="flex flex-col gap-1">
        <span className="mb-0.5 font-semibold text-foreground">{labels[i]}</span>
        {series.map((s) => (
          <TipRow key={s.name} color={colorOf(s)} label={s.name} value={full(s.values[i], fmt)} />
        ))}
      </span>
    )
  }

  return (
    <div className="flex flex-col gap-3.5">
      {stat && (
        <div className="flex flex-col gap-1.5">
          {stat.label && <span className="text-sm font-medium text-muted-foreground">{stat.label}</span>}
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span className="text-[1.75rem] leading-none font-semibold tracking-[-0.02em] text-foreground">
              {typeof stat.value === "number" ? compact(stat.value, fmt) : stat.value}
            </span>
            {stat.delta !== undefined && <Delta value={stat.delta} period={stat.period} goodWhen={stat.goodWhen} />}
          </div>
        </div>
      )}
      <div className="flex gap-2.5">
        {/* y ticks */}
        <div className="flex shrink-0 flex-col justify-between text-right text-xs tabular-nums text-muted-foreground" style={{ height: H, paddingTop: padT, paddingBottom: padB }}>
          {[...ticks].reverse().map((t) => (
            <span key={t} className="-translate-y-1/2 first:translate-y-0 last:translate-y-0 leading-none">{compact(t, fmt)}</span>
          ))}
        </div>
        <div
          ref={wrap}
          className="relative min-w-0 flex-1"
          onPointerMove={onMove}
          onPointerLeave={() => { setHoverX(null); hide() }}
        >
          <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" width="100%" height={H} className="overflow-visible">
            <defs>
              <linearGradient id={`area${uid}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="var(--chart-brand)" stopOpacity="0.16" />
                <stop offset="1" stopColor="var(--chart-brand)" stopOpacity="0" />
              </linearGradient>
              <linearGradient id={`cmp${uid}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="var(--chart-compare)" stopOpacity="0.22" />
                <stop offset="1" stopColor="var(--chart-compare)" stopOpacity="0" />
              </linearGradient>
            </defs>
            {/* gridlines */}
            {vGrid &&
              labels.map((_, i) => (
                <line
                  key={`v${i}`}
                  x1={xOf(i)}
                  x2={xOf(i)}
                  y1={padT}
                  y2={H - padB}
                  stroke="var(--chart-grid)"
                  strokeWidth="1"
                  strokeDasharray="3 4"
                  vectorEffect="non-scaling-stroke"
                />
              ))}
            {ticks.map((t) => (
              <line key={t} x1="0" x2={W} y1={yOf(t)} y2={yOf(t)} stroke="var(--chart-grid)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
            ))}
            {/* the lines, in one group so the draw-in reveal crosses all of
                them at once; the empty rect gives the group the plot's whole
                box, so the clip sweeps the full width rather than the lines' */}
            <g className="bp-draw-in">
              <rect x="0" y="0" width={W} height={H} fill="none" />
              {series.map((s) => {
                const pts = s.values.map((v, i) => [xOf(i), yOf(v)] as const)
                const d = smoothPath(pts)
                const compare = s.variant === "compare"
                return (
                  <g key={s.name}>
                    {s.area && !s.color && (
                      <path d={`${d} L${W},${H - padB} L0,${H - padB} Z`} fill={`url(#${compare ? "cmp" : "area"}${uid})`} />
                    )}
                    <path
                      d={d}
                      fill="none"
                      stroke={colorOf(s)}
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeDasharray={dashedOf(s) ? "2 5" : undefined}
                      vectorEffect="non-scaling-stroke"
                    />
                  </g>
                )
              })}
            </g>
            {/* hover crosshair + markers */}
            {hoverX !== null && (
              <>
                <line x1={xOf(hoverX)} x2={xOf(hoverX)} y1={padT} y2={H - padB} stroke="var(--chart-axis)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
                {series.map((s) => (
                  <circle
                    key={s.name}
                    cx={xOf(hoverX)}
                    cy={yOf(s.values[hoverX])}
                    r="4"
                    fill={colorOf(s)}
                    stroke="var(--surface)"
                    strokeWidth="2"
                    vectorEffect="non-scaling-stroke"
                  />
                ))}
              </>
            )}
          </svg>
          <Tip tip={tip} />
        </div>
      </div>
      {/* x labels: absolutely positioned at their true tick fractions, thinned
          to what the measured width can fit (always keeping first + last), so a
          squeezed card stays legible instead of jumbling all the dates */}
      <div className="flex gap-2.5">
        <span className="shrink-0" style={{ width: `${String(compact(top, fmt)).length * 7 + 8}px` }} />
        <div className="relative h-4 min-w-0 flex-1 text-xs leading-4 whitespace-nowrap text-muted-foreground">
          {(() => {
            const maxLabels = Math.max(2, Math.floor((plotW || W) / 58))
            const step = Math.max(1, Math.ceil((n - 1) / (maxLabels - 1)))
            const kept: number[] = []
            for (let i = 0; i < n - 1; i += step) kept.push(i)
            // the last label always shows; drop a stepped neighbor that would collide with it
            if (kept.length && n - 1 - kept[kept.length - 1] < step * 0.6) kept.pop()
            kept.push(n - 1)
            return kept.map((i) => (
              <span
                key={i}
                className="absolute top-0"
                style={
                  i === 0
                    ? { left: 0 }
                    : i === n - 1
                      ? { right: 0 }
                      : { left: `${(i / (n - 1)) * 100}%`, transform: "translateX(-50%)" }
                }
              >
                {labels[i]}
              </span>
            ))
          })()}
        </div>
      </div>
      {series.length > 1 && (
        <Legend items={series.map((s) => ({ color: colorOf(s), label: s.name, shape: "line" as const, dashed: dashedOf(s) }))} />
      )}
    </div>
  )
}

// ---- 5 · DonutChart: part-to-whole ring ------------------------------------

/** A ring with the total in the hole + a value legend beside it (wraps under on
    a narrow card). Categories in the curated categorical palette.

    TWO LEGEND DRESSES, one chart. `compact` (default) is the tile legend: a
    swatch, a quiet label, the figure — three lines that fit beside a 128px ring
    in a dashboard tile. `rows` is the PANEL legend from the [client] design: each
    category is a row of its own with the swatch, its glyph, a bold name, and the
    figure + its share on the right, divided from its neighbours. Reach for
    `rows` when the donut IS the card (Device Type) and for `compact` when it is
    one tile among many. */
export function DonutChart({
  data,
  centerLabel = "Total",
  maxLegend = 4,
  fmt,
  size = 128,
  legend = "compact",
  labelAbove = false,
  palette = "categorical",
}: {
  data: { label: React.ReactNode; value: number; icon?: IconName }[]
  centerLabel?: React.ReactNode
  maxLegend?: number
  fmt?: Fmt
  /** the ring's rendered diameter; the stroke scales with it */
  size?: number
  legend?: "compact" | "rows"
  /** put the caption ABOVE the total, the way a panel-sized ring reads */
  labelAbove?: boolean
  /** `categorical` (default) for unrelated categories — six hues that are only
   *  telling you which is which. `ramp` for a split that is ORDERED, biggest to
   *  smallest (device type, traffic source): the house sequential brand ramp,
   *  the same one the Journeys Sankey shades its flows with, so the ring reads
   *  as one measure getting smaller rather than three unrelated things. It
   *  re-skins with the client — on [client] it is that green. */
  palette?: "categorical" | "ramp"
}) {
  const wrap = React.useRef<HTMLDivElement>(null)
  const { tip, move, hide } = useTip(wrap)
  const [active, setActive] = React.useState<number | null>(null)
  const total = data.reduce((s, d) => s + d.value, 0)
  const R = 60
  const SW = 20
  const r = R - SW / 2
  const C = 2 * Math.PI * r
  const gap = 2 // px surface gap between segments
  let acc = 0
  /* THE RAMP, WALKED FROM THE BRAND OUTWARDS. The biggest slice wears the
     brand's own strength and each smaller one lightens away from it, so weight
     and colour say the same thing. It deliberately does NOT use the ramp's full
     0→1 span: the deep end is near-black at a ring this size, which gives a
     62% slice more visual weight than the whole card, and the bright end is too
     faint to find. 0.58 → 0.08 is the legible middle of it. */
  const hue = (i: number) => {
    if (palette !== "ramp") return CAT[i % CAT.length]
    const t = data.length > 1 ? i / (data.length - 1) : 0
    return rampColor(0.58 - 0.5 * t)
  }
  const shown = data.slice(0, maxLegend)
  const rest = data.slice(maxLegend)
  const restSum = rest.reduce((s, d) => s + d.value, 0)

  return (
    <div ref={wrap} className="relative flex flex-col items-center gap-6 @[380px]:flex-row @[380px]:gap-7">
      {/* ring */}
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg viewBox="0 0 120 120" width={size} height={size} className="-rotate-90">
          <circle cx="60" cy="60" r={r} fill="none" stroke="var(--chart-track)" strokeWidth={SW} />
          {data.map((d, i) => {
            const frac = total > 0 ? d.value / total : 0
            const len = Math.max(C * frac - gap, 0)
            const node = (
              <circle
                key={i}
                cx="60"
                cy="60"
                r={r}
                fill="none"
                stroke={hue(i)}
                strokeWidth={SW}
                strokeDasharray={`${len} ${C - len}`}
                strokeDashoffset={-acc}
                className="transition-opacity duration-200"
                style={{ opacity: active === null || active === i ? 1 : 0.35 }}
                onPointerMove={(e) => { setActive(i); move(e, <TipRow color={hue(i)} label={d.label} value={`${full(d.value, fmt)} · ${Math.round(frac * 100)}%`} />) }}
                onPointerLeave={() => { setActive(null); hide() }}
              />
            )
            acc += C * frac
            return node
          })}
        </svg>
        <div
          className={cn(
            "pointer-events-none absolute inset-0 flex items-center justify-center gap-0.5",
            labelAbove ? "flex-col-reverse" : "flex-col"
          )}
        >
          <span
            className={cn(
              "leading-none font-semibold tracking-[-0.02em] text-foreground",
              size >= 176 ? "text-2xl" : "text-xl"
            )}
          >
            {/* the panel legend prints every category in full, so the total has
                to be addable to them — "3.6K" over rows reading 2,237 / 1,003 /
                325 invites a subtraction that does not work */}
            {legend === "rows" ? full(total, fmt) : compact(total, fmt)}
          </span>
          <span className={cn("text-muted-foreground", size >= 176 ? "text-base" : "text-xs")}>{centerLabel}</span>
        </div>
      </div>
      {/* legend */}
      <div className={cn("flex w-full min-w-0 flex-col", legend === "rows" ? "gap-0" : "gap-2.5")}>
        {shown.map((d, i) => (
          <div
            key={i}
            className={cn(
              "flex items-center text-sm",
              legend === "rows"
                ? "gap-2.5 border-t border-border py-3.5 first:border-t-0 first:pt-0 last:pb-0"
                : "gap-2.5"
            )}
            onPointerMove={(e) => { setActive(i); move(e, <TipRow color={hue(i)} label={d.label} value={full(d.value, fmt)} />) }}
            onPointerEnter={() => setActive(i)}
            onPointerLeave={() => { setActive(null); hide() }}
          >
            <Swatch color={hue(i)} />
            {legend === "rows" && d.icon && (
              <Icon name={d.icon} size={18} className="shrink-0 text-[var(--ctl-icon)]" />
            )}
            <span
              className={cn(
                "min-w-0 flex-1 truncate",
                legend === "rows" ? "text-base font-semibold text-foreground" : "text-muted-foreground"
              )}
            >
              {d.label}
            </span>
            {legend === "rows" ? (
              /* the figure, then its share of the whole in the quiet ink: the
                 count is the fact and the percentage is the reading of it */
              <span className="flex shrink-0 items-baseline gap-1.5 text-base tabular-nums">
                <span className="font-medium text-foreground">{full(d.value, fmt)}</span>
                <span className="text-muted-foreground">({total > 0 ? ((d.value / total) * 100).toFixed(1) : "0.0"}%)</span>
              </span>
            ) : (
              <b className="shrink-0 font-semibold tabular-nums text-foreground">{full(d.value, fmt)}</b>
            )}
          </div>
        ))}
        {rest.length > 0 && (
          <span className="pl-[22px] text-sm text-muted-foreground">
            +{rest.length} more<span className="tabular-nums"> · {full(restSum, fmt)}</span>
          </span>
        )}
      </div>
      <Tip tip={tip} />
    </div>
  )
}

// ---- 6 · StackedBar: 100% proportion ---------------------------------------

/** A single 100%-width segmented bar with a value legend above it. Categories in
    the categorical palette; 2px surface gaps separate the segments. */
export function StackedBar({
  data,
  maxLegend = 4,
  fmt,
}: {
  data: { label: React.ReactNode; value: number }[]
  maxLegend?: number
  fmt?: Fmt
}) {
  const wrap = React.useRef<HTMLDivElement>(null)
  const { tip, move, hide } = useTip(wrap)
  const [active, setActive] = React.useState<number | null>(null)
  const total = data.reduce((s, d) => s + d.value, 0)
  const shown = data.slice(0, maxLegend)
  const rest = data.slice(maxLegend)
  const restSum = rest.reduce((s, d) => s + d.value, 0)
  return (
    <div ref={wrap} className="relative flex flex-col gap-5">
      {/* legend grid */}
      <div className="grid grid-cols-2 gap-x-6 gap-y-3.5 @[420px]:grid-cols-4">
        {shown.map((d, i) => (
          <div
            key={i}
            className="flex flex-col gap-1"
            onPointerEnter={() => setActive(i)}
            onPointerLeave={() => setActive(null)}
          >
            <span className="flex items-center gap-2 text-sm">
              <Swatch color={CAT[i % CAT.length]} />
              <span className="min-w-0 truncate text-muted-foreground">{d.label}</span>
            </span>
            <b className="pl-[18px] text-base font-semibold tabular-nums text-foreground">{compact(d.value, fmt)}</b>
          </div>
        ))}
        {rest.length > 0 && (
          <div className="flex flex-col gap-1">
            <span className="text-sm text-muted-foreground">+{rest.length} more</span>
            <b className="text-base font-semibold tabular-nums text-muted-foreground">{compact(restSum, fmt)}</b>
          </div>
        )}
      </div>
      {/* the bar */}
      <div className="flex h-4 w-full gap-[2px] overflow-hidden">
        {data.map((d, i) => (
          <div
            key={i}
            className={cn(
              "h-full min-w-[3px] [corner-shape:superellipse(1.5)] transition-opacity duration-200 first:rounded-l-[5px] last:rounded-r-[5px]"
            )}
            style={{
              flexGrow: d.value,
              flexBasis: 0,
              background: CAT[i % CAT.length],
              opacity: active === null || active === i ? 1 : 0.35,
            }}
            onPointerMove={(e) => { setActive(i); move(e, <TipRow color={CAT[i % CAT.length]} label={d.label} value={`${full(d.value, fmt)} · ${Math.round((d.value / total) * 100)}%`} />) }}
            onPointerEnter={() => setActive(i)}
            onPointerLeave={() => { setActive(null); hide() }}
          />
        ))}
      </div>
      <Tip tip={tip} />
    </div>
  )
}

// ---- 7 · FunnelChart: stage-to-stage conversion ----------------------------

/** A conversion funnel: each stage a column scaled to the top of funnel, with a
    light "loss" region carrying the drop from the prior stage, a % · count chip,
    and stage labels. Brand hue (re-skins with the client). */
export function FunnelChart({
  steps,
  summary,
  fmt,
  height = 288,
}: {
  steps: { label: React.ReactNode; value: number }[]
  summary?: { label: React.ReactNode; value: React.ReactNode }[]
  fmt?: Fmt
  height?: number
}) {
  const wrap = React.useRef<HTMLDivElement>(null)
  const { tip, move, hide } = useTip(wrap)
  const first = steps[0]?.value || 1
  // headroom: the tallest column reaches 82% of the plot so its floating chip
  // clears the top instead of colliding with the summary row above the plot.
  const scale = 0.82
  return (
    <div className="flex flex-col gap-5">
      {summary && summary.length > 0 && (
        <div className="flex flex-wrap gap-x-8 gap-y-3">
          {summary.map((s, i) => (
            <div key={i} className="flex flex-col gap-1">
              <span className="text-xs font-medium text-muted-foreground">{s.label}</span>
              <span className="text-lg font-semibold tracking-[-0.01em] text-foreground">{s.value}</span>
            </div>
          ))}
        </div>
      )}
      <div ref={wrap} className="relative flex items-end gap-1.5 @[440px]:gap-2 @[520px]:gap-3" style={{ height }}>
        {steps.map((s, i) => {
          const prev = i === 0 ? s.value : steps[i - 1].value
          const solidH = (s.value / first) * 100 * scale
          const lossH = (prev / first) * 100 * scale
          const conv = prev > 0 ? (s.value / prev) * 100 : 0
          return (
            <div
              key={i}
              className="group relative flex h-full flex-1 items-end justify-center"
              onPointerMove={(e) =>
                move(
                  e,
                  <span className="flex flex-col gap-1">
                    <span className="mb-0.5 font-semibold text-foreground">{s.label}</span>
                    <TipRow color="var(--chart-brand)" label="Reached" value={full(s.value, fmt)} />
                    <span className="text-muted-foreground">{conv.toFixed(1)}% from previous</span>
                  </span>
                )
              }
              onPointerLeave={hide}
            >
              {/* loss region (from prior stage) */}
              <div className="absolute inset-x-1 bottom-0 rounded-t-[4px] [corner-shape:superellipse(1.5)] bg-[var(--chart-track)]" style={{ height: `${lossH}%` }} />
              {/* converted */}
              <div
                className="absolute inset-x-1 bottom-0 rounded-t-[4px] [corner-shape:superellipse(1.5)] transition-[height] duration-500 ease-out group-hover:opacity-90"
                style={{ height: `${Math.max(solidH, 1.2)}%`, background: "var(--chart-brand)" }}
              />
              {/* chip — floats just above the converted bar */}
              <div
                className="absolute left-1/2 -translate-x-1/2 rounded-lg [corner-shape:superellipse(1.5)] border border-border bg-popover px-2 py-1 text-center shadow-[var(--shadow-xs)] @max-[440px]:px-1.5 @max-[440px]:py-0.5"
                style={{ bottom: `calc(${solidH}% + 8px)` }}
              >
                <div className="text-xs font-semibold tabular-nums text-foreground @max-[440px]:text-[11px]">{conv.toFixed(conv >= 10 ? 1 : 2)}%</div>
                <div className="text-[11px] leading-tight tabular-nums text-muted-foreground @max-[440px]:hidden">{full(s.value, fmt)}</div>
              </div>
            </div>
          )
        })}
        <Tip tip={tip} />
      </div>
      {/* stage labels */}
      <div className="flex gap-1.5 @[440px]:gap-2 @[520px]:gap-3">
        {steps.map((s, i) => (
          <span key={i} className="flex-1 text-center text-xs leading-tight text-muted-foreground">
            <b className="font-semibold text-foreground">{i + 1}.</b> {s.label}
          </span>
        ))}
      </div>
    </div>
  )
}

// ---- 8 · DistributionChart: a distribution with low / median / high markers -

/** A distribution (histogram) of thin pill columns forming a curve, with LOW /
    MEDIAN / HIGH annotation markers (pill + dashed leader) and min/median/max
    axis captions. Colour is a sequential brand ramp light→dark across the range,
    so it re-skins with the client (neutral by default). Great for salary /
    comp spreads, score distributions, anything with a low–median–high story. */
export function DistributionChart({
  data,
  low,
  median = {},
  high,
  you,
  range,
  fmt,
  valueLabel = "Value",
  height = 300,
}: {
  data: number[]
  low?: { marker?: string; caption?: React.ReactNode }
  median?: { index?: number; marker?: string; caption?: React.ReactNode }
  high?: { marker?: string; caption?: React.ReactNode }
  /** the "you are here" annotation: the bar at this position turns ink, wears
      its own pill on a second header row and a SOLID leader (the statistical
      markers stay dashed) — the reader vs the population */
  you?: { index?: number; value?: number; label?: string }
  /** numeric [min,max] of the x-axis, so a hover can name the value at that point */
  range?: [number, number]
  fmt?: Fmt
  /** what the hovered x-value is called when `range` is given ("Total comp") */
  valueLabel?: string
  height?: number
}) {
  const wrap = React.useRef<HTMLDivElement>(null)
  const { tip, move, hide } = useTip(wrap)
  const [active, setActive] = React.useState<number | null>(null)
  const n = data.length
  const max = Math.max(...data, 1)
  const argmax = data.reduce((bi, v, i) => (v > data[bi] ? i : bi), 0)
  const medianIdx = median.index ?? argmax
  const youIdx =
    you == null
      ? null
      : Math.max(
          0,
          Math.min(
            n - 1,
            you.index ??
              (range && you.value != null
                ? Math.round(((you.value - range[0]) / (range[1] - range[0] || 1)) * (n - 1))
                : argmax)
          )
        )
  const TOP = youIdx != null ? 96 : 62 // headroom above the plot for the marker badges (+ the you row)

  const xOf = (i: number) => ((i + 0.5) / n) * 100
  const barH = (i: number) => Math.max((data[i] / max) * height, 12) // floor ≈ pill width: the smallest pill is a circle
  const hueAt = (i: number) => rampColor(n <= 1 ? 1 : i / (n - 1))
  const valAt = (i: number) => (range ? range[0] + (i / (n - 1)) * (range[1] - range[0]) : null)

  const markers = [
    low && { kind: "low" as const, idx: 0, label: low.marker ?? "Low", align: "left" as const },
    { kind: "median" as const, idx: medianIdx, label: median.marker ?? "Median", align: "center" as const },
    high && { kind: "high" as const, idx: n - 1, label: high.marker ?? "High", align: "right" as const },
  ].filter(Boolean) as { kind: "low" | "median" | "high"; idx: number; label: string; align: "left" | "center" | "right" }[]

  return (
    <div className="flex flex-col">
      <div ref={wrap} className="relative" style={{ height: TOP + height }}>
        {/* gridlines — the house dash (1px, 2 on / 4 off; see components/chat.css),
            QUIETER than the marker leaders only in colour */}
        {[0.22, 0.45, 0.68, 0.9].map((f) => (
          <div
            key={f}
            className="absolute inset-x-0 h-px"
            style={{ bottom: f * height, backgroundImage: "repeating-linear-gradient(to right, var(--chart-grid) 0 2px, transparent 2px 6px)" }}
          />
        ))}
        {/* bars */}
        <div className="absolute inset-x-0 bottom-0 flex items-end gap-[2px]" style={{ height }}>
          {data.map((v, i) => {
            const isYou = i === youIdx
            const color = isYou ? "var(--foreground)" : hueAt(i)
            return (
              <div
                key={i}
                className="flex h-full flex-1 items-end justify-center"
                onPointerMove={(e) => { setActive(i); move(e, <TipRow color={color} label={isYou ? (you?.label ?? "You") : valAt(i) != null ? valueLabel : `Bucket ${i + 1}`} value={valAt(i) != null ? `≈ ${compact(valAt(i)!, fmt)}` : full(v)} />) }}
                onPointerEnter={() => setActive(i)}
                onPointerLeave={() => { setActive(null); hide() }}
              >
                <div
                  className="w-[58%] max-w-[12px] min-w-[3px] rounded-full [corner-shape:round] transition-opacity duration-200"
                  style={{ height: barH(i), background: color, opacity: active === null || active === i ? 1 : 0.4 }}
                />
              </div>
            )
          })}
        </div>
        {/* dashed leader lines — darker than the gridlines, the median darkest */}
        {markers.map((m) => {
          const barTopFromTop = TOP + (height - barH(m.idx))
          const color = m.kind === "median" ? "var(--neutral-800)" : "var(--neutral-400)"
          return (
            <div
              key={"l" + m.kind}
              className="absolute w-px -translate-x-1/2"
              style={{ left: `${xOf(m.idx)}%`, top: 32, height: Math.max(barTopFromTop - 32, 0), backgroundImage: `repeating-linear-gradient(to bottom, ${color} 0 2px, transparent 2px 6px)` }}
            />
          )
        })}
        {/* marker badges — the website badge dress (8px-radius rounded RECT,
            4px/10px pad, 14px medium): deliberately not a pill, so they read
            apart from the report's chips */}
        {markers.map((m) => (
          <div
            key={"p" + m.kind}
            className={cn(
              "absolute top-0 inline-flex items-center rounded-[8px] px-2.5 py-1 text-sm leading-5 font-medium whitespace-nowrap",
              m.kind === "median" ? "bg-foreground text-background" : "bg-[var(--text-muted)] text-[var(--surface)]"
            )}
            style={{ left: `${xOf(m.idx)}%`, transform: m.align === "left" ? "translateX(-8px)" : m.align === "right" ? "translateX(calc(-100% + 8px))" : "translateX(-50%)" }}
          >
            {m.label}
          </div>
        ))}
        {/* the you marker: its own row under the statistical pills, a SOLID ink
            leader down to its ink bar — never colliding with the median pill
            however close the two sit */}
        {youIdx != null && (
          <>
            <div
              className="absolute w-[2px] -translate-x-1/2 rounded-full [corner-shape:round] bg-foreground"
              style={{ left: `${xOf(youIdx)}%`, top: 65, height: Math.max(TOP + (height - barH(youIdx)) - 65, 0) }}
            />
            <div
              className="absolute inline-flex items-center rounded-[8px] bg-foreground px-2.5 py-1 text-sm leading-5 font-medium whitespace-nowrap text-background"
              style={{
                left: `${xOf(youIdx)}%`,
                top: 33,
                transform: youIdx <= 1 ? "translateX(-8px)" : youIdx >= n - 2 ? "translateX(calc(-100% + 8px))" : "translateX(-50%)",
              }}
            >
              {you?.label ?? "You"}
            </div>
          </>
        )}
        <Tip tip={tip} />
      </div>
      {/* axis captions — each sits directly under its pill */}
      {(low?.caption || median.caption || high?.caption) && (
        <div className="relative mt-3 h-5 text-xs">
          {low?.caption && (
            <span className="absolute -translate-x-1/2 font-medium text-muted-foreground" style={{ left: `${xOf(0)}%` }}>{low.caption}</span>
          )}
          {median.caption && (
            <span className="absolute -translate-x-1/2 font-semibold text-foreground" style={{ left: `${xOf(medianIdx)}%` }}>{median.caption}</span>
          )}
          {high?.caption && (
            <span className="absolute -translate-x-1/2 font-medium text-muted-foreground" style={{ left: `${xOf(n - 1)}%` }}>{high.caption}</span>
          )}
        </div>
      )}
    </div>
  )
}

// ---- 9 · Meter + Gauge: a metric against a target --------------------------

const TONE: Record<string, string> = {
  brand: "var(--chart-brand)",
  success: "var(--success)",
  warning: "var(--warning)",
  danger: "var(--destructive)",
}
export type Tone = keyof typeof TONE

/** A linear progress meter. The fill carries the value (brand by default, or a
    severity tone); the track is the quiet well. An optional `target` draws a
    tick, turning it into a bullet-style goal bar. */
export function Meter({
  label,
  value,
  max = 100,
  fmt,
  tone = "brand",
  target,
  showValue = true,
}: {
  label?: React.ReactNode
  value: number
  max?: number
  fmt?: Fmt
  tone?: Tone
  target?: number
  showValue?: boolean
}) {
  const pct = Math.max(0, Math.min(1, value / max))
  return (
    <div className="flex flex-col gap-2.5">
      {(label || showValue) && (
        <div className="flex items-baseline justify-between gap-3">
          {label && <span className="text-sm font-medium text-muted-foreground">{label}</span>}
          {showValue && (
            <span className="text-sm tabular-nums text-foreground">
              <b className="font-semibold">{compact(value, fmt)}</b>
              <span className="text-muted-foreground"> / {compact(max, fmt)}</span>
            </span>
          )}
        </div>
      )}
      <div className="relative h-2.5 w-full rounded-full [corner-shape:round] bg-[var(--chart-track)]">
        <div className="absolute inset-y-0 left-0 rounded-full [corner-shape:round] transition-[width] duration-500" style={{ width: `${pct * 100}%`, background: TONE[tone] }} />
        {target != null && (
          <div
            className="absolute inset-y-[-3px] w-[2px] rounded-full bg-foreground"
            style={{ left: `calc(${Math.max(0, Math.min(1, target / max)) * 100}% - 1px)` }}
            title={`Target ${compact(target, fmt)}`}
          />
        )}
      </div>
    </div>
  )
}

/** A radial 270° gauge: a track arc + a value arc, the reading in the middle.
    Same severity tones as the meter.

    IT IS USED SMALL AS WELL AS LARGE (2026-08-30): the onboarding check stacks
    three of these at 64px beside one big banded dial, as the breakdown behind a
    headline number. Two things follow from that and both are derived from
    `size` rather than bolted on as props — the READING scales with the dial (a
    28px number in a 64px gauge overflows it), and the label under it is dropped
    below 100px, where the caller is naming the dial from outside anyway.

    `unit` is the one real addition: a sub-score sitting beside a raw headline
    number should read in the same units it does, so the check passes "".

    ★ THE TRACK AND THE FILL ARE THE HOUSE BAR'S, DRAWN ROUND (Bal, 2026-08-31).
    They were a flat `--chart-track` arc with a same-width value arc on top,
    which is not what any other meter in this system looks like: `.bp-bar`
    (components/kit.css, the ONE progress bar) is a quiet fill inside a hairline
    stroke, with the fill standing 1px proud at the top and bottom so it reads as
    sitting IN the track rather than being part of it. Bal asked for that
    treatment here — "the same thing to these little mini scores" — and it is the
    same three layers, bent around the 270° sweep:

      ring    a `--border` arc at the track's full width, so the 1px that shows
              on each side of the (narrowed) track IS the stroke. An SVG stroke
              cannot be inset like a box-shadow, so the hairline is drawn as the
              layer UNDER the track rather than on it.
      track   `--chart-track`, narrowed by 1px each side to let the ring show
      value   the tone, 1px PROUD of the ring on each side — the arc's answer to
              the bar's `top: -1px; bottom: -1px`

    THE 1px IS A REAL PIXEL AT EVERY SIZE. The circle is authored in a 120-unit
    viewBox and scaled to `size`, so a hairline written in viewBox units would
    be 1px on a 120px dial, half that at 64 and double it at 240 — a stroke that
    changes weight with the dial is exactly the drift `.bp-bar` exists to stop.
    `u` converts one screen pixel into viewBox units, and every offset below is
    written in it. */
export function Gauge({
  label,
  value,
  max = 100,
  tone = "brand",
  size = 150,
  unit = "%",
  display,
}: {
  label?: React.ReactNode
  value: number
  max?: number
  tone?: Tone
  size?: number
  unit?: string
  /** replaces the centred reading. Pass `null` for an empty ring — the honest
   *  state for a score that has not been earned yet, where a 0 would read as a
   *  judgement nobody made. */
  display?: React.ReactNode
}) {
  const big = size >= 100
  const pct = Math.max(0, Math.min(1, value / max))
  const r = 48
  const C = 2 * Math.PI * r
  const track = C * 0.75 // 270° sweep, gap at the bottom
  const val = track * pct
  /** one screen pixel, in viewBox units — see the note above */
  const u = 120 / size
  const W = 12 // the ring's width: what the arc measured before, unchanged
  return (
    <div className="flex flex-col items-center">
      <div className="relative" style={{ width: size, height: size }}>
        <svg viewBox="0 0 120 120" width={size} height={size} style={{ transform: "rotate(135deg)" }} aria-hidden>
          {/* the hairline, drawn UNDER the track at its full width so the 1px
              showing either side of the narrowed track is the stroke */}
          <circle cx="60" cy="60" r={r} fill="none" stroke="var(--border)" strokeWidth={W} strokeLinecap="round" strokeDasharray={`${track} ${C - track}`} />
          <circle cx="60" cy="60" r={r} fill="none" stroke="var(--chart-track)" strokeWidth={W - 2 * u} strokeLinecap="round" strokeDasharray={`${track} ${C - track}`} />
          {/* ★ A ZERO-LENGTH ARC WITH A ROUND CAP IS STILL A DOT, and a dot on the
            track reads as data. At zero the value arc is not drawn at all. */}
        {val > 0.01 && (
          <circle cx="60" cy="60" r={r} fill="none" stroke={TONE[tone]} strokeWidth={W + 2 * u} strokeLinecap="round" strokeDasharray={`${val} ${C - val}`} className="transition-[stroke-dasharray] duration-500" />
        )}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-0.5">
          <span
            className={cn(
              "leading-none font-semibold tracking-[-0.02em] tabular-nums text-foreground",
              big ? "text-2xl" : "text-base"
            )}
          >
            {display !== undefined ? (
              display
            ) : (
              <>
                {Math.round(pct * 100)}
                {unit}
              </>
            )}
          </span>
          {big && label && <span className="text-xs text-muted-foreground">{label}</span>}
        </div>
      </div>
    </div>
  )
}

/** THE DEFAULT BANDS: equal thirds, danger → warning → success.
 *
 *  ★ EXPORTED SO A HOST CAN AGREE WITH THE DIAL (Bal, 2026-08-30). The Fit
 *  Check puts a tone-coloured pill directly under this gauge, and it was
 *  colouring it from its own tier thresholds: at 38 the needle sat in the ORANGE
 *  band while the pill went RED, because "compounding" starts at 45 and the
 *  middle band starts at 33.3. Two scales, one card, and the reader has no way
 *  to know there were two. Anything that paints a colour NEXT TO this gauge
 *  should read its band from here rather than inventing a second set of
 *  cut-offs. */
export function defaultBands(min = 0, max = 100): { to: number; tone: Tone }[] {
  const span = max - min || 1
  return [
    { to: min + span / 3, tone: "danger" },
    { to: min + (span * 2) / 3, tone: "warning" },
    { to: max, tone: "success" },
  ]
}

/** Which band a value falls in — the gauge's own answer, for a host painting
 *  something beside it. */
export function bandToneFor(value: number, min = 0, max = 100): Tone {
  const B = defaultBands(min, max)
  return (B.find((b) => value <= b.to) ?? B[B.length - 1]).tone
}

/** A banded dial: the Gauge's 270° open-bottom sweep, but the arc is STATIC
    context — status-tone segments (poor / fair / good by default) with rounded
    caps and true gaps — and the VALUE is the needle: a tapered hand from the
    pivot plus a ring marker riding the arc, the number big in the mouth of the
    dial, the min / max printed at the open ends. For the one-number-with-a-
    quality-story hero (an audit score, a health grade). */
export function BandGauge({
  label,
  value,
  min = 0,
  max = 100,
  bands,
  fmt,
  size = 200,
  pending = false,
  display,
}: {
  label?: React.ReactNode
  value: number
  min?: number
  max?: number
  /** band edges in the metric's units, low→high: each band runs from the
      previous edge (or `min`) up to its `to`. Default: three equal thirds,
      danger → warning → success. */
  bands?: { to: number; tone: Tone }[]
  fmt?: Fmt
  size?: number
  /** THERE IS NO NUMBER YET. The bands stay (they are the scale, and the scale
      is true before anyone has answered); the HAND, the ring marker and the
      reading all go, because a needle parked on the floor is a judgement nobody
      made. Used by a report that builds as its answers land. */
  pending?: boolean
  /** replaces the centred reading (a pending dash, a unit, a formatted value) */
  display?: React.ReactNode
}) {
  const span = max - min || 1
  const B: { to: number; tone: Tone }[] = bands ?? defaultBands(min, max)
  const t = Math.max(0, Math.min(1, (value - min) / span))
  const R = 76
  const SW = 11 // ≈ the DistributionChart pill width, so the two charts read as one family
  const angleOf = (f: number) => 135 + 270 * f // degrees; mouth open at the bottom
  const pt = (deg: number, r = R) => {
    const a = (deg * Math.PI) / 180
    return [100 + r * Math.cos(a), 100 + r * Math.sin(a)] as const
  }
  // a round cap reaches sw/2 past the path end; pad by it so the painted sweep
  // is exactly 270°, plus a hair between bands so the gaps read as true gaps
  const CAP = ((SW / 2 / R) * 180) / Math.PI
  const GAP = 3.2
  const arc = (fromDeg: number, toDeg: number) => {
    const [x0, y0] = pt(fromDeg)
    const [x1, y1] = pt(toDeg)
    return `M ${x0.toFixed(2)} ${y0.toFixed(2)} A ${R} ${R} 0 ${toDeg - fromDeg > 180 ? 1 : 0} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`
  }
  const edges = [min, ...B.map((b) => b.to)]
  const toneAt = (B.find((b) => value <= b.to) ?? B[B.length - 1]).tone
  const hand = "color-mix(in oklab, var(--foreground) 19%, var(--surface))"
  const [minX, minY] = pt(135)
  const [maxX] = pt(405)
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg viewBox="0 0 200 200" width={size} height={size} aria-hidden>
        {/* the crosshair: dashed hairlines through the pivot (level with the
            hand's hole), poking just past the dial's edges */}
        <line
          x1={100 - R - SW / 2 - 9}
          x2={100 + R + SW / 2 + 9}
          y1="100"
          y2="100"
          stroke="var(--chart-grid)"
          strokeWidth="1"
          strokeDasharray="2 4"
        />
        <line
          x1="100"
          x2="100"
          y1={100 - R - SW / 2 - 9}
          y2="132"
          stroke="var(--chart-grid)"
          strokeWidth="1"
          strokeDasharray="2 4"
        />
        {B.map((b, i) => {
          const from = angleOf((edges[i] - min) / span) + CAP + (i === 0 ? 0 : GAP)
          const to = angleOf((b.to - min) / span) - CAP - (i === B.length - 1 ? 0 : GAP)
          if (to <= from) return null
          return <path key={i} d={arc(from, to)} fill="none" stroke={TONE[b.tone]} strokeWidth={SW} strokeLinecap="round" />
        })}
        {/* the hand + the ring marker rotate together to the value. The hand is
            the reference shape: ONE piece, a rounded tip tapering into a round
            base with a cut-away hole (fill-rule evenodd punches it out). The
            ring is larger than the arc is thick, so it reads as a stroked
            circle SITTING ON the band, not a cut-out.

            Both go while `pending`: the bands are the SCALE and stay true before
            anyone has answered, but a needle has to point somewhere, and on the
            floor it points at the worst answer available. */}
        <g
          className="transition-transform duration-500"
          style={{
            transform: `rotate(${angleOf(t)}deg)`,
            transformOrigin: "100px 100px",
            opacity: pending ? 0 : 1,
          }}
        >
          <path
            d={`M 1.9 -10.3 L ${R - 30} -2.3 A 2.3 2.3 0 0 1 ${R - 30} 2.3 L 1.9 10.3 A 10.5 10.5 0 1 1 1.9 -10.3 Z M 0 -5.3 A 5.3 5.3 0 1 0 0 5.3 A 5.3 5.3 0 1 0 0 -5.3 Z`}
            transform="translate(100 100)"
            fill={hand}
            fillRule="evenodd"
          />
          {/* the marker: a small surface dot in a tone ring in a SURFACE ring,
              so it reads as cut out of whatever band it sits over */}
          <circle cx={100 + R} cy={100} r="8" fill="none" stroke="var(--surface)" strokeWidth="2.5" />
          <circle cx={100 + R} cy={100} r="5" fill="var(--surface)" stroke={TONE[toneAt]} strokeWidth="3.5" />
        </g>
      </svg>
      {/* the value sits level with the arc's open ends, between the min / max */}
      <div
        className="pointer-events-none absolute inset-x-0 flex -translate-y-1/2 flex-col items-center"
        style={{ top: "77%" }}
      >
        <span
          className="leading-none font-semibold tracking-[-0.02em] tabular-nums text-foreground"
          style={{ fontSize: Math.round(size * 0.23) }}
        >
          {display !== undefined ? display : pending ? null : full(value, fmt)}
        </span>
        {label && <span className="mt-1.5 text-xs font-medium text-muted-foreground">{label}</span>}
      </div>
      <span
        className="absolute -translate-x-1/2 text-[11px] leading-none font-medium tabular-nums text-[var(--icon)]"
        style={{ left: `${(minX / 200) * 100}%`, top: `${((minY + 14) / 200) * 100}%` }}
      >
        {compact(min, fmt)}
      </span>
      <span
        className="absolute -translate-x-1/2 text-[11px] leading-none font-medium tabular-nums text-[var(--icon)]"
        style={{ left: `${(maxX / 200) * 100}%`, top: `${((minY + 14) / 200) * 100}%` }}
      >
        {compact(max, fmt)}
      </span>
    </div>
  )
}

// ---- 10 · MultiLineChart: several entities over time -----------------------

/** N distinct series over time in the categorical palette, with a legend and a
    hover crosshair that reads every series at the hovered x. */
export function MultiLineChart({
  series,
  labels,
  fmt,
  height = 220,
}: {
  /** `color` overrides the categorical palette for that series: an
   *  experiment's lines wear their variants' inks (2026-10-21) */
  series: { name: string; values: number[]; color?: string }[]
  labels: string[]
  fmt?: Fmt
  height?: number
}) {
  const wrap = React.useRef<HTMLDivElement>(null)
  const { tip, move, hide } = useTip(wrap)
  const [hoverX, setHoverX] = React.useState<number | null>(null)
  const W = 640
  const H = height
  const padT = 10
  const padB = 6
  const max = Math.max(...series.flatMap((s) => s.values), 0)
  const ticks = niceTicks(max, 4)
  const top = ticks[ticks.length - 1]
  const n = labels.length
  const xOf = (i: number) => (n <= 1 ? W / 2 : (i / (n - 1)) * W)
  const yOf = (v: number) => padT + (1 - v / top) * (H - padT - padB)
  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const r = wrap.current?.getBoundingClientRect()
    if (!r) return
    const i = Math.max(0, Math.min(n - 1, Math.round(((e.clientX - r.left) / r.width) * (n - 1))))
    setHoverX(i)
    move(
      e,
      <span className="flex flex-col gap-1">
        <span className="mb-0.5 font-semibold text-foreground">{labels[i]}</span>
        {series.map((s, si) => (
          <TipRow key={s.name} color={(s.color ?? CAT[si % CAT.length])} label={s.name} value={full(s.values[i], fmt)} />
        ))}
      </span>
    )
  }
  return (
    <div className="flex flex-col gap-3.5">
      <div className="flex gap-2.5">
        <div className="flex shrink-0 flex-col justify-between text-right text-xs tabular-nums text-muted-foreground" style={{ height: H, paddingTop: padT, paddingBottom: padB }}>
          {[...ticks].reverse().map((t) => (
            <span key={t} className="-translate-y-1/2 first:translate-y-0 last:translate-y-0 leading-none">{compact(t, fmt)}</span>
          ))}
        </div>
        <div ref={wrap} className="relative min-w-0 flex-1" onPointerMove={onMove} onPointerLeave={() => { setHoverX(null); hide() }}>
          <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" width="100%" height={H} className="overflow-visible">
            {ticks.map((t) => (
              <line key={t} x1="0" x2={W} y1={yOf(t)} y2={yOf(t)} stroke="var(--chart-grid)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
            ))}
            {series.map((s, si) => (
              <path key={s.name} d={smoothPath(s.values.map((v, i) => [xOf(i), yOf(v)] as const))} fill="none" stroke={(s.color ?? CAT[si % CAT.length])} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
            ))}
            {hoverX !== null && (
              <>
                <line x1={xOf(hoverX)} x2={xOf(hoverX)} y1={padT} y2={H - padB} stroke="var(--chart-axis)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
                {series.map((s, si) => (
                  <circle key={s.name} cx={xOf(hoverX)} cy={yOf(s.values[hoverX])} r="4" fill={(s.color ?? CAT[si % CAT.length])} stroke="var(--surface)" strokeWidth="2" vectorEffect="non-scaling-stroke" />
                ))}
              </>
            )}
          </svg>
          <Tip tip={tip} />
        </div>
      </div>
      <div className="flex gap-2.5">
        <span className="shrink-0" style={{ width: `${String(compact(top, fmt)).length * 7 + 8}px` }} />
        <div className="flex min-w-0 flex-1 justify-between text-xs text-muted-foreground">
          {labels.map((l, i) => (
            <span key={i} className={cn(i === 0 && "text-left", i === labels.length - 1 && "text-right")}>{l}</span>
          ))}
        </div>
      </div>
      <Legend items={series.map((s, si) => ({ color: (s.color ?? CAT[si % CAT.length]), label: s.name, shape: "line" as const }))} />
    </div>
  )
}

// ---- 11 · StackedColumns: composition over time ----------------------------

/** Columns over a time/category axis, each split into stacked categorical
    segments (2px surface gaps). Hover a column for its full breakdown + total. */
export function StackedColumns({
  data,
  series,
  fmt,
  height = 220,
}: {
  data: { label: React.ReactNode; values: number[] }[]
  series: string[]
  fmt?: Fmt
  height?: number
}) {
  const wrap = React.useRef<HTMLDivElement>(null)
  const { tip, move, hide } = useTip(wrap)
  const totals = data.map((d) => d.values.reduce((a, b) => a + b, 0))
  const ticks = niceTicks(Math.max(...totals, 0))
  const top = ticks[ticks.length - 1]
  return (
    <div className="flex flex-col gap-3">
      <div ref={wrap} className="relative flex gap-2.5" style={{ height }}>
        <div className="flex w-9 shrink-0 flex-col justify-between py-[2px] text-right text-xs tabular-nums text-muted-foreground">
          {[...ticks].reverse().map((t) => (
            <span key={t} className="-translate-y-1/2 first:translate-y-0 last:translate-y-0 leading-none">{compact(t, fmt)}</span>
          ))}
        </div>
        <div className="relative flex-1">
          {ticks.map((t) => (
            <div key={t} className="absolute inset-x-0 h-px bg-[var(--chart-grid)]" style={{ bottom: `${(t / top) * 100}%` }} />
          ))}
          <div className="absolute inset-0 flex items-end justify-around gap-2">
            {data.map((d, i) => (
              <div
                key={i}
                className="flex h-full flex-1 items-end justify-center"
                onPointerMove={(e) =>
                  move(
                    e,
                    <span className="flex flex-col gap-1">
                      <span className="mb-0.5 font-semibold text-foreground">{d.label}</span>
                      {series.map((s, si) => (
                        <TipRow key={s} color={CAT[si % CAT.length]} label={s} value={full(d.values[si] ?? 0, fmt)} />
                      ))}
                      <span className="mt-0.5 flex items-center gap-2 border-t border-border pt-1 text-muted-foreground">
                        Total<b className="ml-auto font-semibold tabular-nums text-foreground">{full(totals[i], fmt)}</b>
                      </span>
                    </span>
                  )
                }
                onPointerLeave={hide}
              >
                <div className="flex h-full w-full max-w-[44px] flex-col-reverse gap-[2px]">
                  {d.values.map((v, si) => (
                    <div
                      key={si}
                      className="w-full [corner-shape:superellipse(1.5)] first:rounded-b-[4px] last:rounded-t-[4px]"
                      style={{ height: `${(v / top) * 100}%`, background: CAT[si % CAT.length] }}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
        <Tip tip={tip} />
      </div>
      <div className="flex gap-2.5">
        <span className="w-9 shrink-0" />
        <div className="flex flex-1 justify-around gap-2">
          {data.map((d, i) => (
            <span key={i} className="flex-1 truncate text-center text-xs text-muted-foreground">{d.label}</span>
          ))}
        </div>
      </div>
      <Legend items={series.map((s, si) => ({ color: CAT[si % CAT.length], label: s }))} />
    </div>
  )
}

// ---- 12 · HeatGrid: value on a grid (a heat map) -----------------------------
// (★ RENAMED 2026-10-20 from `[client]`: a chart named like a client made every
//    copy of the kit cut for another client carry that client's name in code)

/** A row×col grid of cells shaded on the sequential brand ramp (light→dark =
    low→high). Great for activity (day×hour), cohort retention, correlation. */
export function HeatGrid({
  rows,
  cols,
  data,
  fmt,
  max: maxProp,
}: {
  rows: string[]
  cols: string[]
  data: number[][]
  fmt?: Fmt
  max?: number
}) {
  const wrap = React.useRef<HTMLDivElement>(null)
  const { tip, move, hide } = useTip(wrap)
  const max = maxProp ?? Math.max(...data.flat(), 1)
  const hue = (v: number) => `color-mix(in oklab, var(--chart-brand) ${(10 + 85 * (v / max)).toFixed(1)}%, var(--surface))`
  return (
    <div ref={wrap} className="relative flex flex-col gap-4">
      <div className="grid gap-[3px]" style={{ gridTemplateColumns: `auto repeat(${cols.length}, minmax(0,1fr))` }}>
        <span />
        {cols.map((c) => (
          <span key={c} className="pb-0.5 text-center text-[11px] text-muted-foreground">{c}</span>
        ))}
        {rows.map((rlabel, r) => (
          <React.Fragment key={rlabel}>
            <span className="flex items-center justify-end pr-2 text-[11px] whitespace-nowrap text-muted-foreground">{rlabel}</span>
            {cols.map((clabel, c) => {
              const v = data[r]?.[c] ?? 0
              return (
                <div
                  key={clabel}
                  className="aspect-square rounded-[6px] [corner-shape:superellipse(1.5)] transition-transform duration-150 hover:scale-[1.08]"
                  style={{ background: hue(v) }}
                  onPointerMove={(e) => move(e, <TipRow color={hue(v)} label={`${rlabel} · ${clabel}`} value={full(v, fmt)} />)}
                  onPointerLeave={hide}
                />
              )
            })}
          </React.Fragment>
        ))}
      </div>
      <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
        <span>Less</span>
        <span className="h-2.5 w-28 rounded-full" style={{ background: "linear-gradient(90deg, color-mix(in oklab, var(--chart-brand) 10%, var(--surface)), var(--chart-brand))" }} />
        <span>More</span>
      </div>
      <Tip tip={tip} />
    </div>
  )
}

// ---- shared: legend + smooth path ------------------------------------------

function Legend({
  items,
}: {
  items: { color: string; label: React.ReactNode; shape?: "dot" | "line"; dashed?: boolean }[]
}) {
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5">
      {items.map((it, i) => (
        <span key={i} className="flex items-center gap-2 text-sm text-muted-foreground">
          {it.dashed ? (
            <span className="inline-flex h-[3px] w-4 items-center gap-[3px]" aria-hidden>
              <span className="h-[3px] w-1 rounded-full" style={{ background: it.color }} />
              <span className="h-[3px] w-1 rounded-full" style={{ background: it.color }} />
            </span>
          ) : (
            <Swatch color={it.color} shape={it.shape} />
          )}
          {it.label}
        </span>
      ))}
    </div>
  )
}

/** Cardinal-spline smoothing through points → an SVG path. */
export function smoothPath(pts: readonly (readonly [number, number])[]) {
  if (pts.length < 2) return pts.length ? `M${pts[0][0]},${pts[0][1]}` : ""
  const t = 0.18
  const d = [`M${pts[0][0]},${pts[0][1]}`]
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i]
    const p1 = pts[i]
    const p2 = pts[i + 1]
    const p3 = pts[i + 2] ?? p2
    const c1x = p1[0] + (p2[0] - p0[0]) * t
    const c1y = p1[1] + (p2[1] - p0[1]) * t
    const c2x = p2[0] - (p3[0] - p1[0]) * t
    const c2y = p2[1] - (p3[1] - p1[1]) * t
    d.push(`C${c1x.toFixed(2)},${c1y.toFixed(2)} ${c2x.toFixed(2)},${c2y.toFixed(2)} ${p2[0].toFixed(2)},${p2[1].toFixed(2)}`)
  }
  return d.join(" ")
}

// ---- 12 · ScatterChart: two measures per item, read as quadrants -----------

/* ★ ADDED 2026-09-21 for the [client] readout's "attention against value"
   view: every element of a page placed by how many sessions clicked it
   (across) and the revenue per session it carried (up). Dashed medians on
   both axes cut the plot into quadrants, so the reading is where a mark SITS
   rather than what its two numbers are: plenty of attention and no value is
   the corner a promo bar lands in. The marks are numbered discs, so a table
   under the chart can name them by number instead of the plot carrying seven
   labels; hovering one names it.

   Marks that would overprint (three elements with $0 on the floor, a few
   sessions apart) are lifted off each other one diameter at a time, in x
   order, so every number stays legible. That is a drawing decision, not a
   data one: the tooltip still reports the true values. */
export function ScatterChart({
  points,
  xLabel = "x",
  yLabel = "y",
  fmtX,
  fmtY,
  height = 240,
  medians = true,
  corners,
}: {
  points: { label: React.ReactNode; x: number; y: number; n?: React.ReactNode }[]
  xLabel?: React.ReactNode
  yLabel?: React.ReactNode
  fmtX?: Fmt
  fmtY?: Fmt
  height?: number
  /** dashed median lines on both axes, so the plot reads as four quadrants */
  medians?: boolean
  /** small captions in the plot's corners ("plenty of attention · high value") */
  corners?: { tl?: React.ReactNode; tr?: React.ReactNode; bl?: React.ReactNode; br?: React.ReactNode }
}) {
  const wrap = React.useRef<HTMLDivElement>(null)
  const { tip, move, hide } = useTip(wrap)
  const [active, setActive] = React.useState<number | null>(null)
  const [plotW, setPlotW] = React.useState(0)
  React.useEffect(() => {
    const el = wrap.current
    if (!el || !window.ResizeObserver) return
    const ro = new ResizeObserver((es) => setPlotW(es[0].contentRect.width))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  const xt = niceTicks(Math.max(...points.map((p) => p.x), 0), 4)
  const yt = niceTicks(Math.max(...points.map((p) => p.y), 0), 4)
  const xTop = xt[xt.length - 1] || 1
  const yTop = yt[yt.length - 1] || 1
  const R = 11
  const px = (x: number) => (x / xTop) * plotW
  const py = (y: number) => (1 - y / yTop) * height
  const pos = points.map((p, i) => ({ i, x: px(p.x), y: py(p.y) }))
  const placed: { x: number; y: number }[] = []
  for (const m of [...pos].sort((a, b) => a.x - b.x)) {
    let guard = 0
    while (guard++ < 12 && placed.some((q) => Math.hypot(q.x - m.x, q.y - m.y) < R * 2 + 2)) m.y -= R * 2 + 2
    placed.push(m)
  }
  const median = (vs: number[]) => {
    const s = [...vs].sort((a, b) => a - b)
    const mid = Math.floor(s.length / 2)
    return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2
  }
  const mx = median(points.map((p) => p.x))
  const my = median(points.map((p) => p.y))
  const corner = "pointer-events-none absolute text-[11px] leading-none text-muted-foreground"
  return (
    <div className="flex flex-col gap-4">
      <div className="flex gap-2.5" style={{ height }}>
        <div className="flex w-10 shrink-0 flex-col justify-between text-right text-xs tabular-nums text-muted-foreground">
          {[...yt].reverse().map((t) => (
            <span key={t} className="-translate-y-1/2 leading-none first:translate-y-0 last:translate-y-0">
              {compact(t, fmtY)}
            </span>
          ))}
        </div>
        <div
          ref={wrap}
          className="relative min-w-0 flex-1"
          onPointerLeave={() => {
            setActive(null)
            hide()
          }}
        >
          {yt.map((t) => (
            <div key={t} className="absolute inset-x-0 h-px bg-[var(--chart-grid)]" style={{ bottom: `${(t / yTop) * 100}%` }} />
          ))}
          {medians && (
            <>
              <div className="absolute inset-y-0 border-l border-dashed border-[var(--chart-axis)]" style={{ left: `${(mx / xTop) * 100}%` }} />
              <div className="absolute inset-x-0 border-t border-dashed border-[var(--chart-axis)]" style={{ bottom: `${(my / yTop) * 100}%` }} />
            </>
          )}
          {corners?.tl && <span className={cn(corner, "top-2 left-2")}>{corners.tl}</span>}
          {corners?.tr && <span className={cn(corner, "top-2 right-2 text-right")}>{corners.tr}</span>}
          {corners?.bl && <span className={cn(corner, "bottom-7 left-2")}>{corners.bl}</span>}
          {corners?.br && <span className={cn(corner, "right-2 bottom-7 text-right")}>{corners.br}</span>}
          {plotW > 0 &&
            pos.map((m) => {
              const p = points[m.i]
              return (
                <button
                  type="button"
                  key={m.i}
                  className={cn(
                    "absolute grid size-[22px] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full [corner-shape:round] text-[11px] font-semibold text-white transition-opacity",
                    active !== null && active !== m.i && "opacity-40"
                  )}
                  style={{ left: m.x, top: m.y, background: "var(--chart-brand)", boxShadow: "0 0 0 2px var(--surface)" }}
                  aria-label={`${typeof p.label === "string" ? p.label : ""}: ${full(p.x, fmtX)}, ${full(p.y, fmtY)}`}
                  onPointerMove={(e) => {
                    setActive(m.i)
                    move(
                      e,
                      <span className="flex flex-col gap-1">
                        <span className="mb-0.5 font-semibold text-foreground">{p.label}</span>
                        <TipRow color="var(--chart-brand)" label={xLabel} value={full(p.x, fmtX)} />
                        <TipRow color="var(--chart-brand-2)" label={yLabel} value={full(p.y, fmtY)} />
                      </span>
                    )
                  }}
                >
                  {p.n ?? m.i + 1}
                </button>
              )
            })}
          <Tip tip={tip} />
        </div>
      </div>
      {/* the x axis: ticks under the plot, then what the two axes are */}
      <div className="flex gap-2.5">
        <span className="w-10 shrink-0" />
        <div className="relative h-4 flex-1 text-xs tabular-nums text-muted-foreground">
          {xt.map((t, i) => (
            <span
              key={t}
              className={cn("absolute leading-none", i === 0 ? "" : i === xt.length - 1 ? "-translate-x-full" : "-translate-x-1/2")}
              style={{ left: `${(t / xTop) * 100}%` }}
            >
              {compact(t, fmtX)}
            </span>
          ))}
        </div>
      </div>
      <div className="flex gap-2.5">
        <span className="w-10 shrink-0" />
        <span className="text-xs text-muted-foreground">
          Across: {xLabel} · Up: {yLabel}
        </span>
      </div>
    </div>
  )
}

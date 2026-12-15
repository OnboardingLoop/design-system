import * as React from "react"

import { cn } from "@/lib/utils"
import { Icon, type IconName } from "../base/icon"
import { Chip, StatusBadge } from "./chip"

/* ============================================================================
   READING AN EXPERIMENT: the parts every A/B readout is built from.

   Built 2026-10-21 for [client]'s Experiments section, whose first build put
   every number the statistics produce on the screen at once (p, adjusted p,
   95% interval, "causal", "conditional", base C / V) in a table per tab. The
   redesign's rule is that a regular store owner reads THREE things about any
   difference, in this order, and these parts draw exactly those:

     WHO          which version a number belongs to. One ink per arm, the same
                  on every chart, map and funnel: the control is grey (it is
                  the baseline, not a contender), the first variant is the
                  brand, the next ones take the categorical palette.
     HOW MUCH     the change against the control, signed, coloured only when
                  it is a real difference.
     HOW SURE     the verdict in words (Clear win / Clear loss / Too close to
                  call / Not enough data) and the likely range drawn as a bar
                  across zero. If the bar crosses the zero line, the test
                  cannot tell the two apart yet, and the picture says so
                  before any p-value would.

   The statistics still exist; a host shows them behind a "Show the math"
   switch. Nothing here computes them: a host hands in the lift and its range.
   ========================================================================== */

/** the control's ink: a mid grey that stays mid in dark mode */
export const CONTROL_INK = "color-mix(in oklab, var(--foreground) 32%, var(--surface))"
const VARIANT_INKS = ["var(--chart-brand)", "var(--chart-cat-1)", "var(--chart-cat-3)", "var(--chart-cat-4)"]

/** arm 0 is the control, every arm after it a variant */
export function armInk(i: number) {
  return i === 0 ? CONTROL_INK : VARIANT_INKS[(i - 1) % VARIANT_INKS.length]
}

export function ArmDot({ i, className }: { i: number; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn("inline-block size-2.5 shrink-0 rounded-full [corner-shape:round]", className)}
      style={{ background: armInk(i) }}
    />
  )
}

export type Arm = { name: string; sessions?: number }

/** the key: every arm's dot, name and size, in one row */
export function ArmKey({ arms, unit = "visitors", className }: { arms: Arm[]; unit?: string; className?: string }) {
  return (
    <div className={cn("flex flex-wrap items-center gap-x-5 gap-y-1.5", className)} data-arm-key>
      {arms.map((a, i) => (
        <span key={a.name} className="flex items-center gap-2 text-sm leading-5">
          <ArmDot i={i} />
          <span className="font-semibold text-foreground">{a.name}</span>
          {i === 0 && a.name.toLowerCase() !== "control" && <span className="text-muted-foreground">(control)</span>}
          {a.sessions != null && (
            <span className="text-muted-foreground tabular-nums">
              {a.sessions.toLocaleString("en-US")} {unit}
            </span>
          )}
        </span>
      ))}
    </div>
  )
}

/* ---- the verdict ------------------------------------------------------------ */

export type Verdict = "win" | "loss" | "flat" | "early"

/** the four answers, in the words a store owner uses */
export const VERDICT_WORDS: Record<Verdict, string> = {
  win: "Clear win",
  loss: "Clear loss",
  flat: "Too close to call",
  early: "Not enough data",
}

const VERDICT_ICON: Record<Verdict, IconName> = {
  win: "trending-up",
  loss: "trending-down",
  flat: "arrows-horizontal",
  early: "hourglass",
}

/** a win and a loss are toned; the other two are facts about the test, not
 *  results, so they stay neutral and never read as an alarm */
export function VerdictChip({
  verdict,
  children,
  size = "md",
  className,
}: {
  verdict: Verdict
  /** the words, when a host says it differently ("Variation 1 wins") */
  children?: React.ReactNode
  size?: "sm" | "md"
  className?: string
}) {
  const words = children ?? VERDICT_WORDS[verdict]
  if (verdict === "win" || verdict === "loss")
    return (
      <StatusBadge
        tone={verdict === "win" ? "success" : "destructive"}
        icon={VERDICT_ICON[verdict]}
        size={size}
        className={cn("whitespace-nowrap", className)}
        data-verdict={verdict}
      >
        {words}
      </StatusBadge>
    )
  return (
    <Chip size={size} variant="neutral" className={cn("gap-1 whitespace-nowrap", className)} data-verdict={verdict}>
      <Icon name={VERDICT_ICON[verdict]} size={size === "sm" ? 11 : 13} className="shrink-0" />
      {words}
    </Chip>
  )
}

/* ---- how much --------------------------------------------------------------- */

/** "+6.9%", coloured only when the verdict says the difference is real */
export function fmtLift(lift: number, digits = 1) {
  const v = Math.round(lift * 1000) / 10
  const s = Math.abs(v).toFixed(digits)
  return `${v > 0 ? "+" : v < 0 ? "−" : ""}${s}%`
}

export function ChangeValue({ lift, verdict, className }: { lift: number; verdict: Verdict; className?: string }) {
  return (
    <span
      className={cn(
        "font-semibold tabular-nums whitespace-nowrap",
        verdict === "win" ? "text-success" : verdict === "loss" ? "text-destructive" : "text-muted-foreground",
        className
      )}
      data-change={verdict}
    >
      {fmtLift(lift)}
    </span>
  )
}

/* ---- how sure: the likely range --------------------------------------------
   A track with zero in the middle (a dashed rule), the range as a bar and the
   measured change as a dot on it. `span` is what each half of the track
   stands for (0.2 = ±20%), so a column of ranges shares one scale; a range
   past the edge is clipped and its end squared off, which is itself a
   message: this one is wide. */
export function LikelyRange({
  lift,
  lo,
  hi,
  verdict,
  span = 0.2,
  className,
}: {
  lift: number
  lo: number
  hi: number
  verdict: Verdict
  span?: number
  className?: string
}) {
  const x = (v: number) => 50 + (Math.max(-span, Math.min(span, v)) / span) * 50
  const ok = Number.isFinite(lo) && Number.isFinite(hi)
  const ink = verdict === "win" ? "var(--success)" : verdict === "loss" ? "var(--destructive)" : "var(--muted-foreground)"
  return (
    <span
      aria-hidden="true"
      data-likely-range={verdict}
      className={cn("relative inline-block h-3.5 w-[88px] shrink-0", className)}
    >
      {/* the track and the zero rule */}
      <span className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-border" />
      <span className="absolute top-0 bottom-0 left-1/2 border-l border-dashed border-border-strong" />
      {ok && (
        <>
          <span
            className="bp-grow-x absolute top-1/2 h-1.5 -translate-y-1/2 rounded-full [corner-shape:round]"
            style={{
              left: `${x(lo)}%`,
              width: `${Math.max(2, x(hi) - x(lo))}%`,
              background: `color-mix(in srgb, ${ink} 34%, transparent)`,
              transformOrigin: "50% 50%",
            }}
          />
          <span
            className="bp-pop-in absolute top-1/2 size-2 -translate-x-1/2 -translate-y-1/2 rounded-full [corner-shape:round] border-[1.5px] border-surface"
            style={{ left: `${x(lift)}%`, background: ink }}
          />
        </>
      )}
    </span>
  )
}

/* ============================================================================
   CompareBars: one row per thing (a page, a section, an element), one bar per
   arm inside it, and a TAIL beside each variant's bar for its change.

   It replaces a chart AND the table under it: the first build drew every
   page twice, once as bars and once as a row of nine numbers. Here the bars
   are the row. Each arm is a line of the row, so a variant's change sits on
   the same line as its own bar and a three-arm test reads the same as a
   two-arm one.

   Motion: each bar grows from the axis on its own beat, row by row and arm
   by arm, so a tab arriving builds in rather than appearing as a slab.
   ========================================================================== */

export type CompareRow = {
  id: string
  label: React.ReactNode
  /** a second, quieter line under the label (a URL, a selector) */
  sub?: React.ReactNode
  /** per arm, arm 0 first; null = not measured in that arm */
  values: (number | null)[]
  /** the formatted value at each bar's tip; defaults to the number */
  shown?: React.ReactNode[]
  /** per arm, what sits at the end of that arm's line (arm 0's is usually
   *  empty: the control is what the others are measured against) */
  tails?: React.ReactNode[]
  /** a control in the label column (hide this row) */
  aside?: React.ReactNode
  /** dims the row: nothing about it is a clear difference */
  quiet?: boolean
}

export function CompareBars({
  rows,
  head,
  tailHead,
  max: maxProp,
  labelWidth = 240,
  tailWidth = 196,
  className,
}: {
  rows: CompareRow[]
  /** the column heads: what the rows are, what the bars measure */
  head?: [React.ReactNode, React.ReactNode]
  tailHead?: React.ReactNode
  max?: number
  labelWidth?: number
  tailWidth?: number
  className?: string
}) {
  const max = maxProp ?? Math.max(...rows.flatMap((r) => r.values.map((v) => v ?? 0)), 0)
  const cols = `minmax(0, ${labelWidth}px) minmax(120px, 1fr) ${tailWidth}px`
  return (
    <div className={cn("@container flex flex-col", className)} data-compare-bars>
      {head && (
        <div
          className="grid items-end gap-x-5 border-b border-border pb-2 text-xs leading-4 font-semibold text-muted-foreground"
          style={{ gridTemplateColumns: cols }}
        >
          <span>{head[0]}</span>
          <span>{head[1]}</span>
          <span className="text-right">{tailHead}</span>
        </div>
      )}
      {rows.map((r, ri) => (
        <div
          key={r.id}
          data-compare-row={r.id}
          className={cn(
            "bp-anim-rise grid items-start gap-x-5 border-b border-border py-3 last:border-b-0 transition-opacity",
            r.quiet && "opacity-70"
          )}
          style={{ gridTemplateColumns: cols, animationDelay: `${Math.min(ri, 10) * 45}ms` }}
        >
          <span className="flex min-w-0 items-start gap-2">
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="truncate text-sm leading-5 font-medium text-foreground">{r.label}</span>
              {r.sub && <span className="truncate text-xs leading-4 text-muted-foreground">{r.sub}</span>}
            </span>
            {r.aside}
          </span>
          <span className="flex min-w-0 flex-col">
            {r.values.map((v, ai) => {
              const pct = v == null || max <= 0 ? 0 : (v / max) * 100
              return (
                <span key={ai} className="flex h-5 min-w-0 items-center gap-2" data-arm={ai}>
                  <span className="relative h-2.5 min-w-0 flex-1">
                    {v != null && (
                      <span
                        className="bp-grow-x absolute inset-y-0 left-0 rounded-full [corner-shape:round]"
                        style={{
                          width: `max(${pct}%, 3px)`,
                          background: armInk(ai),
                          animationDelay: `${120 + Math.min(ri, 10) * 45 + ai * 70}ms`,
                        }}
                      />
                    )}
                  </span>
                  <span className="w-[64px] shrink-0 text-right text-xs leading-4 text-foreground tabular-nums">
                    {v == null ? <span className="text-muted-foreground">none</span> : (r.shown?.[ai] ?? v)}
                  </span>
                </span>
              )
            })}
          </span>
          <span className="flex min-w-0 flex-col">
            {r.values.map((_, ai) => (
              <span key={ai} className="flex h-5 min-w-0 items-center justify-end gap-2">
                {r.tails?.[ai]}
              </span>
            ))}
          </span>
        </div>
      ))}
    </div>
  )
}

/* ============================================================================
   ContributionBars: where a total change came from, as a diverging bar per
   part around a centre line (the Funnel tab's "what moved revenue per
   session"). Gains grow right in the success ink, losses left in the
   destructive ink; the signed value closes each row.
   ========================================================================== */

export function ContributionBars({
  rows,
  className,
}: {
  rows: { id: string; label: React.ReactNode; value: number; quiet?: boolean }[]
  className?: string
}) {
  const max = Math.max(...rows.map((r) => Math.abs(r.value)), 0.0001)
  return (
    <div className={cn("flex flex-col", className)} data-contribution>
      {rows.map((r, i) => {
        const w = (Math.abs(r.value) / max) * 50
        const up = r.value >= 0
        return (
          <div
            key={r.id}
            data-contribution-row={r.id}
            className="bp-anim-rise grid grid-cols-[minmax(0,200px)_minmax(0,1fr)_64px] items-center gap-x-4 py-1.5"
            style={{ animationDelay: `${i * 50}ms` }}
          >
            <span className="truncate text-sm leading-5 text-foreground">{r.label}</span>
            <span className="relative h-3">
              <span className="absolute top-[-4px] bottom-[-4px] left-1/2 border-l border-border-strong" />
              <span
                className="bp-grow-x absolute inset-y-0 rounded-full [corner-shape:round]"
                style={{
                  ...(up ? { left: "50%" } : { right: "50%" }),
                  width: `max(${w}%, 2px)`,
                  transformOrigin: up ? "left center" : "right center",
                  background: r.quiet ? CONTROL_INK : up ? "var(--success)" : "var(--destructive)",
                  opacity: r.quiet ? 0.7 : 0.85,
                  animationDelay: `${140 + i * 50}ms`,
                }}
              />
            </span>
            <span
              className={cn(
                "text-right text-sm leading-5 font-semibold tabular-nums",
                r.quiet ? "text-muted-foreground" : up ? "text-success" : "text-destructive"
              )}
            >
              {fmtLift(r.value)}
            </span>
          </div>
        )
      })}
    </div>
  )
}

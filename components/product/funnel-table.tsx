import * as React from "react"

import { cn } from "@/lib/utils"
import { Card, CardHeader, CardSurface } from "../base/card"
import { Icon } from "../base/icon"
import { StatusBadge } from "./chip"
import { InfoTip } from "./tooltip"

/* ============================================================================
   The analytics funnel as a PRODUCT SURFACE, not a plot.

   Distinct from the chart kit's <FunnelChart>, which is a bare column plot with
   floating conversion chips. This is the funnel you work in: three bands read
   across every step —

     header band   the step number + name
     plot band     the drawn column, over a y-axis of user counts
     footer band   Completed / Abandoned, each with its rate pill

   Ported from the Figma "Funnel step1". <FunnelSurfaces> at the bottom of this
   file is the layout; the three band parts above it are shared, so a second
   layout can be tried without redrawing a step.

   COLOUR: a funnel has exactly two things to say, so it carries exactly two
   colours. Converted is the chart's own series colour (--chart-brand, which is
   the brand, so the funnel re-skins with the client); lost is --warning. The
   column's track carries the SAME warning hue at a rising strength, so the
   growing orange behind each column is the abandonment itself, and the pills
   underneath name it. Never a third hue — a funnel with three colours has
   stopped being a funnel.
   ========================================================================== */

export type FunnelStep = {
  /** the stage name, e.g. "Add to Cart" */
  label: React.ReactNode
  /** users who completed this stage (the big green figure) */
  completed: React.ReactNode
  /** share of the funnel's entry that completed, e.g. "43%" */
  completedRate: React.ReactNode
  /** users lost at this stage (the big orange figure) */
  abandoned: React.ReactNode
  /** share lost against the previous stage, e.g. "33%" */
  abandonedRate: React.ReactNode
  /** how tall the drawn column stands, 0–1 of the plot. Passed rather than
   *  derived so the drawn shape and the figures can be authored separately
   *  (the fixture's columns are the designer's, not a linear read of the
   *  counts); wire it to `completed / entry` once the data is real. */
  fill: number
  /** THE STEP THAT IS THE LOSS. A funnel whose last stage is "Abandoned Cart"
   *  is naming what did NOT happen, so it gets no column to be proud of: the
   *  track is drawn hatched and empty, at both sizes (Bal, 2026-09-13, the
   *  portal's Cart Abandonment card: "the last step is abandoned cart, so it's
   *  completely empty"). No chip and no benchmark ride it either. */
  loss?: boolean
  /** ★ THE BENCHMARK (Bal, 2026-09-13): where a typical store's column stands at
   *  this step, on the same 0–1 scale as `fill`, drawn across the column as a
   *  dashed rule with a small ring at each end. Above the green, this step is
   *  under-performing; below it, over. The entry step has none (it is 100% for
   *  every store). */
  benchmark?: number
  /** the revenue that walked out at this step ("$1.14M"). The drop-off pill on
   *  the column turns into it while the pointer is on the pill. */
  lost?: React.ReactNode
}

/** WHAT THE CHIP ON EACH COLUMN SAYS. Two readings of one step, and a funnel
 *  card shows one of them:
 *    · "drop"       the share lost at this step, in the loss colour, with the
 *                   trending-down glyph ([client].com's product page, where the
 *                   pill turns into what the fall cost on hover)
 *    · "remaining"  the share of the funnel's entry still here, in the converted
 *                   colour, on every column including the first (Bal, 2026-09-13,
 *                   the portal: "a chip within the green bar of each of the steps
 *                   that indicates the percentage remaining", as the live
 *                   product draws it) */
export type FunnelChip = "drop" | "remaining"

/* THE LOSS STEP'S HATCH, shared by both sizes so the empty column is one
   drawing. The stripes rise to the RIGHT ("/"), as the live product's Abandon
   Cart column draws them (-45deg: the gradient runs to the top-left, so its
   bands run the other way). `period` is the stripe spacing: the mini's tracks
   are a third the width of the big one's, so the same 9px there would read as
   a mesh here. */
function hatchStyle(period: number, strength: number): React.CSSProperties {
  return {
    background: `repeating-linear-gradient(-45deg, color-mix(in srgb, var(--warning) ${strength}%, transparent) 0 2px, transparent 2px ${period}px)`,
  }
}

/* the track's warning wash deepens step by step: nothing is lost at the entry
   (a neutral well), and every stage after it carries more of the hue */
function trackStyle(i: number, count: number): React.CSSProperties {
  if (i === 0)
    return {
      background: "linear-gradient(180deg, var(--subtle), var(--surface))",
      borderColor: "var(--subtle)",
    }
  // 15% at the first loss, easing to 25% by the last stage
  const a = count > 2 ? 0.15 + (0.1 * (i - 1)) / (count - 2) : 0.25
  return {
    background: `linear-gradient(180deg, color-mix(in srgb, var(--warning) ${Math.round(a * 100)}%, transparent), transparent)`,
    borderColor: "color-mix(in srgb, var(--warning) 32%, #fff)",
  }
}

/* the two figures under a column: a 12px caption, then the count with its rate
   pill pushed to the far edge */
function Metric({
  title,
  value,
  rate,
  tone,
}: {
  title: string
  value: React.ReactNode
  rate: React.ReactNode
  tone: "pos" | "neg"
}) {
  const color = tone === "pos" ? "var(--chart-brand)" : "var(--warning)"
  return (
    <div className="flex w-full flex-col">
      <span className="-mb-1 text-xs leading-5 font-semibold text-foreground">{title}</span>
      <div className="flex items-center justify-between gap-2 pt-1">
        <span className="text-md leading-5 font-semibold tabular-nums" style={{ color }}>
          {value}
        </span>
        {/* the DS status pill, re-toned to the funnel's own two colours and
            sized up to the figure it sits beside (its dot is off: the number
            to its left is already the subject) */}
        <StatusBadge
          dot={false}
          className="h-[26px] shrink-0 px-2.5 text-base"
          style={{
            background: `color-mix(in srgb, ${color} 12%, var(--surface))`,
            borderColor: `color-mix(in srgb, ${color} 32%, #fff)`,
            color: `color-mix(in srgb, ${color} 86%, #000)`,
          }}
        >
          {rate}
        </StatusBadge>
      </div>
    </div>
  )
}

/* ---- the three bands of one step, shared by both layouts --------------------
   A step is the same object either way: its number and name, its drawn column,
   and its two figures. What differs between the layouts is only the CHROME the
   step sits in — a shared table cell, or a surface of its own. */

export function StepHeader({ n, label }: { n: number; label: React.ReactNode }) {
  return (
    <div className="flex h-11 items-center gap-1">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-full [corner-shape:round] border border-neutral-500 bg-canvas text-xs leading-4 text-foreground tabular-nums">
        {n}
      </span>
      <span className="min-w-0 flex-1 px-2 text-xs leading-[15px] font-semibold text-foreground">{label}</span>
    </div>
  )
}

export function StepPlot({
  fill,
  i,
  count,
  step,
  hot,
  chip = "drop",
}: {
  fill: number
  i: number
  count: number
  /** the step itself: given one, the column carries its CHIP (see `chip`) and
   *  its BENCHMARK rule, when it has one */
  step?: FunnelStep
  /** hold the pill in its hovered state (it shows `lost`): a still that has to
   *  say what the hover says */
  hot?: boolean
  /** which reading the chip gives. "drop" skips the entry step, which loses
   *  nothing; "remaining" is on every column, the entry's 100% included. */
  chip?: FunnelChip
}) {
  // The two bars follow the SAME concentric rule as the card they sit in: the
  // track takes the house surface radius, and the fill inside it takes that
  // minus the 8px inset between them, so the green curve runs parallel to the
  // orange one instead of pinching at the corners.
  //
  // THE FILL'S HEIGHT READS `--step-fill` FIRST (2026-09-13): a host that
  // animates the funnel ([client].com's loop) writes the variable on the step,
  // and React's own height stays the resting value underneath it.
  const pct = Math.max(0, Math.min(1, fill)) * 100
  const loss = !!step?.loss
  const pill =
    step &&
    !loss &&
    (chip === "remaining" ? step.completedRate != null : i > 0 && step.abandonedRate != null)
  return (
    <div
      data-funnel-plot
      data-loss={loss ? "" : undefined}
      className="relative flex h-full flex-1 flex-col justify-end border p-2 [border-radius:var(--radius-surface)]"
      style={trackStyle(i, count)}
    >
      {!loss && step?.benchmark != null && <Benchmark at={step.benchmark} />}
      {loss ? (
        /* nobody completes the loss, so the whole well is the hatch: the same
           inset and inner radius a fill would take, so it sits in the track
           exactly where a column would have stood */
        <div
          data-funnel-hatch
          className="h-full w-full [border-radius:calc(var(--radius-surface)-8px)]"
          style={hatchStyle(18, 44)}
        />
      ) : (
        <div
          data-funnel-fill
          className="relative w-full [border-radius:calc(var(--radius-surface)-8px)]"
          style={{
            height: `var(--step-fill, ${pct}%)`,
            background: "linear-gradient(180deg, color-mix(in srgb, var(--chart-brand) 75%, #fff), var(--chart-brand))",
          }}
        >
          {pill &&
            (chip === "remaining" ? (
              <StepPill tone="gain">{step.completedRate}</StepPill>
            ) : (
              <StepPill tone="loss" icon hover={step.lost != null ? <>{step.lost} lost</> : undefined} hot={hot}>
                {step.abandonedRate}
              </StepPill>
            ))}
        </div>
      )}
    </div>
  )
}

/* ---- the drop-off pill ----
   Riding the top of the green, inside the orange (Bal, 2026-09-13: "a pill that
   has a percentage at the top of each of the green portions within the orange
   portion. That percentage shows the percentage of drop-off"). The funnel's own
   loss colour, the same re-toned status pill the figures under the column wear,
   with the trending-down glyph so it reads as a fall and not a share.

   On hover it says what the fall COST (`lost`), which is the card's whole
   argument. `data-hot` is the same hover held by a host (a loop, a still).

   THE REMAINING CHIP IS THE SAME PILL in the converted colour and without the
   glyph: it is a share still standing, not a fall. Same seat, same size, same
   host variables (`--pill-in` / `--pill-k`), so a loop can animate either. */
const LOSS = "var(--warning)"
const GAIN = "var(--chart-brand)"
function StepPill({
  children,
  tone,
  icon,
  hover,
  hot,
}: {
  children: React.ReactNode
  tone: "gain" | "loss"
  /** the trending-down glyph, for a pill that names a fall */
  icon?: boolean
  /** what the pill says instead while the pointer is on it */
  hover?: React.ReactNode
  hot?: boolean
}) {
  const ink = tone === "loss" ? LOSS : GAIN
  return (
    <span
      data-funnel-pill={tone === "loss" ? "drop" : "remaining"}
      data-hot={hot ? "" : undefined}
      className="group/pill absolute left-1/2 top-0 z-[2]"
      style={{
        transform: "translate(-50%, -50%) scale(var(--pill-k, 1))",
        opacity: "var(--pill-in, 1)",
      }}
    >
      <StatusBadge
        dot={false}
        className="h-[22px] gap-1 px-2 text-xs whitespace-nowrap tabular-nums"
        style={{
          background: `color-mix(in srgb, ${ink} 12%, var(--surface))`,
          borderColor: `color-mix(in srgb, ${ink} 32%, #fff)`,
          color: `color-mix(in srgb, ${ink} 86%, #000)`,
        }}
      >
        {icon && <Icon name="trending-down" size={12} className="shrink-0" />}
        <span className={cn(hover != null && "group-hover/pill:hidden group-data-[hot]/pill:hidden")}>{children}</span>
        {hover != null && <span className="hidden group-hover/pill:inline group-data-[hot]/pill:inline">{hover}</span>}
      </StatusBadge>
    </span>
  )
}

/* ---- the benchmark rule ----
   A dashed line across the column at the benchmark's height, a small ring at
   each end (Bal, 2026-09-13). Positioned on the TRACK's own padding box, so
   `at` is read on the same scale the fill's height is: the 8px inset at the
   floor plus `at` of what is left. Ink, not a third colour: it is a reference
   mark, and the funnel keeps its two colours for what happened. */
const BENCH_INK = "color-mix(in srgb, var(--foreground) 58%, transparent)"
export function BenchmarkGlyph({ className, style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <span aria-hidden="true" className={cn("flex items-center", className)} style={style}>
      <span
        className="size-[7px] shrink-0 rounded-full [corner-shape:round] border-[1.5px] bg-surface"
        style={{ borderColor: BENCH_INK }}
      />
      <span className="h-0 min-w-0 flex-1 border-t-[1.5px] border-dashed" style={{ borderColor: BENCH_INK }} />
      <span
        className="size-[7px] shrink-0 rounded-full [corner-shape:round] border-[1.5px] bg-surface"
        style={{ borderColor: BENCH_INK }}
      />
    </span>
  )
}
function Benchmark({ at }: { at: number }) {
  return (
    <BenchmarkGlyph
      className="pointer-events-none absolute inset-x-[5px] z-[1]"
      style={{
        bottom: `calc(8px + ${Math.max(0, Math.min(1, at))} * (100% - 16px))`,
        transform: "translateY(50%) scaleX(var(--bench-in, 1))",
        opacity: "var(--bench-in, 1)",
      }}
    />
  )
}

export function StepFigures({ step }: { step: FunnelStep }) {
  return (
    <>
      <Metric title="Completed" value={step.completed} rate={step.completedRate} tone="pos" />
      <Metric title="Abandoned" value={step.abandoned} rate={step.abandonedRate} tone="neg" />
    </>
  )
}

/* ============================================================================
   FunnelSurfaces — the same funnel, re-chromed so that EVERY STEP IS ITS OWN
   SURFACE.

   Why it exists: anything sitting on a white surface can be dragged into the
   agent's launcher and asked about. In the table layout the whole funnel is one
   surface, so the only thing you can hand the agent is the whole funnel. Here a
   step is its own object, so "why do we lose 41% here?" is a drag away.

   What that changes, and it is only chrome:
     · the funnel's NAME moves out of the plot and into the Card's header row,
       where every other card in the product carries its title
     · the step columns become CardSurfaces separated by the tray's own 4px
       gutter, so the vertical rules go away — the gutter is the divider now
     · the y-axis keeps no surface at all. It is not a thing you ask about, it
       is the scale the things are measured against, so it sits on the tray gray
       (a transparent border keeps its bands in step with the bordered surfaces)
   ========================================================================== */

export function FunnelSurfaces({
  title,
  info,
  steps,
  ticks,
  plotHeight = 345,
  onDragStep,
  action,
  hotStep,
  chip,
  benchmarkKey = true,
  className,
}: {
  /** the funnel's name; it rides in the Card header here, not over the plot */
  title: React.ReactNode
  /** what the funnel IS, one or two sentences. Given, the name wears the
   *  house's "this word has a definition" underline and the <InfoTip> beside it
   *  says it (the Analytics page's own panel lockup) */
  info?: React.ReactNode
  steps: FunnelStep[]
  ticks: React.ReactNode[]
  plotHeight?: number
  /** hand a step to the agent (the drag that this whole layout exists for) */
  onDragStep?: (step: FunnelStep, n: number, e: React.PointerEvent) => void
  /** the header's right-hand slot (a segment switch, a period) */
  action?: React.ReactNode
  /** hold one step's drop-off pill in its hovered state (1-based) */
  hotStep?: number
  /** what each column's chip says (see FunnelChip); the drop-off by default */
  chip?: FunnelChip
  /** draw the "○--○ Benchmark" key when a step carries a rule. A host whose
   *  `action` already names the rule (the portal's Benchmark Comparisons
   *  switch, 2026-10-14) passes false, so the header says it once. */
  benchmarkKey?: boolean
  className?: string
}) {
  const benchmarked = steps.some((st) => st.benchmark != null && !st.loss)
  return (
    <Card data-funnel-variant="surfaces" className={className}>
      {/* the name is the card's subject here, so it keeps the 16/600 it had when
          it sat over the plot — CardHeader's own 13/500 is a quiet label, which
          is right for a card whose title is secondary and wrong for this one.
          Taller row to carry it (py-3.5 → 52px against the default 36). */}
      {/* WRAPS: with a benchmark key and a segment switch beside it, a phone
          squeezed the funnel's name to nothing; now the two drop under it */}
      <CardHeader className="flex-wrap gap-y-2 py-3.5">
        <div className="flex min-w-[140px] flex-1 items-center gap-2">
          <span
            className={cn(
              "min-w-0 truncate text-md leading-6 font-semibold text-foreground",
              info != null && "underline decoration-border-strong decoration-from-font underline-offset-[3px]"
            )}
          >
            {title}
          </span>
          {info != null && <InfoTip content={info} />}
        </div>
        {/* the key for the dashed rule, only when a step draws one */}
        {benchmarked && benchmarkKey && (
          <span className="flex shrink-0 items-center gap-2 text-xs leading-4 text-muted-foreground">
            <BenchmarkGlyph className="w-7" />
            Benchmark
          </span>
        )}
        {action}
      </CardHeader>
      <div className="-mx-1 min-w-0 overflow-x-auto px-1 pb-px">
        <div className="flex min-w-[640px] items-stretch gap-1">
          {/* the y-axis: on the tray, no surface. The transparent border matches
              the surfaces' 1px so all three bands line up across the row. */}
          <div className="flex w-[66px] shrink-0 flex-col border border-transparent">
            {/* no pt/pb: "Steps" centres in the 56px band exactly as the step's
                number + name do, so the two sit on one line across the row.
                The dashed rule carries the step surfaces' own header divider
                across the axis — same 56px band, so it lands on the same line;
                dashed, because out here it is crossing the tray rather than
                dividing a surface. */}
            <div className="flex h-14 items-center justify-center border-b border-dashed border-edge px-4">
              <span className="text-base leading-5 text-text-muted">Steps</span>
            </div>
            <div
              className="flex flex-col items-center justify-between px-4 pt-4 pb-[17px] text-base leading-5 text-neutral-800 tabular-nums"
              style={{ height: plotHeight }}
            >
              {ticks.map((t, i) => (
                <span key={i}>{t}</span>
              ))}
            </div>
            {/* the twin of the rule under "Steps": it carries the step surfaces'
                footer divider across the axis. Its 1px also puts "Users" on the
                same line as each step's "Completed" caption, which share the
                same pt-4 inside their own bordered band. */}
            <div className="flex flex-1 flex-col items-center border-t border-dashed border-edge pt-4">
              <span className="text-base leading-5 text-text-muted">Users</span>
            </div>
          </div>

          {/* one surface per step */}
          {steps.map((s, i) => (
            <CardSurface
              key={i}
              padded={false}
              data-funnel-step={i + 1}
              className={cn(
                "min-w-[157px] flex-1 gap-0",
                onDragStep && "cursor-grab touch-none select-none active:cursor-grabbing"
              )}
              onPointerDown={onDragStep ? (e) => onDragStep(s, i + 1, e) : undefined}
            >
              {/* no pb here: the 44px header row centres in the 56px band, so the
                  number + name sit with equal air above and below */}
              <div className="flex h-14 flex-col justify-center border-b border-border px-4">
                <StepHeader n={i + 1} label={s.label} />
              </div>
              <div className="flex items-end p-4" style={{ height: plotHeight }}>
                <StepPlot fill={s.fill} i={i} count={steps.length} step={s} hot={hotStep === i + 1} chip={chip} />
              </div>
              <div className="flex flex-1 flex-col justify-start gap-2 border-t border-border px-4 pt-4 pb-4">
                <StepFigures step={s} />
              </div>
            </CardSurface>
          ))}
        </div>
      </div>
    </Card>
  )
}

/* ============================================================================
   FunnelMini — the SAME funnel, small enough that two of them fit on one row.

   Built for the Analytics page, where a funnel is a preview of a page rather
   than the page itself: you get the shape and the counts, and "Analyze Funnel"
   is how you reach <FunnelSurfaces> and its Completed / Abandoned figures.

   It shares the parts that carry the funnel's MEANING with the big one —
   `trackStyle`'s deepening warning wash, the same brand-gradient fill — so the
   two are one funnel at two sizes rather than two drawings that happen to agree
   today. What it drops is everything that needs room: the per-step surfaces,
   the step numbers, the two figures under each column. What it adds is the
   count PILL riding the top of each bar, because with the figures gone the
   column has to say its own number.

   The y-axis ticks sit outside the plot on the tray, as they do in the big one.
   ========================================================================== */

export function FunnelMini({
  steps,
  ticks,
  height = 214,
  className,
}: {
  steps: FunnelStep[]
  /** top → bottom, e.g. ["148K", "98K", "49K", "0"] */
  ticks: React.ReactNode[]
  height?: number
  className?: string
}) {
  return (
    <div className={cn("flex items-stretch gap-3", className)}>
      {/* the scale. Half a line of padding at each end so the first and last
          tick sit ON the plot's own top and bottom edges rather than inside
          them, which is what makes a column's height readable against it. */}
      <div
        className="flex w-[42px] shrink-0 flex-col justify-between py-[9px] text-center text-base leading-5 text-foreground tabular-nums"
        style={{ height }}
      >
        {ticks.map((t, i) => (
          <span key={i}>{t}</span>
        ))}
      </div>

      {/* the plot: one bordered track per step, the label inside its top */}
      <div className="relative flex min-w-0 flex-1 items-end gap-2.5" style={{ height }}>
        {steps.map((s, i) => (
          <div
            key={i}
            data-funnel-step={i + 1}
            className="flex h-full min-w-0 flex-1 flex-col border p-2 [border-radius:var(--radius-surface)]"
            style={trackStyle(i, steps.length)}
          >
            <span className="mb-2 line-clamp-2 text-center text-[10px] leading-[14px] text-foreground">{s.label}</span>
            {s.loss ? (
              /* THE LOSS STEP: hatched and empty, because there is no column to
                 draw for the people who left (Figma "Abandon Cart") */
              <div
                className="min-h-0 w-full flex-1 [border-radius:calc(var(--radius-surface)-8px)]"
                style={hatchStyle(9, 22)}
              />
            ) : (
              /* the fill hangs from the bottom of what is left, and the pill
                 rides its top edge — one flex column, so a taller label never
                 pushes the pill off its own bar */
              <div className="relative flex min-h-0 flex-1 flex-col justify-end">
                <div
                  className="relative w-full [border-radius:calc(var(--radius-surface)-8px)]"
                  style={{
                    height: `${Math.max(0, Math.min(1, s.fill)) * 100}%`,
                    background:
                      "linear-gradient(180deg, color-mix(in srgb, var(--chart-brand) 75%, #fff), var(--chart-brand))",
                  }}
                >
                  <span className="absolute -top-3 left-1/2 z-[1] -translate-x-1/2">
                    <StatusBadge
                      dot={false}
                      className="h-[22px] px-2.5 text-xs whitespace-nowrap"
                      style={{
                        background: "color-mix(in srgb, var(--chart-brand) 12%, var(--surface))",
                        borderColor: "color-mix(in srgb, var(--chart-brand) 32%, #fff)",
                        color: "color-mix(in srgb, var(--chart-brand) 86%, #000)",
                      }}
                    >
                      {s.completed}
                    </StatusBadge>
                  </span>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

/* ============================================================================
   FunnelCompare — ONE funnel for an experiment, with a bar per VARIANT in
   every step (Bal and Kenn, the product/dev sync 2026-10-20: "it should be
   one funnel… each step has two bars… or X bars", Severin: "better for cases
   where we have more than two variants").

   The first build drew one whole funnel per variant side by side, so reading
   a step meant finding it twice and holding one number in your head while
   you looked for the other. Here a step is ONE surface and its arms stand
   next to each other inside it, so the comparison is a glance.

   It is the same object as <FunnelSurfaces>: the step header band, the track
   whose warning wash deepens step by step (the loss is still the orange),
   and the footer band under the plot. What changes is the plot band, which
   holds one column per arm in the arm's own ink (experiment.tsx's armInk,
   the same ink the arm wears on every other chart of the experiment), with
   the share of the funnel's entry riding each column's top; and the footer,
   which carries each arm's share and count and each variant's change.

   The axis is the SHARE of entry, linear, so a column's height means the same
   thing in every step and every arm.
   ========================================================================== */

export type FunnelCompareStep = {
  label: React.ReactNode
  /** the share of the funnel's entry still here, per arm (arm 0 = control) */
  shares: number[]
  /** the count under each arm's figure ("17.8K") */
  counts: React.ReactNode[]
  /** per arm, what closes that arm's footer line: a variant's change chip
   *  (the control's is usually empty) */
  changes?: React.ReactNode[]
}

export function FunnelCompare({
  title,
  info,
  arms,
  steps,
  action,
  plotHeight = 260,
  className,
}: {
  title: React.ReactNode
  info?: React.ReactNode
  /** each arm's name and ink, arm 0 = control */
  arms: { name: string; ink: string }[]
  steps: FunnelCompareStep[]
  /** the header's right-hand slot */
  action?: React.ReactNode
  plotHeight?: number
  className?: string
}) {
  const pct = (v: number) => (v >= 0.9995 ? "100%" : `${(v * 100).toFixed(1)}%`)
  return (
    <Card data-funnel-variant="compare" className={className}>
      <CardHeader className="flex-wrap gap-y-2 py-3.5">
        <div className="flex min-w-[140px] flex-1 items-center gap-2">
          <span
            className={cn(
              "min-w-0 truncate text-md leading-6 font-semibold text-foreground",
              info != null && "underline decoration-border-strong decoration-from-font underline-offset-[3px]"
            )}
          >
            {title}
          </span>
          {info != null && <InfoTip content={info} />}
        </div>
        {/* the key: one dot per arm, in the order the columns stand */}
        <span className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs leading-4 text-muted-foreground" data-funnel-key>
          {arms.map((a) => (
            <span key={a.name} className="flex items-center gap-1.5">
              <span className="size-2.5 shrink-0 rounded-full [corner-shape:round]" style={{ background: a.ink }} />
              <span className="font-medium text-foreground">{a.name}</span>
            </span>
          ))}
        </span>
        {action}
      </CardHeader>
      <div className="-mx-1 min-w-0 overflow-x-auto px-1 pb-px">
        <div className="flex min-w-[680px] items-stretch gap-1">
          {/* the axis, on the tray (FunnelSurfaces' own reasoning) */}
          <div className="flex w-[66px] shrink-0 flex-col border border-transparent">
            <div className="flex h-14 items-center justify-center border-b border-dashed border-edge px-4">
              <span className="text-base leading-5 text-text-muted">Steps</span>
            </div>
            {/* the ticks stand on the COLUMNS' own scale: the plot band's 16px
                pad, the track's border, its 28px head room for the share
                labels at the top and 8px at the floor */}
            <div className="relative text-sm leading-5 text-muted-foreground tabular-nums" style={{ height: plotHeight }}>
              <div className="absolute inset-x-0 top-[45px] bottom-[25px]">
                {[1, 0.75, 0.5, 0.25, 0].map((t) => (
                  <span key={t} className="absolute right-3 -translate-y-1/2" style={{ top: `${(1 - t) * 100}%` }}>
                    {t * 100}%
                  </span>
                ))}
              </div>
            </div>
            <div className="flex flex-1 flex-col items-center border-t border-dashed border-edge pt-4">
              <span className="text-base leading-5 text-text-muted">Got here</span>
            </div>
          </div>

          {steps.map((s, i) => (
            <CardSurface key={i} padded={false} data-funnel-step={i + 1} className="min-w-[150px] flex-1 gap-0">
              <div className="flex h-14 flex-col justify-center border-b border-border px-4">
                <StepHeader n={i + 1} label={s.label} />
              </div>
              <div className="flex items-end p-4" style={{ height: plotHeight }}>
                <div
                  data-funnel-plot
                  className="relative flex h-full flex-1 items-end gap-1.5 border px-2 pt-7 pb-2 [border-radius:var(--radius-surface)]"
                  style={trackStyle(i, steps.length)}
                >
                  {arms.map((a, ai) => {
                    const share = Math.max(0, Math.min(1, s.shares[ai] ?? 0))
                    return (
                      <div key={a.name} className="relative flex h-full min-w-0 flex-1 flex-col justify-end" data-arm={ai}>
                        <div
                          data-funnel-fill
                          className="bp-grow-y relative w-full [border-radius:calc(var(--radius-surface)-10px)]"
                          style={{
                            height: `max(${share * 100}%, 4px)`,
                            background: `linear-gradient(180deg, color-mix(in srgb, ${a.ink} 72%, #fff), ${a.ink})`,
                            animationDelay: `${160 + i * 90 + ai * 80}ms`,
                          }}
                        >
                          {/* the share rides the column's top, in the arm's ink */}
                          <span
                            className="bp-pop-in absolute bottom-full left-1/2 mb-1 -translate-x-1/2 text-[11px] leading-4 font-semibold whitespace-nowrap tabular-nums"
                            style={{
                              color: `color-mix(in srgb, ${a.ink} 78%, var(--foreground))`,
                              animationDelay: `${820 + i * 90 + ai * 80}ms`,
                            }}
                          >
                            {pct(share)}
                          </span>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
              <div className="flex flex-1 flex-col justify-start gap-1.5 border-t border-border px-4 pt-3.5 pb-4">
                {arms.map((a, ai) => (
                  <div key={a.name} className="flex min-w-0 items-center gap-2 text-sm leading-5" data-funnel-arm={ai}>
                    <span className="size-2 shrink-0 rounded-full [corner-shape:round]" style={{ background: a.ink }} />
                    <span className="font-semibold text-foreground tabular-nums">{pct(s.shares[ai] ?? 0)}</span>
                    <span className="truncate text-xs text-muted-foreground tabular-nums">{s.counts[ai]}</span>
                    <span className="ml-auto shrink-0">{s.changes?.[ai]}</span>
                  </div>
                ))}
              </div>
            </CardSurface>
          ))}
        </div>
      </div>
    </Card>
  )
}

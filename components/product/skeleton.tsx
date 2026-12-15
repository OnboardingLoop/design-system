import * as React from "react"

import { cn } from "@/lib/utils"
import { StatusBadge } from "./chip"
import { Cap, PeriodRules, smoothPath } from "./charts"
import { DoodleLottie } from "./doodle"

// ============================================================================
// SKELETON — what a page of numbers wears while its numbers are on their way.
//
// Two reasons a panel is empty, and they look different on purpose:
//
//   a view LOADING    a beat of shimmer and then the content (the demo's view
//                     swaps, analytics-skeletons.tsx). `Skel` alone.
//   a store WAITING   nothing is coming for hours: the snippet is in and the
//                     first visitors are not. The same panels, wells and names
//                     stand in their places, every figure and every drawing is a
//                     gray stand-in of its own size, and the stand-ins MOVE: a
//                     chart keeps drawing itself, bars keep rising, and the
//                     rocket stands in the middle of the panel saying what is
//                     happening. A page that waits is seen to be at work.
//
// The motion came home from the [client] Shopify app prototype (2026-09-29,
// [client]-shopify-prototype/src/[client]-ds/skeleton.tsx), which had copied the
// house's shimmer, rocket and pip to build it. It lives here now so the portal
// and the prototype draw the same waiting page. CSS: kit.css "SKELETON".
// ============================================================================

type Size = number | string

/** ONE gray block, with the light crossing it. `at` is its place in the wave:
 *  the light goes from block to block rather than lighting a page at once. */
export function Skel({
  w,
  h,
  round,
  at = 0,
  className,
  style,
  ...props
}: React.ComponentProps<"span"> & { w?: Size; h?: Size; round?: boolean; at?: number }) {
  return (
    <span
      {...props}
      className={cn("bp-skel", round && "bp-skel--round", className)}
      style={{ width: w, height: h, "--skel-wave": at, ...style } as React.CSSProperties}
      aria-hidden="true"
    />
  )
}

/** a line of words that is not there yet: the block sits in the middle of the
 *  room the line takes, so nothing around it moves when the words arrive */
export function SkelLine({ w, h, line, at }: { w: Size; h: number; line: number; at?: number }) {
  return (
    <span className="bp-skel-line" style={{ height: line }} aria-hidden="true">
      <Skel w={w} h={h} at={at} />
    </span>
  )
}

/* a line made up for the stand-in: it looks like a store's days without being
   any store's. It keeps to its band of the plot (`low`..`high` as shares of the
   height) and `seed` moves it, so no two are alike. */
function made(seed: number, count: number, low: number, high: number) {
  const middle = (low + high) / 2
  const swing = Math.max(0.1, (high - low) * 0.42)
  return Array.from({ length: count }, (_, i) => {
    const wave = Math.sin(i * 0.9 + seed * 2.3) * 0.55 + Math.sin(i * 0.43 + seed * 1.1 + 1) * 0.45
    return Math.max(0.06, Math.min(0.94, middle + wave * swing))
  })
}

/** the metric card's spark, waiting: the same frame (cap + period rules) the
 *  real one sits in, with bars that keep rising and falling or a line that
 *  keeps drawing itself. Gray, because it is nobody's number yet. */
export function WaitSpark({ kind = "line", at = 0, height = 44 }: { kind?: "line" | "bars"; at?: number; height?: number }) {
  const H = height
  if (kind === "bars")
    return (
      <div className="bp-wait-spark relative min-w-0 flex-1" style={{ height: H }} aria-hidden>
        <Cap />
        <PeriodRules />
        <div className="absolute inset-0 flex items-end justify-between gap-[2px]">
          {Array.from({ length: 13 }, (_, i) => (
            <span
              key={i}
              className="bp-wait-spark__bar min-w-[2px] max-w-[7px] flex-1 rounded-[3px] [corner-shape:round]"
              style={{ height: `${32 + ((i * 37 + at * 23) % 60)}%`, "--skel-wave": i + at * 3 } as React.CSSProperties}
            />
          ))}
        </div>
      </div>
    )
  const pts = made(at + 1, 9, 0.2, 0.8).map((v, i) => [(i / 8) * 100, H - 3 - v * (H - 10)] as const)
  return (
    <div className="bp-wait-spark relative min-w-0 flex-1" style={{ height: H }} aria-hidden>
      <Cap />
      <PeriodRules />
      <svg width="100%" height={H} viewBox={`0 0 100 ${H}`} preserveAspectRatio="none" className="block overflow-visible">
        <g className="bp-wait-draw" style={{ "--skel-wave": at } as React.CSSProperties}>
          <rect x="0" y="0" width="100" height={H} fill="none" />
          <path d={smoothPath(pts)} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
        </g>
      </svg>
    </div>
  )
}

/** how many shapes a waiting chart goes through before it starts over */
const TAKES = 3

/** the trend chart, waiting: its scale and its days as blocks, its grid as it
 *  will be, and lines that draw themselves left to right, hold, fade, and are
 *  drawn again in another shape. It takes the room the finished chart takes. */
export function WaitChart({ height = 240, lines = 2, area = false, days = 7, className }: { height?: number; lines?: number; area?: boolean; days?: number; className?: string }) {
  const W = 640
  const H = height
  const TOP = 10
  const BOTTOM = 6
  const xOf = (i: number, count: number) => (i / (count - 1)) * W
  const yOf = (share: number) => TOP + (1 - share) * (H - TOP - BOTTOM)
  const rules = [0, 1 / 3, 2 / 3, 1]
  const POINTS = 9
  return (
    <div className={cn("bp-wait-chart", className)} aria-hidden="true">
      <div className="bp-wait-chart__body">
        <div className="bp-wait-chart__ticks" style={{ height: H, paddingTop: TOP, paddingBottom: BOTTOM }}>
          {rules.map((rule, i) => (
            <span key={rule}>
              <Skel w={i % 2 ? 30 : 22} h={10} at={i} />
            </span>
          ))}
        </div>
        <div className="bp-wait-chart__plot">
          <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" width="100%" height={H}>
            {Array.from({ length: days }, (_, i) => (
              <line key={`v${i}`} x1={xOf(i, days)} x2={xOf(i, days)} y1={TOP} y2={H - BOTTOM} className="bp-wait-chart__grid" strokeDasharray="3 4" vectorEffect="non-scaling-stroke" />
            ))}
            {rules.map((rule) => (
              <line key={rule} x1="0" x2={W} y1={yOf(rule)} y2={yOf(rule)} className="bp-wait-chart__grid" vectorEffect="non-scaling-stroke" />
            ))}
            {Array.from({ length: TAKES }, (_, take) => (
              <g key={take} className="bp-wait-take" style={{ "--skel-take": take } as React.CSSProperties}>
                {/* the whole width, so the group's box is the plot's and the
                    reveal crosses all of it */}
                <rect x="0" y="0" width={W} height={H} fill="none" />
                {Array.from({ length: lines }, (_, line) => {
                  const low = 0.18 + (0.62 * (lines - 1 - line)) / lines
                  const values = made(take * 5 + line * 2, POINTS, low, low + 0.62 / lines)
                  const d = smoothPath(values.map((v, i) => [xOf(i, POINTS), yOf(v)] as const))
                  return (
                    <g key={line}>
                      {area && line === 0 && <path d={`${d} L${W},${H - BOTTOM} L0,${H - BOTTOM} Z`} className="bp-wait-take__area" />}
                      <path
                        d={d}
                        className="bp-wait-take__line"
                        data-second={line % 2 === 1 || undefined}
                        fill="none"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeDasharray={area && line === 1 ? "2 5" : undefined}
                        vectorEffect="non-scaling-stroke"
                      />
                    </g>
                  )
                })}
              </g>
            ))}
          </svg>
        </div>
      </div>
      <div className="bp-wait-chart__days">
        {Array.from({ length: days }, (_, i) => (
          <span
            key={i}
            style={i === 0 ? { left: 0 } : i === days - 1 ? { right: 0 } : { left: `${(i / (days - 1)) * 100}%`, transform: "translateX(-50%)" }}
          >
            <Skel w={i === 0 || i === days - 1 ? 40 : 18} h={10} at={i} />
          </span>
        ))}
      </div>
    </div>
  )
}

/** a plot of columns, waiting (a funnel, a bar chart): each column keeps
 *  rising and settling in its turn, with a label block under it */
export function WaitColumns({ heights = [1, 0.62, 0.38, 0.22, 0.12], height = 220, className }: { heights?: number[]; height?: number; className?: string }) {
  return (
    <div className={cn("bp-wait-cols", className)} style={{ height }} aria-hidden="true">
      {heights.map((h, i) => (
        <div key={i} className="bp-wait-cols__col">
          <span className="bp-wait-cols__bar" style={{ height: `${h * 100}%`, "--skel-wave": i } as React.CSSProperties} />
          <Skel w={i % 2 ? 56 : 44} h={10} at={i + 2} />
        </div>
      ))}
    </div>
  )
}

/** THE MARK that stands in the middle of a panel that waits: the rocket in a
 *  white disc with a ring running round it, and under it the words, with the
 *  live pip breathing. It lies over the panel's stand-ins, which fade out
 *  behind it. Put it last in a box wearing `bp-waits` (position: relative).
 *
 *  The rocket, not a check: "still coming" is not done. The same rocket the
 *  skeleton cards mark their work with (analyzing.tsx), one size up and given
 *  a seat, because here it is the whole panel's one event. */
export function Collecting({ label = "Collecting your data", className }: { label?: React.ReactNode; className?: string }) {
  return (
    <div className={cn("bp-collecting", className)} aria-hidden="true" data-slot="collecting">
      <div className="bp-collecting__seat">
        <span className="bp-collecting__disc">
          <svg className="bp-collecting__ring" viewBox="0 0 120 120">
            <circle cx="60" cy="60" r="58" />
            <circle cx="60" cy="60" r="58" pathLength="100" />
          </svg>
          <DoodleLottie name="rocket" loop className="bp-collecting__rocket" />
        </span>
        <StatusBadge tone="success" pulse className="bp-collecting__label">
          {label}
        </StatusBadge>
      </div>
    </div>
  )
}

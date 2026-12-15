import * as React from "react"

import { cn } from "@/lib/utils"
import { InfoTip } from "@/components/product/tooltip"

// THE progress bar. One component, one size, everywhere — a website section, a
// demo's sub-nav meter, a card's countdown, the launcher's saving pill. There is
// no "small" and no "large": three sizes of the same bar sitting on one screen
// is exactly the drift this system exists to kill (Bal, 2026-08-27, who found a
// 6px one in the trial card, an 8px one in the sub-nav and a 12px one in the
// agent footer and the saving pill).
//
// THE HEADER IS PART OF THE COMPONENT. "Site Understanding … 15%" is not a
// caption a caller assembles above a track; it is this component's own title
// row: `label` on the left, an optional `info` tooltip beside it, the rounded
// percentage on the right. A caller that wants a labelled bar renders <Progress>
// and gets the house one — it never rebuilds the row.
//
// The track/fill TREATMENT is shared with every other bar in the system through
// `.bp-bar` / `.bp-bar__fill` (components/kit.css): the empty part is the
// content-area fill inside a hairline stroke, and the fill stands 1px proud at
// the top and bottom. Change it there and every bar moves together.
//
// `instant` is for callers that drive `value` continuously (a per-frame rAF
// sweep): it drops the fill's width transition, whose restart-on-every-update
// otherwise pins the bar at its old width until the updates stop. Leave it off
// for stepped values (interval ticks), where the transition smooths the jumps.
//
// The parts carry `data-slot` names because one caller drives them imperatively:
// the launcher's saving state writes width and percent frame-by-frame from its
// engine (launcher-engine.ts) rather than through React. Those are the handles
// it addresses — keep them if you restructure the markup.
function Progress({
  value,
  label,
  info,
  meta,
  tone = "brand",
  instant,
  seq,
  className,
  ...props
}: Omit<React.ComponentProps<"div">, "children"> & {
  value: number
  label?: React.ReactNode
  /** a hint beside the label: an info glyph that opens the agent tooltip on hover.
   *  This is where the sentence explaining the meter belongs — under the bar it
   *  is body copy the eye has to re-read every time (Bal, 2026-08-27). */
  info?: React.ReactNode
  /** what sits at the RIGHT END of the title row, in place of the percentage.
   *  The percentage is the default because it is right for most meters, but not
   *  for all of them: "14 days left" is already the number, and a second one
   *  saying 18% adds nothing — that row wants the plan pill instead (Bal,
   *  2026-08-27). Pass a node to replace it, or `false` to show nothing. */
  meta?: React.ReactNode
  /** what the fill MEANS. "brand" is progress being made; "warning" is something
   *  running down (credits spent, trial days left), so it fills orange. */
  tone?: "brand" | "warning"
  instant?: boolean
  /** stamp the launcher's build-in sequence attribute on the header and track,
   *  so a bar inside a morphing launcher block staggers with its siblings */
  seq?: boolean
}) {
  const pct = Math.max(0, Math.min(100, value))
  const complete = pct >= 100
  const warn = tone === "warning"
  return (
    <div data-slot="progress" className={cn("flex w-full flex-col gap-[7px]", className)} {...props}>
      <div
        data-slot="progress-head"
        data-seq={seq || undefined}
        className="flex items-center justify-between gap-2 text-[13px] leading-4 font-semibold"
      >
        <span data-slot="progress-label" className="flex min-w-0 items-center gap-1.5 text-foreground">
          <span className="min-w-0 truncate">{label}</span>
          {info && <InfoTip content={info} />}
        </span>
        {meta === undefined ? (
          <span
            data-slot="progress-pct"
            className={cn(
              "shrink-0 tabular-nums transition-colors duration-200",
              /* done = the fill's own green (2026-10-12, the bar went green) */
              complete ? (warn ? "text-warning" : "text-success") : "text-muted-foreground"
            )}
          >
            {Math.round(pct)}%
          </span>
        ) : (
          meta && <span className="shrink-0">{meta}</span>
        )}
      </div>
      {/* pill ends stay TRUE pills: corner-shape round opts out of the global
          squircle, which flattens fully-rounded caps into near-rectangles */}
      <div className="bp-bar" data-seq={seq || undefined}>
        <div
          className={cn("bp-bar__fill", warn && "bp-bar__fill--warning", !instant && "transition-[width] duration-[180ms] ease-linear")}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  )
}

export { Progress }

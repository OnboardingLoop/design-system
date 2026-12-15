import * as React from "react"

import { cn } from "@/lib/utils"
import { Icon, type IconName } from "@/components/base/icon"
import { Card, CardHeader, CardSurface } from "@/components/base/card"
import { SectionHeader } from "@/components/product/section-header"
import { InfoTip } from "@/components/product/tooltip"
import { MetricSpark } from "@/components/product/charts"

// ============================================================================
// MetricCard — one headline number for a period, with the shape of how it got
// there. The unit of a TRENDS board: six of these read as a dashboard, one of
// them reads as a stat.
//
// It is a REAL Card, the house tray-and-well: what the metric is lives in the
// header on the tray grey (glyph, name, definition, and whatever actions the
// consumer hangs there), and the reading itself lives alone in the white
// surface. That split is the whole layout, and it is why the number needs no
// label beside it — the header has already said "Engaged Sessions", so a grey
// "Sessions" next to the figure was the same word twice (Bal, 2026-08-27).
//
//   tray    [glyph] Engaged Sessions (?)          [rate] [pin] [attach]
//   well    ↗ 84,262                                        [the spark]
//
// Everything in it serves one comparison, so the DIRECTION is carried three
// times over and never contradicts itself: the arrow tips, the number is
// coloured, and the spark is drawn in the same tone. Green when the metric is
// moving the way the business wants, orange when it is not. `trend` is which way
// it moved; `goodWhen` is which way is good; the tone falls out of the two, so a
// metric where DOWN is the win (bounce rate, cart abandonment) colours itself
// correctly without the caller thinking about it.
//
// The title carries an underline and an info glyph wherever `info` is given: a
// metric name is jargon until someone says what it counts, and on a board of six
// the definition is the difference between a number and a fact.
//
// `actions` is a slot, not a fixed row: in a demo it holds rate / pin / attach
// so the card can be dragged into the agent, and on a real dashboard it might
// hold a menu. The card does not know what goes there.
// ============================================================================

export type MetricCardProps = Omit<React.ComponentProps<"div">, "title"> & {
  /** the quiet outline glyph that names the metric's family */
  icon?: IconName
  title: React.ReactNode
  /** what this metric actually counts, shown on the title's info glyph */
  info?: React.ReactNode
  /** the headline, pre-formatted: this component never decides how a number reads */
  value: React.ReactNode
  /** which way it moved over the period */
  trend?: "up" | "down"
  /** which way is GOOD for this metric (default up) */
  goodWhen?: "up" | "down"
  /** the period's shape: a smoothed line for a rate, bars for a per-day count */
  spark?: { values: number[]; kind?: "line" | "bars" }
  /** the header's right-hand slot (a demo's rate / pin / attach, a menu, nothing) */
  actions?: React.ReactNode
  /** props for the white well (the demo makes it the drag handle) */
  surfaceProps?: React.ComponentProps<"div">
  /** "card" (default) = its own tray + well, for a metric standing on the page.
   *  "surface" = JUST the well, for six metrics sharing ONE card's tray — the
   *  header moves inside the white box with the reading under it. Bal, 2026-09-05:
   *  "a card with these six surfaces". It is the same metric either way; only
   *  which tray it sits on changes. */
  chrome?: "card" | "surface"
}

function MetricCard({
  icon,
  title,
  info,
  value,
  trend = "up",
  goodWhen = "up",
  spark,
  actions,
  surfaceProps,
  chrome = "card",
  className,
  ...props
}: MetricCardProps) {
  const good = trend === goodWhen
  const tone = good ? "positive" : "negative"

  const name = (
    <span className="flex min-w-0 flex-1 items-center gap-2">
      {icon && (
        <span className="flex size-[18px] shrink-0 place-items-center text-[var(--ctl-icon)]">
          <Icon name={icon} size={18} />
        </span>
      )}
      <span
        className={cn(
          "min-w-0 truncate text-[14px] leading-5 font-semibold tracking-[-0.01em] text-foreground",
          // the underline is the affordance: this word has a definition
          info && "underline decoration-border-strong decoration-from-font underline-offset-[3px]"
        )}
      >
        {title}
      </span>
      {info && <InfoTip content={info} />}
    </span>
  )

  const reading = (
    <div className="flex items-end gap-4">
      <span className="flex shrink-0 items-baseline gap-1.5">
        <Icon
          name={trend === "up" ? "trending-up" : "trending-down"}
          size={20}
         
          className={cn("shrink-0 translate-y-[3px]", good ? "text-success" : "text-warning")}
        />
        <span
          className={cn(
            "text-[26px] leading-none font-bold tracking-[-0.02em] tabular-nums",
            good ? "text-success" : "text-warning"
          )}
        >
          {value}
        </span>
      </span>
      {/* capped and pushed right, so six cards on one board carry the SAME
          chart rather than six widths keyed to how long each number happens to
          be — the design draws every one of them at a fixed size */}
      {spark && (
        // a sizing box rather than a class override: the spark itself is flex-1
        // by design, so it fills THIS, and this is what holds the width steady
        <span className="ml-auto flex w-[124px] max-w-full shrink justify-end">
          <MetricSpark values={spark.values} kind={spark.kind ?? "line"} tone={tone} className="min-w-0" />
        </span>
      )}
    </div>
  )

  // JUST THE WELL: the header rides inside the white box, because there is no
  // tray of its own to put it on — the board's card owns that
  if (chrome === "surface")
    return (
      <CardSurface
        data-slot="metric-card"
        {...surfaceProps}
        padded={false}
        className={cn("gap-0 p-1", className, surfaceProps?.className)}
      >
        <div className="flex items-center gap-2 px-3 py-1.5">
          {name}
          {actions && (
            <span data-card-actions className="-my-1 -mr-1 flex shrink-0 items-center">
              {actions}
            </span>
          )}
        </div>
        <div className="px-3 pt-1.5 pb-3">{reading}</div>
      </CardSurface>
    )

  return (
    <div data-slot="metric-card" className={cn("flex", className)} {...props}>
      <Card className="w-full">
        <CardHeader
          className="gap-2"
          action={
            // the actions are a drag EXCLUSION zone: a consumer that makes the
            // well a drag handle must not have a press on the paperclip read as
            // the start of a throw
            actions ? (
              <span data-card-actions className="-my-1 -mr-1.5 flex items-center">
                {actions}
              </span>
            ) : undefined
          }
        >
          {name}
        </CardHeader>

        <CardSurface {...surfaceProps} padded={false} className={cn("grow p-4", surfaceProps?.className)}>
          {reading}
        </CardSurface>
      </Card>
    </div>
  )
}

/* ---------------------------------------------------------------------------
   MetricBoard — the section the cards sit in. The title is a SECTION header on
   the page grey, not a card header: each metric owns a card now, and a card of
   cards would be a tray inside a tray (Bal, 2026-08-27).

   It carries its OWN `@container`, which is the reason it is a component and not
   a div in each consumer: the breakpoints have to answer to the board's width,
   not the viewport's, because the same board renders in a demo content column
   that a chat panel can take 200px out of. Written inline, the container queries
   silently fell back to one-up and the board rendered as full-width slabs.
--------------------------------------------------------------------------- */
function MetricBoard({
  title,
  icon = "activity",
  info,
  period,
  children,
  className,
  ...props
}: Omit<React.ComponentProps<"div">, "title"> & {
  title: React.ReactNode
  icon?: IconName
  info?: React.ReactNode
  /** the range these numbers cover, shown as a pill on the right */
  period?: React.ReactNode
}) {
  return (
    <div data-slot="metric-board" className={cn("@container flex flex-col gap-3", className)} {...props}>
      <SectionHeader
        placement="inline"
        title={
          <span className="flex items-center gap-2">
            <Icon name={icon} size={20} className="shrink-0 text-foreground" />
            {title}
            {info && <InfoTip content={info} />}
          </span>
        }
        action={
          period ? (
            <span className="flex items-center gap-2 text-[13px] font-medium text-muted-foreground">
              <span className="hidden @min-[560px]:inline">This period:</span>
              <span className="rounded-lg [corner-shape:superellipse(1.5)] border border-border-strong bg-card px-2.5 py-1 text-[13px] font-semibold text-foreground shadow-xs">
                {period}
              </span>
            </span>
          ) : undefined
        }
      />
      <div className="grid grid-cols-1 gap-4 @min-[560px]:grid-cols-2 @min-[1000px]:grid-cols-3">{children}</div>
    </div>
  )
}

export { MetricCard, MetricBoard }

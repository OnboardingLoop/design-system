/* ============================================================
   report.tsx — the ANALYSIS REPORT language, as design-system components.

   WHY THIS FILE EXISTS. The [client] demo's analysis report (the site-score
   dial, the findings index, the clamped finding card with its Show more
   reveal) was built inside `styleguide/src/presets/[client]`, where
   only the demo could reach it. When the marketing site needed a report of its
   own — the Fit Check — the choice was to rebuild that language in the web
   layer or to promote it. Rebuilding it is what makes a product's styling and
   a website's styling drift apart, which is the one thing this repo exists to
   stop, so the pieces that are genuinely about REPORTS (rather than about
   [client]'s findings) live here now, and both consumers render the same thing.

   WHAT IS HERE, and what deliberately is not:

     Overline        the small sentence-case label inside a card. Was defined
                     three separate times across the presets.
     ReportCard      the card shell: a numbered tag + badges in the header, a
                     headline and lead on the surface, and an optional body
                     behind a "Show more" hairline (the `.rcard` reveal, now in
                     components/report.css). It owns the height measurement,
                     which every copy of this card had been repeating.
     ReportRow       one row of a report's index: a number, a short label, a
                     truncating headline, and trailing badges. Zebra-striped by
                     position, dimmable while its content is still landing.
     ReportSeam      the labeled hairline that separates one section of a
                     report from the next.
     PriorityChip    P1 / P2 / P3, derived from an impact call.
     StartHereBadge  the one "do this first" pick.
     ReportReveal    the "Show more" hairline and the measured body it opens,
                     usable on any surface rather than only inside ReportCard.
     ScoreDial       a Card surface holding the banded gauge, which is how
                     every report in the system states its headline number.

   NOT here, on purpose: anything that knows what a [client] finding is (impact
   and effort vocabularies, the evidence primitives, the drag/pin/attach
   actions). Those stay with the demo. A component here may not know which
   report it is in.
   ============================================================ */
import * as React from "react"

import { cn } from "@/lib/utils"
import { Card, CardSurface, CardHeader, CardTitle } from "../base/card"
import { Icon } from "../base/icon"
import { Chip, StatusBadge } from "./chip"
import { BandGauge } from "./charts"

/* ============================================= Overline */

/** The small section label inside a card ("Industry benchmark", "Your score").
 *  Sentence case, never all-caps: there is no `text-transform` anywhere in this
 *  system by house rule. */
export function Overline({ children, className }: { children: React.ReactNode; className?: string }) {
  return <span className={cn("text-xs leading-none font-semibold text-muted-foreground", className)}>{children}</span>
}

/* ============================================= badges */

/** P1 / P2 / P3 — the priority stated outright, derived from an impact call.
 *  P1 is the only one that wears a tone; the other two are quiet, because three
 *  colored pills in a list means none of them is a signal. */
export function PriorityChip({ impact }: { impact: "high" | "medium" | "low" }) {
  if (impact === "high") return <StatusBadge tone="warning">P1</StatusBadge>
  return <Chip className="h-[22px] px-2 text-xs font-bold tabular-nums">{impact === "medium" ? "P2" : "P3"}</Chip>
}

/** The report's one "do this first" pick. Inverts cleanly in dark mode because
 *  it is drawn from `foreground` on `background`, not from a fixed pair. */
export function StartHereBadge({ children = "Start Here" }: { children?: React.ReactNode }) {
  return (
    <span className="inline-flex h-[22px] items-center gap-1 rounded-full [corner-shape:round] bg-foreground px-2 text-xs leading-none font-semibold text-background">
      <Icon name="sparkles" size={12} />
      {children}
    </span>
  )
}

/* ============================================= ReportSeam */

/** The section seam: a label centered between two hairlines. It stands in for a
 *  heavy header, because a report's index has already told each section's story
 *  by the time the reader gets here; the seam only names where one ends and the
 *  next begins. */
export function ReportSeam({
  id,
  title,
  action,
  className,
}: {
  id?: string
  title: React.ReactNode
  /** an optional trailing control, right of the second hairline */
  action?: React.ReactNode
  className?: string
}) {
  return (
    <div id={id} className={cn("flex scroll-mt-4 items-center gap-4 py-6", className)} role="heading" aria-level={3}>
      <span className="h-px flex-1 bg-border" />
      <span className="text-xs font-semibold tracking-[0.02em] text-muted-foreground">{title}</span>
      <span className="h-px flex-1 bg-border" />
      {action}
    </div>
  )
}

/* ============================================= ReportRow */

/** One row of a report's index. `n` + `label` form the fixed-width left column
 *  so the headlines line up down the list; badges ride the right. `pending`
 *  dims a row whose content has not landed yet, which is what lets an index
 *  render its full shape while the report is still building.
 *
 *  TRUNCATING IS THE DEFAULT, NOT THE RULE. An index of headlines wants one
 *  line each, so a long headline clips. A rule table wants the whole sentence,
 *  because the sentence IS the content rather than a pointer to it, and the
 *  first version of that table shipped every observation cut off mid-word.
 *  `wrap` is the switch, and `labelWidth` widens the left column for the tables
 *  whose labels are phrases rather than tags. */
export function ReportRow({
  n,
  label,
  headline,
  badges,
  index = 0,
  pending,
  wrap,
  labelWidth = 104,
  onActivate,
  className,
  ...props
}: Omit<React.ComponentProps<"div">, "onSelect"> & {
  n?: React.ReactNode
  label?: React.ReactNode
  headline: React.ReactNode
  badges?: React.ReactNode
  /** position in the list, for the zebra fill */
  index?: number
  pending?: boolean
  /** let the headline run to as many lines as it needs */
  wrap?: boolean
  /** the fixed left column's width, in px or any CSS length */
  labelWidth?: number | string
  onActivate?: () => void
}) {
  const interactive = !!onActivate && !pending
  return (
    <div
      tabIndex={interactive ? 0 : -1}
      onClick={interactive ? onActivate : undefined}
      onKeyDown={
        interactive
          ? (e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault()
                onActivate?.()
              }
            }
          : undefined
      }
      className={cn(
        "flex w-full gap-3 rounded-lg px-2.5 py-2 text-left transition-[background-color,opacity]",
        wrap ? "items-start" : "items-center",
        index % 2 === 1 && "bg-fill/60",
        pending && "opacity-40",
        interactive && "cursor-pointer select-none hover:bg-fill",
        className,
      )}
      {...props}
    >
      {(n != null || label != null) && (
        <span
          className="flex shrink-0 items-baseline gap-1.5 text-xs font-semibold tracking-[0.02em] text-muted-foreground"
          style={{ width: typeof labelWidth === "number" ? `${labelWidth}px` : labelWidth }}
        >
          {n != null && <span className="tabular-nums">{n}</span>}
          {label != null && <span className={cn("text-foreground", !wrap && "truncate")}>{label}</span>}
        </span>
      )}
      <span
        className={cn(
          "min-w-0 flex-1 text-sm font-medium text-[color-mix(in_srgb,var(--foreground)_76%,var(--surface))]",
          wrap ? "leading-relaxed" : "truncate",
        )}
      >
        {headline}
      </span>
      {badges}
    </div>
  )
}

/* ============================================= ReportReveal */

/** The "Show more" hairline and the body it opens, on its own.
 *
 *  THE MEASUREMENT IS THE POINT. The reveal eases between 0 and the body's real
 *  height, which means something has to measure the body and re-measure it when
 *  its content or its column changes. Every hand-rolled copy of this has had to
 *  repeat that; here it happens once, with a ResizeObserver, so a body that
 *  grows while open grows smoothly instead of clipping.
 *
 *  It is exported (2026-08-30) because <ReportCard> is not the only place a
 *  report hides long-form detail: the onboarding check folds its steps away
 *  inside ONE surface of a multi-surface card, and the alternative was a second
 *  copy of this measure-and-ease in the web layer.
 *
 *  It expects to sit at the BOTTOM of a `.rcard` surface: the toggle carries the
 *  surface's own bottom corners so its hover fill cannot square them off. */
export function ReportReveal({
  children,
  moreLabel = "Show more",
  lessLabel = "Show less",
  defaultOpen = false,
  cta = false,
  className,
}: {
  children: React.ReactNode
  moreLabel?: string
  lessLabel?: string
  defaultOpen?: boolean
  /** ★ WEAR THE PRIMARY BUTTON WHILE CLOSED. The quiet hairline row is right in
   *  a column of report cards, where a stack of filled bars would be a stack of
   *  shouting; it is wrong when the fold is holding the most useful thing on a
   *  page and a reader can miss it entirely (Bal, on the Fit Check's plan card:
   *  "it's pretty easy not to see that"). Opt-in, so both readings stay
   *  available — and it reverts to quiet the moment it is OPEN, because by then
   *  the button's only job is to put the content away again. */
  cta?: boolean
  className?: string
}) {
  const [open, setOpen] = React.useState(defaultOpen)
  const [innerH, setInnerH] = React.useState(0)
  const innerRef = React.useRef<HTMLDivElement>(null)

  // re-measure on content AND on width: a body that re-wraps in a narrower
  // column is taller, and a stale height clips the last line off an open one.
  React.useEffect(() => {
    const el = innerRef.current
    if (!el) return
    const measure = () => setInnerH(el.scrollHeight)
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [children])

  return (
    <>
      <div className={cn("rcard__body flex flex-col px-5", className)} style={{ maxHeight: open ? innerH : 0 }}>
        <div ref={innerRef} className="flex flex-col gap-4 pb-4">
          {children}
        </div>
      </div>
      <button
        type="button"
        className={cn("rcard__more mt-auto", cta && !open && "rcard__more--cta")}
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
      >
        {open ? lessLabel : moreLabel}
        <Icon name="chevron-down" size={14} className={cn("transition-transform", open && "rotate-180")} />
      </button>
    </>
  )
}

/* ============================================= ReportCard */

/** The report card: a numbered tag and its badges in the header, a headline and
 *  whatever evidence the report has on the surface, and the long-form detail
 *  behind a "Show more" hairline.
 *
 *  THE MEASUREMENT IS THE POINT. The reveal eases between 0 and the body's real
 *  height, which means something has to measure the body and re-measure it when
 *  its content or its column changes. Every hand-rolled copy of this card has
 *  had to repeat that; here it happens once, with a ResizeObserver, so a card
 *  that grows while open grows smoothly instead of clipping. */
export function ReportCard({
  n,
  tag,
  badges,
  headline,
  lead,
  reveal,
  moreLabel = "Show more",
  lessLabel = "Show less",
  defaultOpen = false,
  footer,
  surfaceClassName,
  className,
  children,
  ...props
}: Omit<React.ComponentProps<"div">, "children"> & {
  /** the leading number in the header tag row */
  n?: React.ReactNode
  /** the short kind-of-thing label beside it ("Arrival", "The gates") */
  tag?: React.ReactNode
  /** trailing header content: impact / effort / priority pills */
  badges?: React.ReactNode
  headline: React.ReactNode
  /** what sits under the headline and is always visible */
  lead?: React.ReactNode
  /** what hides behind Show more. Omit it and no toggle renders. */
  reveal?: React.ReactNode
  moreLabel?: string
  lessLabel?: string
  defaultOpen?: boolean
  /** a <CardFooter>, when the report gives its cards one */
  footer?: React.ReactNode
  surfaceClassName?: string
  children?: React.ReactNode
}) {
  return (
    <Card className={cn("h-full", className)} {...props}>
      {(n != null || tag != null || badges != null) && (
        <CardHeader
          title={
            <span className="flex items-baseline gap-1.5 text-xs font-semibold tracking-[0.04em] text-muted-foreground">
              {n != null && <span className="tabular-nums">{n}</span>}
              {n != null && tag != null && <span aria-hidden>/</span>}
              {tag != null && <span className="text-foreground">{tag}</span>}
            </span>
          }
          action={badges ? <span className="flex flex-wrap items-center gap-1.5">{badges}</span> : undefined}
        />
      )}
      <CardSurface className={cn("rcard grow gap-0 p-0", surfaceClassName)}>
        <div className="flex flex-col gap-3.5 p-5">
          <CardTitle className="text-[15px] leading-snug tracking-[-0.01em]">{headline}</CardTitle>
          {lead}
        </div>
        {children}
        {reveal && (
          <ReportReveal moreLabel={moreLabel} lessLabel={lessLabel} defaultOpen={defaultOpen}>
            {reveal}
          </ReportReveal>
        )}
      </CardSurface>
      {footer}
    </Card>
  )
}

/* ============================================= ScoreDial */

/** How every report in this system states its headline number: an overline, the
 *  banded gauge, and nothing else competing with it. It is a CardSurface rather
 *  than a Card because a score is almost always one half of a two-surface hero,
 *  with a benchmark or a breakdown beside it. */
export function ScoreDial({
  label,
  value,
  max = 100,
  bands,
  size = 190,
  className,
  ...props
}: React.ComponentProps<typeof CardSurface> & {
  label?: React.ReactNode
  value: number
  max?: number
  bands?: React.ComponentProps<typeof BandGauge>["bands"]
  size?: number
}) {
  return (
    <CardSurface className={cn("shrink-0 gap-2 p-5", className)} {...props}>
      {label && <Overline>{label}</Overline>}
      <div className="grid grow place-items-center py-1">
        <BandGauge value={value} max={max} bands={bands} size={size} />
      </div>
    </CardSurface>
  )
}

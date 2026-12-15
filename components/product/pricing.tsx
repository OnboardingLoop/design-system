import * as React from "react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/base/button"
import { Checkmark } from "@/components/base/checkmark"
import { Card, CardSurface, CardTitle, CardDescription } from "@/components/base/card"
import { Chip } from "@/components/product/chip"
import type { IconName } from "@/components/base/icon"

// ============================================================================
// Pricing kit — the plan card and the sticky-header comparison table, worn by
// any in-app pricing page (first used by the [client] customer portal's
// Pricing view). Token-driven throughout, so both re-skin with the brand.
//
//   PlanCard             one plan: name + band chip, big price + note,
//                        description, CTA, feature list (optional lead line).
//                        Layout (grid spans) belongs to the page via className.
//   PlanComparisonTable  "what you get and don't": grouped feature rows, one
//                        centered column per plan, the plan header row STICKY
//                        against the page's scroller.
//
// STICKY GOTCHAS (hard-won): the header pins to the nearest scroll container —
// the page's scroller must have NO top padding (padding pushes the pin line
// down and rows peek out above the header; give the content above the table
// the inset instead), and the surface the table sits in must be
// overflow-visible (CardSurface's default overflow-hidden swallows sticky).
// PlanComparisonTable handles the surface part itself.
// ============================================================================

type PlanCardProps = {
  name: React.ReactNode
  /** the qualifier chip beside the name (a revenue band, a seat count) */
  band?: React.ReactNode
  /** the big number, already formatted ("$199") */
  price: React.ReactNode
  priceSuffix?: React.ReactNode
  /** the line under the price ("Try free for 14 days" / "Billed annually") */
  priceNote?: React.ReactNode
  desc?: React.ReactNode
  ctaLabel: React.ReactNode
  ctaIcon?: IconName
  /** the emphasized plan: primary CTA instead of secondary */
  featured?: boolean
  onCta?: () => void
  /** the muted lead line above the features ("Everything in Launch, plus:") */
  lead?: React.ReactNode
  features?: React.ReactNode[]
  className?: string
}

function PlanCard({
  name,
  band,
  price,
  priceSuffix = "/mo",
  priceNote,
  desc,
  ctaLabel,
  ctaIcon,
  featured,
  onCta,
  lead,
  features,
  className,
}: PlanCardProps) {
  return (
    <Card className={className}>
      <CardSurface className="h-full gap-4">
        <div className="flex items-center justify-between gap-2">
          <CardTitle>{name}</CardTitle>
          {band && <Chip>{band}</Chip>}
        </div>
        <div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-[34px] leading-none font-semibold tracking-tight text-foreground">{price}</span>
            {priceSuffix && <span className="text-sm font-medium text-muted-foreground">{priceSuffix}</span>}
          </div>
          {priceNote && <div className="mt-1.5 text-[13px] leading-4 text-muted-foreground">{priceNote}</div>}
        </div>
        {desc && <CardDescription className="min-h-10">{desc}</CardDescription>}
        <Button
          variant={featured ? "primary" : "secondary"}
          revealIcon={ctaIcon}
          className="w-full justify-center"
          onClick={onCta}
        >
          {ctaLabel}
        </Button>
        {(lead || (features && features.length > 0)) && (
          <ul className="flex flex-col gap-2">
            {lead && <li className="text-[13px] leading-4 font-medium text-muted-foreground">{lead}</li>}
            {features?.map((f, i) => (
              <li key={i} className="flex items-start gap-2 text-base leading-5 text-foreground">
                <Checkmark filled size={16} className="mt-0.5 shrink-0" />
                {f}
              </li>
            ))}
          </ul>
        )}
      </CardSurface>
    </Card>
  )
}

// a comparison cell: included, not included, or a value ("Forever", "Expanded")
type PlanCell = boolean | string
type PlanFeatureRow = { label: React.ReactNode; cells: PlanCell[] }
type PlanFeatureGroup = { label: React.ReactNode; rows: PlanFeatureRow[] }

function CellValue({ cell }: { cell: PlanCell }) {
  if (cell === true) return <Checkmark filled size={18} />
  if (cell === false) return <span className="text-base font-medium text-border-strong">&mdash;</span>
  return <span className="text-[13px] leading-4 font-medium text-foreground">{cell}</span>
}

function PlanComparisonTable({
  plans,
  planHeaders,
  planColumn,
  corner = "Features",
  groups,
  plain,
  className,
}: {
  /** the column headers, in order (["Launch", "Growth", "Scale"]) */
  plans: React.ReactNode[]
  /** RICH plan lockups for the sticky header (name, price, CTA…), one per plan;
   *  when given they replace the plain `plans` labels (which still name the
   *  columns for assistive tech). The whole lockup pins, so the CTA is always
   *  one click away however far the rows scroll. */
  planHeaders?: React.ReactNode[]
  /** the plan columns' track (default a narrow centered column; a lockup
   *  header wants a real column, e.g. "minmax(150px, 1fr)") */
  planColumn?: string
  /** the top-left cell's content ("Features") */
  corner?: React.ReactNode
  groups: PlanFeatureGroup[]
  /** PLAIN: no Card around it. The table sits open on the page (the way a
   *  marketing pricing page does it): the sticky header wears the page
   *  background, group labels are quiet lines, and rows zebra-tint instead of
   *  ruling. Use it wherever a Card would wrongly promise "drag me". */
  plain?: boolean
  className?: string
}) {
  // the shared column track: feature label + one centered column per plan
  const cols = {
    gridTemplateColumns: `minmax(0, 1fr) repeat(${plans.length}, ${planColumn ?? "minmax(84px, 128px)"})`,
  }
  const head = (
        <div
          style={cols}
          className={cn(
            "sticky top-0 z-10 grid gap-x-3 border-b border-border px-5",
            plain ? "bg-background" : "rounded-t-[calc(var(--radius-surface)-1px)] bg-surface",
            planHeaders ? "items-stretch py-4" : "items-center py-3"
          )}
        >
          <span className={cn("text-sm leading-5 font-medium text-muted-foreground", planHeaders && "self-end pb-1")}>{corner}</span>
          {planHeaders
            ? planHeaders.map((h, i) => (
                <div key={i} className="flex min-w-0 flex-col" aria-label={typeof plans[i] === "string" ? (plans[i] as string) : undefined}>
                  {h}
                </div>
              ))
            : plans.map((p, i) => (
                <span key={i} className="text-center text-sm leading-5 font-semibold text-foreground">
                  {p}
                </span>
              ))}
        </div>
  )
  // every body line carries its running index as --k, so a host can stagger a
  // build-out (animation-delay: calc(var(--k) * …)) without the component
  // owning any motion
  let k = 0
  const body = groups.map((g, gi) => (
          <React.Fragment key={gi}>
            <div
              style={{ "--k": k++ } as React.CSSProperties}
              className={cn(
                "px-5 text-xs leading-4 font-semibold tracking-wide text-muted-foreground uppercase",
                plain ? "pt-7 pb-2" : "border-b border-border bg-canvas py-2"
              )}
            >
              {g.label}
            </div>
            {g.rows.map((r, ri) => (
              <div
                key={ri}
                style={{ ...cols, "--k": k++ } as React.CSSProperties}
                className={cn(
                  "grid items-center gap-x-3 px-5 py-2.5",
                  plain ? "rounded-xl [corner-shape:superellipse(1.5)]" : "border-b border-border last:border-b-0",
                  plain && ri % 2 === 0 && "bg-[color-mix(in_srgb,var(--foreground)_4%,transparent)]"
                )}
              >
                <span className="min-w-0 text-base leading-5 text-foreground">{r.label}</span>
                {r.cells.map((c, i) => (
                  <span key={i} className="flex justify-center">
                    <CellValue cell={c} />
                  </span>
                ))}
              </div>
            ))}
          </React.Fragment>
  ))
  if (plain)
    return (
      <div className={cn("flex flex-col", className)} data-slot="plan-comparison">
        {head}
        {body}
      </div>
    )
  return (
    <Card className={className}>
      {/* overflow-visible so the plan header can stick to the CONTENT
          scroller (an overflow-hidden ancestor would swallow the sticky) */}
      <CardSurface padded={false} className="overflow-visible">
        {head}
        {body}
      </CardSurface>
    </Card>
  )
}

export { PlanCard, PlanComparisonTable }
export type { PlanCardProps, PlanCell, PlanFeatureRow, PlanFeatureGroup }

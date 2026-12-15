import * as React from "react"

import { cn } from "@/lib/utils"
import { Card, CardSurface } from "@/components/base/card"
import { Icon } from "@/components/base/icon"
import { IconButton } from "@/components/base/icon-button"
import { StatusBadge } from "./chip"
import { PanelTitle, PeriodChip } from "./panel-title"

/* ============================================================================
   InsightsPanel — what the product itself noticed, over the data it is about.

   The desk's InsightCard is a PERSON leaning in, one remark at a time. This is
   the other voice: the product reading its own numbers and saying, in two or
   three findings side by side, where to look first. It sits at the TOP of a
   page (the [client] portal's Page Performance views open on it), because it is
   a reading of everything under it, and it folds away with one press once it
   has been read.

   One finding is: the thing it is about, set in the brand's ink at the head
   of the sentence (a page, a source); the finding; the one thing to do about
   it; the act that does it; and how much it is worth (the impact badge). The
   cards wear the info tint, which is the one tint on a product page that is
   neither a state (green, orange) nor a selection (the accent), so a finding
   reads as a note and not as an alert.

   Layout is by CONTAINER: two up where the panel is wide, one up where it is
   not, on the panel's own width rather than the viewport's.
   ========================================================================== */

export type AiInsight = {
  id: string
  /** what the finding is about, at the head of the sentence, in the brand ink */
  subject?: React.ReactNode
  /** the finding, as the rest of that sentence */
  title: React.ReactNode
  /** what to do about it */
  sub?: React.ReactNode
  impact?: "High" | "Medium" | "Low"
  /** the act: one button, usually */
  action?: React.ReactNode
}

const IMPACT_TONE = { High: "success", Medium: "info", Low: "warning" } as const

export function InsightsPanel({
  title = "Insights",
  icon = "bulb",
  info,
  period,
  insights,
  defaultOpen = true,
  className,
  ...props
}: Omit<React.ComponentProps<"div">, "title"> & {
  title?: string
  icon?: React.ComponentProps<typeof Icon>["name"]
  info?: string
  /** the range the findings were read over, in the header's chip */
  period?: React.ReactNode
  insights: AiInsight[]
  /** start folded to its header */
  defaultOpen?: boolean
}) {
  const [open, setOpen] = React.useState(defaultOpen)
  return (
    <Card data-slot="insights-panel" data-open={open || undefined} className={cn("@container", className)} {...props}>
      <PanelTitle
        icon={icon}
        title={title}
        info={info}
        action={
          <span className="flex shrink-0 items-center gap-2">
            {period && <PeriodChip period={period} />}
            <IconButton
              icon={open ? "chevron-up" : "chevron-down"}
              motion="rotate"
              aria-label={open ? "Hide the insights" : "Show the insights"}
              aria-expanded={open}
              onClick={() => setOpen((o) => !o)}
            />
          </span>
        }
      />
      <div
        className="grid transition-[grid-template-rows] duration-[380ms] [transition-timing-function:var(--ease-emphasized)]"
        style={{ gridTemplateRows: open ? "1fr" : "0fr" }}
      >
        <div className="min-h-0 overflow-hidden">
          {/* on the tray's own 4px gutter, like every set of wells in one card */}
          <div className="grid grid-cols-1 gap-1 @min-[760px]:grid-cols-2">
            {insights.map((i) => (
              <CardSurface
                key={i.id}
                data-insight={i.id}
                className="gap-3 bg-[color-mix(in_oklab,var(--info)_7%,var(--card))] p-4 @min-[560px]:p-5"
              >
                <div className="flex items-start gap-3">
                  <span className="grid size-8 shrink-0 place-items-center rounded-full [corner-shape:round] border border-[color-mix(in_srgb,var(--info)_38%,transparent)] bg-card text-[var(--info)]">
                    <Icon name="bulb" size={18} />
                  </span>
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <p className="text-md leading-6 font-semibold text-pretty text-foreground">
                      {i.subject && <span className="text-[var(--info)]">{i.subject} </span>}
                      {i.title}
                    </p>
                    {i.sub && <p className="text-base leading-[1.45] text-pretty text-muted-foreground">{i.sub}</p>}
                  </div>
                </div>
                {(i.action || i.impact) && (
                  <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pl-11">
                    <span className="flex items-center gap-2">{i.action}</span>
                    {i.impact && (
                      <StatusBadge tone={IMPACT_TONE[i.impact]} dot={false}>
                        {i.impact} Impact
                      </StatusBadge>
                    )}
                  </div>
                )}
              </CardSurface>
            ))}
          </div>
        </div>
      </div>
    </Card>
  )
}

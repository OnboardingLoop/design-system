import * as React from "react"

import { cn } from "@/lib/utils"
import { StatusBadge } from "./chip"

/* ============================================================================
   StatusStrip — a run of days, one bar each, saying whether something was up.

   The settings rail's "Active · Status last 30 days" (the tracking snippet,
   seen every day for a month) is the first seat; any service, snippet or
   integration that is either reporting or not on a given day reads the same
   way. A bar is the success green by default; a day listed in `down` is the
   warning orange; a day in `off` is a hollow bar (nothing was expected of it,
   the account did not exist yet). Newest day on the right, as a calendar runs.
   ========================================================================== */

export function StatusStrip({
  days = 30,
  down = [],
  off = [],
  badge = "Active",
  tone,
  label = `Status last ${days} days`,
  dates,
  className,
  ...props
}: React.ComponentProps<"div"> & {
  days?: number
  /** indexes (0 = the oldest day) that were down */
  down?: number[]
  /** indexes that do not count (before the account existed) */
  off?: number[]
  badge?: React.ReactNode
  /** the badge's tone; left alone it says the state NOW: orange only if the
   *  newest day is down, since the badge is about today and the bars are
   *  about the month */
  tone?: "success" | "warning"
  label?: React.ReactNode
  /** a title per bar, for the pointer */
  dates?: (i: number) => string
}) {
  const badgeTone = tone ?? (down.includes(days - 1) ? "warning" : "success")
  return (
    <div data-slot="status-strip" className={cn("flex flex-col gap-2", className)} {...props}>
      <div className="flex items-center gap-2">
        <StatusBadge tone={badgeTone} dot={false}>
          {badge}
        </StatusBadge>
        <span className="min-w-0 truncate text-sm text-muted-foreground">{label}</span>
      </div>
      <div className="flex h-4 items-stretch gap-[3px]" role="img" aria-label={typeof label === "string" ? label : undefined}>
        {Array.from({ length: days }, (_, i) => {
          const isDown = down.includes(i)
          const isOff = off.includes(i)
          return (
            <span
              key={i}
              title={dates?.(i)}
              data-state={isOff ? "off" : isDown ? "down" : "up"}
              className={cn(
                "min-w-0 flex-1 rounded-[2px]",
                isOff ? "border border-border bg-transparent" : isDown ? "bg-[var(--warning)]" : "bg-[var(--success)]"
              )}
            />
          )
        })}
      </div>
    </div>
  )
}

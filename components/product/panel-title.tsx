import * as React from "react"

import { cn } from "@/lib/utils"
import { CardHeader } from "@/components/base/card"
import { Icon, type IconName } from "@/components/base/icon"
import { InfoTip } from "./tooltip"

/* ============================================================================
   PanelTitle — the lockup every product panel wears.

   The Figma calls it a "Section header": the panel's glyph, its name
   underlined as a thing with a definition, the info glyph that gives that
   definition, then whatever the panel offers on the right. Born in the [client]
   portal's Analytics page (2026-09-08), where four panels wearing it had
   already started drifting at two; the [client]s page took it next, and on
   2026-09-30 the Insights panel, the Page Performance boards and the [client]s
   and Recordings tables made it a component of the house rather than one
   page's export. (It is not `PanelHeader`: card-header.tsx already owns that
   name for the agent card's top band, and two lockups with one name is how a
   consumer imports the wrong one.)

   `PeriodChip` is the right-hand slot most of them fill: the range these
   numbers cover, said once per panel.
   ========================================================================== */

export function PanelTitle({
  icon,
  title,
  info,
  action,
  className,
}: {
  icon: IconName
  title: React.ReactNode
  /** the definition behind the info glyph; none = no glyph and no underline.
   *  A node since 2026-11-03: the [client]s table hangs the agency partners'
   *  posts under its sentence ([client], <PartnerTip>). */
  info?: React.ReactNode
  action?: React.ReactNode
  className?: string
}) {
  return (
    <CardHeader className={cn("gap-2 py-3.5", className)} action={action}>
      <span className="flex min-w-0 flex-1 items-center gap-2">
        <Icon name={icon} size={20} className="shrink-0 text-[var(--ctl-icon)]" />
        <span
          className={cn(
            "min-w-0 truncate text-md leading-6 font-semibold text-foreground",
            info && "underline decoration-border-strong decoration-from-font underline-offset-[3px]"
          )}
        >
          {title}
        </span>
        {info && <InfoTip content={info} />}
      </span>
    </CardHeader>
  )
}

/** the range these numbers cover, in a panel header's right-hand slot */
export function PeriodChip({ period, className }: { period: React.ReactNode; className?: string }) {
  return (
    <span className={cn("flex shrink-0 items-center gap-2", className)}>
      <span className="hidden text-xs leading-4 text-muted-foreground @min-[620px]:inline">This period:</span>
      <span className="inline-flex h-[26px] items-center rounded-full [corner-shape:round] border border-border bg-surface px-2.5 text-base font-medium whitespace-nowrap text-foreground">
        {period}
      </span>
    </span>
  )
}

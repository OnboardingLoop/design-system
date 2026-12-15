import * as React from "react"

import { cn } from "@/lib/utils"
import { Icon, type IconName } from "../base/icon"

/* ============================================================================
   KeyBadge — the small leading mark on a row: a letter, a number, or an icon.

   It is the badge `<Choices>` puts at the head of every option (A / B / C, or a
   symbol when the options have one of their own). It lives here because the
   onboarding check's report wanted the SAME mark as a numbered index on its
   cards, and the alternative was drawing a second 22px badge two files away that
   would then drift from this one.

   TWO SHAPES. The squircle is the default (a lettered option row); `round` is
   for a plain ordinal, where a circle reads as a number in a list rather than as
   something to press.

   SELECTED fills it and knocks the glyph out, which is what keeps A / B / C
   legible at 12px on a saturated ground: with the primary ink by default, or
   with the semantic green (`tone="success"`) where the selection is a
   CONFIRMATION, the way <Choices> wears it (Bal, 2026-10-08).
   ========================================================================== */

export type KeyBadgeProps = React.ComponentProps<"span"> & {
  /** an icon instead of a glyph */
  icon?: IconName
  /** filled + knocked out */
  selected?: boolean
  /** what `selected` fills with: the brand ink, or the confirmation green */
  tone?: "primary" | "success"
  /** a true circle rather than the house squircle */
  round?: boolean
}

export function KeyBadge({ icon, selected, tone = "primary", round, className, children, ...props }: KeyBadgeProps) {
  return (
    <span
      data-slot="key-badge"
      className={cn(
        "box-border grid h-[22px] min-w-[22px] shrink-0 place-items-center border px-[5px] text-xs leading-none font-semibold tabular-nums transition-[border-color,color,background]",
        round ? "rounded-full [corner-shape:round]" : "rounded-sm",
        selected
          ? tone === "success"
            ? "border-success bg-success text-[var(--neutral-0)]"
            : "border-primary bg-primary text-primary-foreground"
          : "border-border-strong text-muted-foreground",
        className
      )}
      {...props}
    >
      {icon ? <Icon name={icon} size={16} /> : children}
    </span>
  )
}

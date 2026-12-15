import * as React from "react"

import { cn } from "@/lib/utils"
import { Icon, type IconName } from "../base/icon"
import { Tooltip } from "./tooltip"

// Ported from the kit (kit/nav-item.css .bp-nav-item): ONE row reused by every
// sidebar / sub-nav list. Icon rows and text rows share metrics (label rides a
// 20px line-box). The icon tips left on hover; `current` marks the row (soft
// fill + faint inset ring + 600 weight). Neutralized to tokens so it adapts to
// dark mode, unlike the kit's hard-coded greys.
type NavItemProps = React.ComponentProps<"button"> & {
  icon?: IconName
  /** a custom leading element in place of `icon` (e.g. a status dot); owns its own
   *  17px footprint. `icon` wins if both are given. */
  leading?: React.ReactNode
  /** the trailing mark: a count or a word in the house Chip. A NUMBER wears
   *  the small chip, a WORD the medium one (Bal, 2026-10-13; chip.tsx) */
  tail?: React.ReactNode
  /** a small mark riding the icon's top-right corner (a done check on a
   *  collapsed rail row, where the tail is hidden) */
  mark?: React.ReactNode
  current?: boolean
  /** collapse to a centered icon rail (label + tail hidden). A FOLDED ROW
   *  NAMES ITSELF ON HOVER (Bal, 2026-10-15: "when you hover over them, you
   *  see a tooltip to the right with a little triangle pointing to the
   *  left"): the house hint (tooltip.tsx Tooltip, at once, not the browser's
   *  own title after a second), to the right of the icon, saying the label.
   *  A `title` given to a folded row is that hint's words, never a native
   *  tooltip; an open row passes its `title` through untouched. */
  collapsed?: boolean
  /** THE LOCKED STATE, one look everywhere (Bal, 2026-10-08): a small light
   *  grey padlock at the row's end (kit.css `.bp-nav-lock`), the row reads as
   *  unavailable to assistive tech, and on the collapsed rail NOTHING marks it:
   *  the lock is a quiet indicator, not a badge. A `tail` given alongside wins
   *  (a preset's own locked badge, the portal's "Snippet required"). Pass it
   *  instead of drawing a padlock by hand. */
  locked?: boolean
}

function NavItem({ icon, leading, tail, mark, current, collapsed, locked, className, children, title, ...props }: NavItemProps) {
  const end = tail ?? (locked ? <Icon name="lock" size={14} className="bp-nav-lock" aria-label="Locked" /> : null)
  const inner = (
    <>
      {icon ? (
        // the icon reads LIGHTER than the label; it darkens (not to full ink) on hover/current
        <span className="relative flex size-[18px] shrink-0 place-items-center text-[var(--ctl-icon)] transition-colors duration-[120ms] group-hover:text-[var(--ctl-icon-on)] group-data-[current=true]:text-[var(--ctl-icon-on)]">
          <Icon name={icon} size={18} className="bp-navicon" />
          {mark && <span className="absolute -top-1.5 -right-2 grid place-items-center rounded-full [corner-shape:round] bg-card">{mark}</span>}
        </span>
      ) : (
        leading
      )}
      {!collapsed && <span className="min-w-0 flex-1 truncate leading-5">{children}</span>}
      {!collapsed && end && <span className="ml-auto flex shrink-0 items-center">{end}</span>}
    </>
  )
  const button = (
    <button
      data-slot="nav-item"
      data-current={current || undefined}
      data-locked={locked || undefined}
      title={collapsed ? undefined : title}
      className={cn(
        // same box as the button family: 34px tall (= the CTA height), 16px squircle,
        // 500 weight. hover + selected share a LIGHT fill (~content-canvas grey) + a faint
        // outline a hair darker than the fill — not the darker mix that read too heavy.
        // control-family sibling: shares the locked globals (radius/hover/outline/icon
        // colour) via the --ctl-* tokens; only the full-width left-aligned row shape is
        // its own. Change --ctl-hover once and every sibling moves together.
        "group bp-navicon-host flex min-h-[var(--ctl-h)] items-center gap-2 rounded-[var(--ctl-radius)] text-left text-base font-medium text-foreground transition-[background,color] duration-[120ms] outline-none",
        collapsed ? "size-10 justify-center p-0" : "w-full px-2.5 py-[7px]",
        "hover:bg-[var(--ctl-hover)]",
        "focus-visible:shadow-[0_0_0_3px_var(--accent-tint)]",
        "data-[current=true]:bg-[var(--ctl-selected)] data-[current=true]:shadow-[inset_0_0_0_1px_var(--ctl-outline)] data-[current=true]:font-semibold",
        className
      )}
      {...props}
    />
  )
  /* the folded row: its label as the house hint, to the right, at once */
  const label = collapsed ? (title ?? children) : null
  if (label)
    return (
      <Tooltip label={label} side="right" render={button}>
        {inner}
      </Tooltip>
    )
  return React.cloneElement(button, undefined, inner)
}

export { NavItem }
export type { NavItemProps }

import * as React from "react"

import { cn } from "@/lib/utils"
import { Icon } from "../base/icon"
import { Chip } from "./chip"

// Ported from the starter layout (.sec-head / .sec-body): a collapsible
// subsection title. Reads a hair lighter than the rows below; on hover the line
// darkens and a down-chevron builds in after the label. Click rolls the body
// up/down (grid-rows 1fr<->0fr); collapsed parks the chevron pointing right and
// swaps in a count chip of how many rows are hidden. An optional "Organize"
// action shows only while open.
type CollapsibleSectionProps = {
  label: React.ReactNode
  /** the rolled-up row count. A number/string wears the neutral Chip; pass an
   *  ELEMENT (e.g. a StatusBadge) to render your own pill instead. */
  count?: React.ReactNode
  organize?: () => void
  /** a small control at the head's right end, shown only while OPEN, in the
   *  place the count chip takes when shut (Your Files' Add File, 2026-10-14).
   *  Rendered beside the head's button, not inside it: a button in a button
   *  is not a thing, and the head stays the section's first child for the
   *  hosts that find it there. */
  action?: React.ReactNode
  defaultCollapsed?: boolean
  collapsed?: boolean
  onCollapsedChange?: (collapsed: boolean) => void
  /** while OPEN, extend the body's clip box past the content (margin/padding
   *  cancel, so layout never moves) — for rows that ring or scale-pulse when
   *  they receive a delivery (the Context Engine), which the overflow clip
   *  would otherwise shave. Both flip off the moment a collapse starts, so the
   *  roll-up clips exactly at the content edge. Opt-in: the widened box adds
   *  scrollable overflow inside a scrolling column, so only sections in
   *  non-scrolling hosts should wear it. */
  clipPad?: boolean
  className?: string
  children: React.ReactNode
}

function CollapsibleSection({
  label,
  count,
  organize,
  action,
  defaultCollapsed = false,
  collapsed: controlled,
  onCollapsedChange,
  clipPad = false,
  className,
  children,
}: CollapsibleSectionProps) {
  const [internal, setInternal] = React.useState(defaultCollapsed)
  const collapsed = controlled ?? internal
  const toggle = () => {
    const next = !collapsed
    if (controlled === undefined) setInternal(next)
    onCollapsedChange?.(next)
  }
  return (
    <div
      data-slot="section"
      /* the section's own name, in the DOM: a coach-mark spotlights a whole
         group by it (the portal's Welcome tour frames Onboarding and Workspace
         this way), and there is nothing else in the markup that says which
         group a box is. Only when the label IS a string — a node has no name. */
      data-section={typeof label === "string" ? label : undefined}
      data-collapsed={collapsed || undefined}
      className={cn(action && "relative", className)}
    >
      <button
        type="button"
        aria-expanded={!collapsed}
        onClick={toggle}
        className="group/sec flex w-full cursor-pointer items-center gap-[5px] px-2.5 pt-2 pb-1.5 text-left text-xs leading-[1.4] font-medium text-icon transition-colors hover:text-muted-foreground"
      >
        <span className="shrink-0">{label}</span>
        <span
          className={cn(
            "grid size-3.5 shrink-0 place-items-center text-current transition-[opacity,transform] duration-[380ms] ease-[cubic-bezier(0.2,0.8,0.2,1)]",
            collapsed && "rotate-[-90deg] opacity-100"
          )}
        >
          <Icon name="chevron-down" size={14} />
        </span>
        {organize && !collapsed && (
          <span
            role="button"
            tabIndex={0}
            onClick={(e) => {
              e.stopPropagation()
              organize()
            }}
            className="ml-auto inline-flex h-5 items-center rounded-lg px-2 text-xs leading-none font-medium text-muted-foreground transition-colors hover:bg-fill hover:text-foreground"
          >
            Organize
          </span>
        )}
        {/* a plain value wears the neutral count Chip; an ELEMENT is rendered as
            given, so a section can raise its own flag while it is rolled up (the
            portal's Integrations group turns its pill orange while the tracking
            snippet is missing) */}
        {collapsed &&
          count != null &&
          (React.isValidElement(count) ? (
            <span className="ml-auto inline-flex items-center">{count}</span>
          ) : (
            <Chip className="ml-auto">{count}</Chip>
          ))}
      </button>
      {/* over the head's right end, centred on its row (pt-2 + 16.8 + pb-1.5):
          it fades with the roll, so it is never there while the chip is */}
      {action && (
        <span
          className={cn(
            "absolute top-[5px] right-2.5 flex items-center transition-opacity duration-200",
            collapsed && "pointer-events-none opacity-0"
          )}
          aria-hidden={collapsed || undefined}
        >
          {action}
        </span>
      )}
      <div
        className="grid transition-[grid-template-rows] duration-[380ms] ease-[cubic-bezier(0.2,0.8,0.2,1)]"
        style={{ gridTemplateRows: collapsed ? "0fr" : "1fr" }}
      >
        <div
          className="min-h-0 overflow-hidden"
          style={clipPad && !collapsed ? { margin: "-6px -14px", padding: "6px 14px" } : undefined}
        >
          {children}
        </div>
      </div>
    </div>
  )
}

export { CollapsibleSection }
export type { CollapsibleSectionProps }

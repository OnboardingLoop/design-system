"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { Icon, type IconName } from "../base/icon"
import { Dropdown, DropdownTrigger, DropdownContent, DropdownItem } from "./dropdown"

// ============================================================================
// ROW MENU: the two pieces a sidebar row needs to be managed in place.
//
//   <Kebab>    the three-dot menu that rides in a <NavItem>'s tail. It shows on
//              the row's hover (kit.css `.bp-kebab`), stays while its menu is
//              open, and its menu is THE ONE <Dropdown> with action rows
//              (Save Chat / Rename / Archive, the same words the chat panel's
//              Options menu uses). The trigger renders as a span: the row is
//              already a button, and a button in a button is invalid markup;
//              its clicks are stopped so they never open the row.
//   <EditRow>  the row while it is being renamed: a nav-row-shaped field with
//              the row's leading mark, focused and selected on mount; Enter and
//              blur commit, Escape cancels.
//
// PROMOTED OUT OF THE DEMO (2026-10-08). Both were local to the demo's
// workspace (DemoApp.tsx), and the method's own workspace wanted the same
// rows for its conversations the day its panel got the Options menu; a second
// copy is the failure mode, so this is the one.
// ============================================================================

type KebabItem = {
  key: string
  icon: IconName
  label: string
  /** the icon is drawn filled (a saved bookmark) */
  filled?: boolean
  /** a destructive row (Archive), in the destructive ink */
  danger?: boolean
  onSelect?: () => void
}

function Kebab({ items, className, label = "Options" }: { items: KebabItem[]; className?: string; label?: string }) {
  return (
    <Dropdown>
      <DropdownTrigger
        nativeButton={false}
        render={<span role="button" tabIndex={-1} aria-label={label} />}
        className={cn("bp-kebab", className)}
        onClick={(e: React.MouseEvent) => e.stopPropagation()}
        onPointerDown={(e: React.PointerEvent) => e.stopPropagation()}
      >
        <Icon name="dots-vertical" size={16} />
      </DropdownTrigger>
      {/* ★ THE MENU'S CLICKS STOP HERE. The popup is portaled out of the row in
          the DOM, but React bubbles through portals along the REACT tree, so a
          click on Archive also reached the row's own onClick and re-opened the
          conversation being archived (found 2026-10-08 on the method's rows). */}
      <DropdownContent align="end" onClick={(e: React.MouseEvent) => e.stopPropagation()}>
        {items.map((it) => (
          <DropdownItem key={it.key} icon={it.icon} iconFilled={it.filled} danger={it.danger} onClick={it.onSelect}>
            {it.label}
          </DropdownItem>
        ))}
      </DropdownContent>
    </Dropdown>
  )
}

function EditRow({
  initial,
  leading,
  onCommit,
  onCancel,
  className,
}: {
  initial: string
  /** the row's own leading mark (its icon or dot), kept in place while editing */
  leading?: React.ReactNode
  onCommit: (value: string) => void
  onCancel: () => void
  className?: string
}) {
  const [v, setV] = React.useState(initial)
  const ref = React.useRef<HTMLInputElement>(null)
  React.useEffect(() => {
    ref.current?.focus()
    ref.current?.select()
  }, [])
  return (
    <div
      data-slot="edit-row"
      className={cn(
        "flex min-h-9 items-center gap-2 rounded-lg [corner-shape:superellipse(1.5)] bg-[var(--ctl-hover)] px-2.5 py-2 shadow-[inset_0_0_0_1px_var(--ctl-outline)]",
        className
      )}
    >
      {leading}
      <input
        ref={ref}
        value={v}
        onChange={(e) => setV(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault()
            onCommit(v)
          } else if (e.key === "Escape") {
            onCancel()
          }
        }}
        onBlur={() => onCommit(v)}
        aria-label="Rename"
        className="min-w-0 flex-1 border-none bg-transparent text-base leading-5 text-foreground outline-none"
      />
    </div>
  )
}

export { Kebab, EditRow }
export type { KebabItem }

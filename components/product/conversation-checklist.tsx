import * as React from "react"

import { cn } from "@/lib/utils"
import { Checkmark } from "../base/checkmark"

// A lightweight checklist the agent posts INSIDE the conversation (modelled on
// the starter-layout .bp-check-row): a small titled card of checkable rows that
// tick off in place, with a running count. Distinct from the onboarding
// <ChecklistItem> (the big accent rings) — this is a compact to-do the agent
// surfaces mid-thread, so it sits as a conversation child under a bot bubble.
//
// ITS PARTS ARE EXPORTED (2026-09-21): <ChecklistCard> is the bordered box,
// <ChecklistCardHead> the title row with the count, <ChecklistCardRow> one
// checkable row. <ConversationChecklist> is those three composed, and it is
// the one to reach for on a page. A host that has to time each part on its own
// (the video engine, where a card is five elements and never one lump) composes
// the parts directly, the way AttachedCard composes Card / CardHeader /
// CardSurface. Same markup either way, so the two can never drift.

export type ChecklistRow = { id?: string; label: React.ReactNode; done?: boolean }

/** the bordered box the rows live in */
function ChecklistCard({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="conversation-checklist"
      className={cn(
        "w-full overflow-hidden rounded-lg border border-border-strong bg-card [corner-shape:superellipse(1.5)]",
        className
      )}
      {...props}
    />
  )
}

/** the title row: a name on the left, the running count on the right */
function ChecklistCardHead({
  title,
  count,
  total,
  className,
  children,
  ...props
}: React.ComponentProps<"div"> & { title?: React.ReactNode; count: number; total: number }) {
  return (
    <div
      data-slot="conversation-checklist-head"
      className={cn("flex items-center gap-2 border-b border-border px-3 py-2", className)}
      {...props}
    >
      {title && <span className="min-w-0 flex-1 truncate text-sm font-semibold text-foreground">{title}</span>}
      {children}
      <span className="shrink-0 text-xs font-medium tabular-nums text-muted-foreground">
        {count}/{total}
      </span>
    </div>
  )
}

/** the rows' column, with the house gutter */
function ChecklistCardRows({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="conversation-checklist-rows" className={cn("flex flex-col gap-0.5 p-1.5", className)} {...props} />
}

/** one checkable row. `mark` replaces the tick node (a host animating it) */
function ChecklistCardRow({
  checked,
  label,
  mark,
  still,
  tone,
  className,
  ...props
}: Omit<React.ComponentProps<"button">, "children"> & {
  checked: boolean
  label: React.ReactNode
  mark?: React.ReactNode
  /** the agent ticks it, not the visitor: a plain row, no hover, not a button */
  still?: boolean
  /** the tick's tone; "success" = the semantic green of a thing done */
  tone?: "primary" | "success"
}) {
  const Row = (still ? "div" : "button") as "button"
  return (
    <Row
      {...(still ? {} : { type: "button" as const })}
      data-slot="conversation-checklist-row"
      data-checked={checked || undefined}
      className={cn(
        "group/row flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors [corner-shape:superellipse(1.5)]",
        !still && "hover:bg-fill",
        className
      )}
      {...props}
    >
      {/* the circular approve mark, not a square checkbox: these rows are
          the agent's own to-dos ticking off, the same mark it wears on
          every completed beat */}
      {mark ?? <Checkmark filled={checked} size={18} tone={tone} />}
      <span
        className={cn(
          "min-w-0 flex-1 truncate text-base font-medium transition-colors",
          checked ? "text-done line-through" : "text-foreground"
        )}
      >
        {label}
      </span>
    </Row>
  )
}

type ConversationChecklistProps = Omit<React.ComponentProps<"div">, "onChange"> & {
  items: ChecklistRow[]
  title?: React.ReactNode
  onChange?: (doneIds: string[]) => void
  /** CONTROLLED done ids — the AGENT drives the ticks (the portal's analysis
   *  beats); rows stop toggling on click while controlled */
  value?: string[]
  /** the ticks' tone (the map app's work: "success", Bal 2026-10-12) */
  tone?: "primary" | "success"
}

function ConversationChecklist({ items, title, onChange, value, tone, className, ...props }: ConversationChecklistProps) {
  const keyed = React.useMemo(() => items.map((it, i) => ({ ...it, key: it.id ?? String(i) })), [items])
  const [doneState, setDone] = React.useState<Set<string>>(
    () => new Set(keyed.filter((it) => it.done).map((it) => it.key))
  )
  const controlled = value != null
  const done = controlled ? new Set(value) : doneState
  const toggle = (key: string) => {
    if (controlled) return
    setDone((prev) => {
      const next = new Set(prev)
      next.has(key) ? next.delete(key) : next.add(key)
      onChange?.([...next])
      return next
    })
  }
  const total = keyed.length
  const count = keyed.filter((it) => done.has(it.key)).length

  return (
    <ChecklistCard className={className} {...props}>
      {(title || total > 0) && <ChecklistCardHead title={title} count={count} total={total} />}
      <ChecklistCardRows>
        {keyed.map((it) => (
          /* controlled = the agent's to-dos: they are not the visitor's to click */
          <ChecklistCardRow key={it.key} checked={done.has(it.key)} label={it.label} still={controlled} tone={tone} onClick={controlled ? undefined : () => toggle(it.key)} />
        ))}
      </ChecklistCardRows>
    </ChecklistCard>
  )
}

export { ConversationChecklist, ChecklistCard, ChecklistCardHead, ChecklistCardRows, ChecklistCardRow }
export type { ConversationChecklistProps }

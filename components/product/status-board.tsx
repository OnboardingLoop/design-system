import * as React from "react"

import { cn } from "@/lib/utils"
import { Checkmark } from "../base/checkmark"
import { Icon } from "../base/icon"
import { DoodleLottie, type DoodleName } from "./doodle"

// ============================================================================
// StatusBoard — WHERE SOMETHING STANDS, said in three lines beside a doodle.
//
// Not a checklist (nothing here is a task you can do) and not a card: it is the
// answer to "what is happening with my thing right now", and the three states
// it can say are the three answers that matter — one part is DONE, one part is
// still WORKING, and one part is a fact you should know before you read the
// numbers on the screen.
//
// It exists because the [client] portal has to say the same three lines in three
// different sizes and three different places (Bal, 2026-09-08): the nav
// footer's trial card, the Add My Store page once the snippet is live, and the
// banner over every workspace page. "This page and the card in the main nav
// should replicate each other" is a requirement a second copy cannot meet, so
// the copy is a `rows` array the host owns and this is the only thing that
// draws it.
//
// ONE LAYOUT, three sizes: the doodle on the left, the words on the right, the
// optional action pinned to the far end. `dense` is the nav-column size, where
// the column is 200px wide and the type steps down with it.
// ============================================================================

export type StatusState =
  /** finished, and it stays finished */
  | "done"
  /** running now — the mark pulses, because a static dot reads as stalled */
  | "working"
  /** neither: something true the reader needs before they trust the screen */
  | "note"

export type StatusRow = { state: StatusState; label: React.ReactNode }

/** the mark for a row's state. The done mark is THE house checkmark — there is
 *  only ever one of those (Bal) — and the other two are deliberately not checks,
 *  because "still loading" and "not yours yet" are not achievements. */
function Mark({ state, size }: { state: StatusState; size: number }) {
  if (state === "done") return <Checkmark filled size={size} className="shrink-0" />
  if (state === "working")
    return (
      <span
        aria-hidden="true"
        className="bp-status__pulse shrink-0"
        style={{ width: size, height: size }}
      />
    )
  return <Icon name="flask" size={size} className="shrink-0 text-warning" />
}

export function StatusRows({
  rows,
  dense,
  className,
}: {
  rows: StatusRow[]
  dense?: boolean
  className?: string
}) {
  return (
    <ul className={cn("bp-status__rows", dense && "is-dense", className)}>
      {rows.map((r, i) => (
        <li key={i} className="bp-status__row" data-state={r.state}>
          <Mark state={r.state} size={dense ? 15 : 17} />
          <span className="min-w-0">{r.label}</span>
        </li>
      ))}
    </ul>
  )
}

export function StatusBoard({
  lottie,
  art = 72,
  title,
  sub,
  rows,
  action,
  footer,
  dense,
  className,
  ...props
}: Omit<React.ComponentProps<"div">, "title"> & {
  lottie: DoodleName
  /** the doodle's box, in px */
  art?: number
  title?: React.ReactNode
  sub?: React.ReactNode
  rows?: StatusRow[]
  /** a button at the FAR END of the board — a banner's shape, where the words
   *  are a status and the button is the one move off it */
  action?: React.ReactNode
  /** a button UNDER the words instead, lined up with them. A page's shape:
   *  with no card around the board, an action pinned to the right edge of an
   *  860px column reads as belonging to nothing. */
  footer?: React.ReactNode
  /** the nav column's size: smaller type, tighter rows */
  dense?: boolean
}) {
  return (
    <div
      data-slot="status-board"
      className={cn("bp-status", dense && "is-dense", className)}
      {...props}
    >
      {/* the doodle LOOPS here on purpose: every one of these boards is saying
          that something is still happening, and a drawing that stops holds the
          opposite */}
      <DoodleLottie name={lottie} className="bp-status__art" style={{ width: art, height: art }} />
      <div className="bp-status__body">
        {title && <span className="bp-status__title">{title}</span>}
        {sub && <p className="bp-status__sub">{sub}</p>}
        {rows && rows.length > 0 && <StatusRows rows={rows} dense={dense} />}
        {footer && <div className="bp-status__footer">{footer}</div>}
      </div>
      {action && <div className="bp-status__action">{action}</div>}
    </div>
  )
}

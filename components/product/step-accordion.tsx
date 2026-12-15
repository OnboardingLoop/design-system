import * as React from "react"

import { cn } from "@/lib/utils"
import { Icon } from "../base/icon"
import { Checkmark } from "../base/checkmark"

// A content-area STEP accordion (kit.css .bp-stepacc): the head is a centered
// step label between two hairlines (the conversation-divider idiom) with a
// chevron, and the body rolls open / closed on the same grid-rows ease the
// sidebar's CollapsibleSection uses. Steps stack down a page (a campaign laid
// out as step 1 / 2 / 3); a host opens them one after another so the visitor
// reads them as separate steps before the content is there.
//
// `done` marks the step approved (a green check joins the label); `locked`
// grays the body out and turns its controls off (a later step the visitor
// peeks at before the one before it is approved: they can see it, not use it).
type StepAccordionProps = {
  /** the step number ("Step 2") */
  n: number
  label: React.ReactNode
  open: boolean
  onOpenChange?: (open: boolean) => void
  /** the step is approved: a green check joins the label */
  done?: boolean
  /** the body is visible but grayed out and inert (an earlier step comes first) */
  locked?: boolean
  className?: string
  children: React.ReactNode
}

function StepAccordion({ n, label, open, onOpenChange, done, locked, className, children }: StepAccordionProps) {
  return (
    <section
      data-slot="step-accordion"
      data-open={open || undefined}
      data-done={done || undefined}
      data-locked={locked || undefined}
      className={cn("bp-stepacc", className)}
    >
      <button type="button" className="bp-stepacc__head" aria-expanded={open} onClick={() => onOpenChange?.(!open)}>
        <span className="bp-stepacc__line" aria-hidden="true" />
        <span className="bp-stepacc__label">
          {done && <Checkmark filled size={16} className="bp-stepacc__check" />}
          <span className="bp-stepacc__n">Step {n}</span>
          <span className="bp-stepacc__l">{label}</span>
          <span className={cn("bp-stepacc__chev", open && "is-open")}>
            <Icon name="chevron-down" size={14} />
          </span>
        </span>
        <span className="bp-stepacc__line" aria-hidden="true" />
      </button>
      <div className="bp-stepacc__roll" style={{ gridTemplateRows: open ? "1fr" : "0fr" }}>
        <div className={cn("bp-stepacc__clip", open && "is-open")}>
          <div className={cn("bp-stepacc__body", locked && "is-locked")} aria-disabled={locked || undefined}>
            {children}
          </div>
        </div>
      </div>
    </section>
  )
}

export { StepAccordion }
export type { StepAccordionProps }

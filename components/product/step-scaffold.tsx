import * as React from "react"

import { cn } from "@/lib/utils"
import { StepAccordion } from "./step-accordion"

// ============================================================================
// StepScaffold — A PAGE THAT IS WALKED, ONE STEP AT A TIME.
//
// Several <StepAccordion>s stacked down a content area, of which exactly one is
// open. Only step 1 opens on arrival; the later steps are visible but closed,
// and peeking into one shows it grayed out and inert. Completing a step marks
// it, rolls the next one open, and scrolls that one to the TOP of the page so
// the finished step rides off above it — a measured bottom spacer is what lets
// the LAST step get all the way up there.
//
// It was [client]'s `CampaignStepsScaffold` (the campaign built as Target →
// Copy → Delivery) until 2026-09-07, when the [client] portal's Store page
// needed the same thing for installing a snippet: pick your platform, add the
// tracking snippet, add the pixel, verify. Same shape, different content and a
// different store, so the shape moved here and the two hosts keep only what is
// theirs (the reuse rule: a second copy is the failure).
//
// WHAT A HOST OWNS: its own state. This component holds only which accordion is
// open and how much room the last one needs; "step N is complete" lives in the
// host's live store, arrives as `doneCount`, and is written by `onComplete`.
// That is the whole reason it is reusable — a scaffold that wrote to one demo's
// store could only ever be that demo's.
//
// THE VERB IS THE HOST'S TOO. [client] APPROVES a step (it is reviewing work
// the agent did); the portal COMPLETES one (it is doing the work itself). The
// scaffold says neither — it renders whatever `cta` the host puts under a body.
// ============================================================================

export type StepSpec = {
  label: React.ReactNode
  /** the step is finished: a green check joins its label */
  done: boolean
  /** an earlier step comes first: visible, grayed out, inert */
  locked: boolean
  body: React.ReactNode
  /** the row under the body — the button that finishes this step */
  cta?: React.ReactNode
}

export type StepsApi = {
  /** step `i` (0-based) is finished: mark it, open the next, ride it to the top */
  completeStep: (i: number) => void
  scrollStepToTop: (i: number) => void
}

export interface StepScaffoldProps {
  /** anything above step 1 (a section header, a status line) */
  lead?: React.ReactNode
  /** how many steps are finished, from the HOST's store */
  doneCount: number
  /** the whole thing is finished: every step arrives open rather than walked */
  allDone?: boolean
  steps: (api: StepsApi) => StepSpec[]
  /** a step was finished (0-based): the host writes its own store here */
  onComplete?: (i: number) => void
  /** …and again ~1.2s later, once the next step has ridden up: the host runs
   *  the coach that points into it (a tooltip aimed at a moving target lands
   *  on empty page) */
  onSettled?: (i: number) => void
  /** the column's measure; the campaign builder's 860 by default */
  maxWidth?: number
  className?: string
}

export function StepScaffold({
  lead,
  doneCount,
  allDone,
  steps,
  onComplete,
  onSettled,
  maxWidth = 860,
  className,
}: StepScaffoldProps) {
  const count = React.useRef(0)
  const [open, setOpen] = React.useState<boolean[]>(() => [])
  const [spacer, setSpacer] = React.useState(0)
  const rootRef = React.useRef<HTMLDivElement>(null)
  const colRef = React.useRef<HTMLDivElement>(null)
  const stepEls = React.useRef<(HTMLDivElement | null)[]>([])
  /* WHAT IS OPEN WHEN YOU ARRIVE. Read once, on mount, because from then on the
     walk itself decides (completing a step opens the next).

     Finished, and everything is open — there is nothing left to walk. Mid-walk,
     the finished steps and THE ONE YOU ARE ON are open and the rest are still
     closed, which is the same picture the walk draws as you go; opening all of
     them meant leaving a page and coming back turned steps 3 and 4 into
     open-but-grayed panels you had never been shown. Fresh, nothing is open yet:
     step 1 rolls open below, a beat after the steps have built in. */
  const arrived = React.useRef(doneCount)
  const arrivedAll = React.useRef(!!allDone)
  const defaultOpen = (i: number) =>
    arrivedAll.current || (arrived.current > 0 && i <= arrived.current)
  const isOpen = (i: number) => open[i] ?? defaultOpen(i)
  const set = (i: number) => (v: boolean) =>
    setOpen((o) => {
      const n = Array.from({ length: Math.max(count.current, i + 1) }, (_, j) => o[j] ?? defaultOpen(j))
      n[i] = v
      return n
    })
  // a fresh arrival: step 1 rolls open a beat after the steps have built in
  React.useEffect(() => {
    if (arrivedAll.current || arrived.current > 0) return
    const t = window.setTimeout(() => set(0)(true), 900)
    return () => window.clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const scrollStepToTop = (i: number) => {
    const scroller = rootRef.current
    const el = stepEls.current[i]
    const col = colRef.current
    if (!scroller || !el || !col) return
    const sTop = scroller.getBoundingClientRect().top
    const elTop = el.getBoundingClientRect().top - sTop + scroller.scrollTop
    const colBottom = col.getBoundingClientRect().bottom - sTop + scroller.scrollTop
    const need = scroller.clientHeight - (colBottom - elTop) - 12
    setSpacer((s) => Math.max(s, need))
    requestAnimationFrame(() => scroller.scrollTo({ top: elTop - 12, behavior: "smooth" }))
  }
  const completeStep = (i: number) => {
    onComplete?.(i)
    set(i + 1)(true)
    window.setTimeout(() => scrollStepToTop(i + 1), 460)
    window.setTimeout(() => onSettled?.(i), 1200)
  }
  const specs = steps({ completeStep, scrollStepToTop })
  count.current = specs.length
  return (
    <div
      ref={rootRef}
      className={cn(
        "@container absolute inset-0 overflow-y-auto [scrollbar-gutter:stable] pt-3 pr-1 pb-[120px] pl-3.5",
        className
      )}
      /* the coach's reveal-room helper scrolls THIS element (see the presets'
         _coach.ts): a tooltip under a step near the bottom of the page has to
         be able to make room for itself without leaving the step */
      data-step-scroller
    >
      <div ref={colRef} className="mx-auto flex flex-col" style={{ maxWidth }}>
        {lead}
        {specs.map((st, i) => (
          <div
            key={i}
            className="pv-card"
            style={i > 0 ? { animationDelay: `${i * 160}ms` } : undefined}
            ref={(el) => {
              stepEls.current[i] = el
            }}
          >
            <StepAccordion n={i + 1} label={st.label} open={isOpen(i)} onOpenChange={set(i)} done={st.done} locked={st.locked}>
              {st.body}
              {st.cta}
            </StepAccordion>
          </div>
        ))}
      </div>
      {/* room below the last step so it can ride right up to the top */}
      <div aria-hidden="true" style={{ height: spacer }} />
    </div>
  )
}

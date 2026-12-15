import * as React from "react"
import { flushSync } from "react-dom"

import { cn } from "@/lib/utils"

// The ONE pagination indicator (kit.css .bp-pager): a row of dots where the
// CURRENT step is a filled pill, three dots wide, so the position reads at a
// glance; advancing eases the pill along the row. Used under a multi-step modal
// body (the launcher's message modal), in the walkthrough coach's footer, and
// under the Fit Check's conversation.
//
// THREE STATES, NOT TWO (Bal, 2026-08-29). It used to be "current" and
// "everything else", so a row of dots told you where you were and nothing about
// how far you had come:
//   to do    a light grey fill with a slightly darker stroke — the same pair
//            the agent's chat bubble wears, so the quiet dots belong to the
//            same family as the quiet surface above them
//   done     filled with the primary ink, and 2px taller than a to-do dot
//   current  the same filled ink as a done step, as a pill
// The two FILLED states share a height because they are the same fact (this one
// is behind you or under you); the to-do dots sit smaller so the filled run
// reads as a single advancing bar rather than as six equal marks.
//
// ★ UNLESS NOTHING IS BEHIND YOU. `carousel` drops the done state, so the pill
// is the only filled mark and every other dot is the same quiet grey whichever
// side of it they sit on (Bal, 2026-09-08). A rotating testimonial is not a
// journey with progress through it: the third quote is not further along than
// the first, it is just the one showing, and a filling bar would promise a
// finish line that never arrives.
//
// `inverse` sits it on a filled band (the modal's hero header).
type PagerDotsProps = React.ComponentProps<"span"> & {
  index: number
  total: number
  /** a rotator, not a stepper: only the current dot is filled */
  carousel?: boolean
  inverse?: boolean
}

function PagerDots({ index, total, carousel, inverse, className, ...props }: PagerDotsProps) {
  // one dot is not pagination — it is a dot. A single-step flow renders nothing
  // rather than a lone "1 of 1" that reads as a broken tour (Bal, 2026-08-27).
  if (total <= 1) return null
  return (
    <span
      data-slot="pager-dots"
      role="img"
      aria-label={carousel ? `${index + 1} of ${total}` : `Step ${index + 1} of ${total}`}
      className={cn("bp-pager", inverse && "bp-pager--inverse", className)}
      {...props}
    >
      {Array.from({ length: total }, (_, i) => (
        <span key={i} className={cn("bp-pager__dot", i === index && "is-on", !carousel && i < index && "is-done")} />
      ))}
    </span>
  )
}

/** the same dots built as plain DOM (for the launcher engine's coach footer) */
function pagerDotsDom(index: number, total: number): HTMLElement[] {
  return Array.from({ length: total }, (_, i) => {
    const d = document.createElement("span")
    d.className = "bp-pager__dot" + (i === index ? " is-on" : i < index ? " is-done" : "")
    return d
  })
}

// A multi-step body that never hard-cuts between steps (kit.css .bp-steppane):
// when `step` changes the leaving content fades out quickly (140ms), then the
// arriving content builds in as a stagger. `onSwapped` fires the moment the new
// step is in the DOM (the launcher re-measures its modal on it).
type StepPaneProps = {
  step: React.Key
  children: React.ReactNode
  onSwapped?: () => void
  className?: string
}

function StepPane({ step, children, onSwapped, className }: StepPaneProps) {
  const [display, setDisplay] = React.useState<{ step: React.Key; node: React.ReactNode; phase: "idle" | "out" | "in" }>({
    step,
    node: children,
    phase: "idle",
  })
  // the last children rendered for the CURRENT step (frozen while leaving)
  const lastRef = React.useRef(children)
  React.useLayoutEffect(() => {
    if (step === display.step && display.phase !== "out") lastRef.current = children
  })
  const swapped = React.useRef(onSwapped)
  swapped.current = onSwapped
  const latest = React.useRef(children)
  latest.current = children
  React.useEffect(() => {
    if (step === display.step) return
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
    if (reduce) {
      /* NO flushSync HERE. This branch runs inside the effect itself, and
         flushing from a lifecycle is exactly what React warns about ("React
         cannot flush when React is already rendering"); the timed branch below
         is fine because it runs from a timer. The swap is instant either way,
         so `onSwapped` only has to wait for the commit, and a frame is the
         cheapest honest way to wait for one. */
      setDisplay({ step, node: latest.current, phase: "idle" })
      const raf = requestAnimationFrame(() => swapped.current?.())
      return () => cancelAnimationFrame(raf)
    }
    setDisplay((d) => ({ step: d.step, node: lastRef.current, phase: "out" }))
    const t = window.setTimeout(() => {
      // commit the new step synchronously so onSwapped measures the new DOM
      flushSync(() => setDisplay({ step, node: latest.current, phase: "in" }))
      swapped.current?.()
    }, 150)
    return () => window.clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step])
  const leaving = display.phase === "out" || display.step !== step
  return (
    <div key={String(display.step)} className={cn("bp-steppane", display.phase === "out" && "is-out", display.phase === "in" && "is-in", className)}>
      {leaving ? display.node : children}
    </div>
  )
}

export { PagerDots, pagerDotsDom, StepPane }
export type { PagerDotsProps, StepPaneProps }

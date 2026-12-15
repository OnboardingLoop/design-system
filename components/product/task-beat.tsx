import * as React from "react"

import { cn } from "@/lib/utils"
import { Checkmark } from "../base/checkmark"
import { Progress } from "./progress"
import { ConversationChecklist } from "./conversation-checklist"

/* ============================================================================
   Task beats — VISIBLE WORK, inside a conversation.

   One beat is: the agent says what it is about to do, you watch it happen, and
   a result line lands with a check on it. That shape is what makes a pause read
   as work rather than as a hang, and it is the same shape everywhere an agent
   in this system takes more than a moment.

   Two flavors:
     TaskBar     a progress bar filling over `duration`
     TaskChecks  the agent's own to-do card, ticking itself off row by row

   Promoted out of `styleguide/src/presets/_task-beats.tsx` (2026-08-30), where
   only the demo could reach it. The marketing site's onboarding check runs the
   identical beat after the first answer, and a second copy of a rAF-driven bar
   plus a self-ticking checklist is exactly the drift this repo exists to stop.

   WHAT STAYED IN THE DEMO, and why: the Context Engine. A beat that flies a
   little check over to a row in a sub-nav is the DEMO's idea, not a property of
   working out loud, and a design-system component may not know that a Context
   Engine exists. The seams are here instead — `onTick`, `onFinish`, both handed
   the DOM node that just landed — and the preset hangs its flights off them.
   ========================================================================== */

function TaskResult({ result, nodeRef }: { result?: React.ReactNode; nodeRef: React.Ref<HTMLDivElement> }) {
  if (!result) return null
  return (
    <div ref={nodeRef} className="bp-task__result">
      <Checkmark filled size={16} className="shrink-0" />
      <span>{result}</span>
    </div>
  )
}

export interface TaskBarProps {
  label: string
  /** how long the bar takes to fill, ms */
  duration: number
  /** the line that lands under it when it is full */
  result?: React.ReactNode
  /** anything else the finished beat shows (live counters, confidence bars) */
  children?: React.ReactNode
  /** crossed a milestone (0-1 fractions, in order), with the bar's own node */
  onTick?: (fraction: number, bar: HTMLElement | null) => void
  milestones?: number[]
  /** the beat is done; the result node is handed over so a host can animate
   *  from it. Fires once. */
  onFinish?: (result: HTMLElement | null) => void
  className?: string
}

export function TaskBar({
  label,
  duration,
  result,
  children,
  onTick,
  milestones,
  onFinish,
  className,
}: TaskBarProps) {
  const [pct, setPct] = React.useState(0)
  const [done, setDone] = React.useState(false)
  const rootRef = React.useRef<HTMLDivElement>(null)
  const resultRef = React.useRef<HTMLDivElement>(null)
  const fired = React.useRef(false)
  const left = React.useRef<number[]>(milestones ?? [])
  const cb = React.useRef({ onTick, onFinish })
  cb.current = { onTick, onFinish }

  React.useEffect(() => {
    const t0 = performance.now()
    let raf = 0
    const tick = (now: number) => {
      const p = Math.min(1, (now - t0) / duration)
      setPct(p * 100)
      if (left.current.length && p >= left.current[0]) {
        const f = left.current.shift() as number
        cb.current.onTick?.(f, rootRef.current?.querySelector<HTMLElement>("[data-slot='progress']") ?? null)
      }
      if (p < 1) raf = requestAnimationFrame(tick)
      else setDone(true)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [duration])

  React.useEffect(() => {
    if (!done || fired.current) return
    fired.current = true
    // one frame of grace so the result node exists before it is handed over
    const t = window.setTimeout(() => cb.current.onFinish?.(resultRef.current), 350)
    return () => window.clearTimeout(t)
  }, [done])

  return (
    <div ref={rootRef} data-slot="task-beat" className={cn("bp-task", className)}>
      <Progress label={label} value={pct} instant />
      {done && <TaskResult result={result} nodeRef={resultRef} />}
      {done && children}
    </div>
  )
}

/** ★ HOW LONG A CHECKS CARD TAKES TO LEAVE, exported so a host sequencing
 *  something after it cannot drift from the animation. It is the last row's
 *  stagger plus one `bp-anim-out`, rounded up by a frame. */
export const TASK_EXIT_MS = 240

/** the house build-out cadence: quicker than the reveal, 18ms apart */
const OUT_STAGGER = 18

export interface TaskChecksProps {
  title: string
  items: string[]
  /** ms between ticks */
  stepMs: number
  result?: React.ReactNode
  onTick?: (index: number, row: HTMLElement | null) => void
  onFinish?: (result: HTMLElement | null) => void
  /** ★ REVERSE-BUILD IT OUT (Bal, 2026-08-30). A host that swaps this card for
   *  something else — the Fit Check goes checks-then-bar — used to unmount it
   *  the instant the last row ticked, so three checks the reader had just
   *  watched fill in vanished between frames. Set this, wait `TASK_EXIT_MS`,
   *  then swap.
   *
   *  It is the foundational build-out law applied to a beat: each part leaves on
   *  its own, staggered and quicker than it arrived, and the card's shell goes
   *  last so it is never an empty bordered box. The rows leave TOP-DOWN, the
   *  order they filled, because a list that empties from the bottom reads as
   *  undoing itself. */
  exiting?: boolean
  className?: string
}

export function TaskChecks({ title, items, stepMs, result, onTick, onFinish, exiting, className }: TaskChecksProps) {
  const [done, setDone] = React.useState<string[]>([])
  const finished = done.length >= items.length
  const rootRef = React.useRef<HTMLDivElement>(null)
  const resultRef = React.useRef<HTMLDivElement>(null)
  const fired = React.useRef(false)
  const cb = React.useRef({ onTick, onFinish })
  cb.current = { onTick, onFinish }

  React.useEffect(() => {
    const timers = items.map((label, i) =>
      window.setTimeout(() => {
        setDone((prev) => [...prev, label])
        const row = rootRef.current?.querySelectorAll<HTMLElement>("[data-slot='conversation-checklist'] button")[i]
        cb.current.onTick?.(i, row ?? null)
      }, 500 + i * stepMs),
    )
    return () => timers.forEach(window.clearTimeout)
  }, [items, stepMs])

  React.useEffect(() => {
    if (!finished || fired.current) return
    fired.current = true
    const t = window.setTimeout(() => cb.current.onFinish?.(resultRef.current), 350)
    return () => window.clearTimeout(t)
  }, [finished])

  React.useEffect(() => {
    if (!exiting) return
    const box = rootRef.current?.querySelector<HTMLElement>("[data-slot='conversation-checklist']")
    if (!box) return
    const rows = [...box.querySelectorAll<HTMLElement>("button")]
    // the header only when there IS one — with no title the first child is the
    // rows container, and animating it would take every row with it at once
    const head = box.firstElementChild as HTMLElement | null
    const parts = head && rows.length && !head.contains(rows[0]) ? [head, ...rows] : rows
    const play = (el: HTMLElement, delay: number) => {
      el.style.animationDelay = delay + "ms"
      el.classList.remove("bp-anim-rise", "bp-anim-out")
      void el.offsetWidth // restart rather than reuse a finished animation
      el.classList.add("bp-anim-out")
    }
    parts.forEach((el, i) => play(el, i * OUT_STAGGER))
    // the shell leaves after its contents, so the card is never an empty frame
    play(box, Math.max(0, (parts.length - 1) * OUT_STAGGER))
  }, [exiting])

  return (
    <div ref={rootRef} data-slot="task-beat" className={cn("bp-task", className)}>
      <ConversationChecklist title={title} value={done} items={items.map((label) => ({ id: label, label }))} />
      {finished && <TaskResult result={result} nodeRef={resultRef} />}
    </div>
  )
}

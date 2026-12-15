import * as React from "react"

import { cn } from "@/lib/utils"
import { DoodleLottie, type DoodleHandle, type DoodleName } from "./doodle"

// ============================================================================
// STATUS LADDER — a column of statuses that happen one after another while
// somebody waits, the way a ride app narrates finding a driver.
//
// Each step is a house doodle beside a line of words, bare on the surface: no
// bubble, no fill, no border (Bal, 2026-10-07). A dashed rail hangs down to
// the first step from whatever stands above the ladder; the step REVEALS (the
// doodle draws itself in), LOOPS its take a set number of times, then LEAVES:
// the drawing scales away and the words slide into its place and change to
// `doneLabel` ("Completed"); the next rail draws itself down and the next step
// reveals in turn. When the last step has finished, `onDone` fires and the
// caller carries on (the person who picked up starts typing), with three
// "Completed"s left hanging on the rails and no drawing in sight.
//
// The clock is the artwork's own: a step is over when its doodle has played
// its take `loops` times, so a long take waits longer than a short one and
// nothing is timed by guesswork. `minMs` is the floor under that, which is
// what keeps the ladder readable under reduced motion, where a take is over
// the moment it is asked for.
//
// Born in the [client] portal (the "finding you a real person" beat under the
// AI assistant's acknowledgement) and kept generic: any wait with stages can
// wear it. Styles: kit.css "STATUS LADDER".
// ============================================================================

export type LadderStep = {
  /** the drawing beside the words (the signal while paging, the magnifier
   *  while searching, the two people while somebody frees up) */
  doodle: DoodleName
  label: React.ReactNode
}

type Props = Omit<React.ComponentProps<"div">, "children"> & {
  steps: LadderStep[]
  /** how many times each step's doodle plays its take before pausing */
  loops?: number
  /** the least a step stays the newest, in ms, whatever its take length */
  minMs?: number
  /** the rail's draw, which is also the pause before the next step reveals */
  railMs?: number
  /** the last step has finished */
  onDone?: () => void
  /** what a finished step says in place of its words */
  doneLabel?: React.ReactNode
}

export function StatusLadder({ steps, loops = 3, minMs = 1400, railMs = 480, onDone, doneLabel = "Completed", className, ...props }: Props) {
  /** how many steps are on the page */
  const [shown, setShown] = React.useState(1)
  /** how many have finished their loops and are holding */
  const [held, setHeld] = React.useState(0)
  /** how many rails have been drawn: rail `i` hangs above step `i`, so the
   *  first one draws at once and the ladder hangs from what is above it */
  const [drawn, setDrawn] = React.useState(1)
  const done = React.useRef(onDone)
  done.current = onDone
  const timers = React.useRef<number[]>([])
  const later = (ms: number, fn: () => void) => timers.current.push(window.setTimeout(fn, ms))
  React.useEffect(() => () => timers.current.forEach(window.clearTimeout), [])
  /* a step runs its loops ONCE: `onReady` can arrive again (a re-mount under
     React's development double-effect, a prop change), and a second run would
     double the clock */
  const ran = React.useRef(new Set<number>())

  /** step `i` has drawn itself in and is holding: run its loops, then move on */
  const ready = (i: number, h: DoodleHandle | null) => {
    if (!h || ran.current.has(i)) return
    ran.current.add(i)
    const started = Date.now()
    let left = loops
    const next = () => {
      if (left-- > 0) return h.playOnce(next)
      later(Math.max(0, minMs - (Date.now() - started)), () => {
        setHeld(i + 1)
        if (i + 1 >= steps.length) return done.current?.()
        // the next rail draws down, and the next step reveals where it ends
        setDrawn(i + 2)
        later(railMs, () => setShown(i + 2))
      })
    }
    next()
  }

  return (
    <div {...props} className={cn("bp-ladder", className)} data-slot="status-ladder" data-ladder-shown={shown} data-ladder-held={held}>
      {steps.slice(0, shown).map((s, i) => (
        <React.Fragment key={i}>
          <span className="bp-ladder__rail" data-drawn={drawn > i || undefined} aria-hidden="true" />
          <div className="bp-ladder__step" data-state={held > i ? "held" : "live"} data-ladder-step={i}>
            <span className="bp-ladder__art" aria-hidden={held > i || undefined}>
              <DoodleLottie name={s.doodle} loop={false} onReady={(h) => ready(i, h)} />
            </span>
            {/* the two texts share one cell: the step's own while it runs,
                `doneLabel` once it has finished, each hidden from readers
                while the other is the one on screen */}
            <span className="bp-ladder__label">
              <span className="bp-ladder__text" aria-hidden={held > i || undefined}>
                {s.label}
              </span>
              <span className="bp-ladder__done" aria-hidden={held > i ? undefined : true}>
                {doneLabel}
              </span>
            </span>
          </div>
        </React.Fragment>
      ))}
    </div>
  )
}

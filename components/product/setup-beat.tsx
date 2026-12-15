import * as React from "react"

import { cn } from "@/lib/utils"
import { ChatIntro } from "./chat-intro"
import type { DoodleName } from "./doodle"
import { Progress } from "./progress"

// ============================================================================
// SETUP BEAT: the moment between a sign-up and a workspace. Something
// happened, it took a moment, here is how far along it is.
//
// One block, top to bottom: the working drawing (a design-system doodle,
// running) over a title and a line, the way <ChatIntro> introduces a thread;
// a hairline; and the house bar with its label on the left and its
// percentage on the right. The bar runs on its own clock, a per-frame sweep
// (hence `instant`: the bar's width transition would otherwise restart every
// frame), lands full, holds a beat, and hands over through `onDone`.
//
// It was the customer portal's sign-up page's last act, written inline, and
// then a second product drew its own version of the same moment (an empty
// state over a bare bar) and it read differently: the drawing arrived flat
// and the bar had no words (Bal, 2026-10-07: "look at what the differences
// are and turn that into a component, so whenever we use it in the future,
// it's just always consistent"). So this is the one. The numbers are the
// portal's: 1.9s of sweep and a 320ms hold.
//
// ★ EVERY PART ARRIVES ON ITS OWN, in sequence: the drawing, the title, the
// line, the rule, the bar (kit.css `.bp-setup`), the house rule for all
// motion. A caller that swaps this block in with <StepPane> gets the pane's
// out-and-in on top, which is fine: the pane fades the block, the parts
// stagger inside it.
// ============================================================================

type SetupBeatProps = {
  /** the working drawing; `workflow` is the house default for a workspace being made */
  lottie?: DoodleName
  title: React.ReactNode
  sub?: React.ReactNode
  /** the bar's label, on its left; the percentage sits on its right */
  label: React.ReactNode
  /** the sweep, ms; then the hold before the hand-over */
  fillMs?: number
  holdMs?: number
  /** the bar has landed and held: hand over */
  onDone: () => void
  className?: string
}

const FILL_MS = 1900
const HOLD_MS = 320

function SetupBeat({ lottie = "workflow", title, sub, label, fillMs = FILL_MS, holdMs = HOLD_MS, onDone, className }: SetupBeatProps) {
  const [pct, setPct] = React.useState(0)
  const done = React.useRef(onDone)
  done.current = onDone

  React.useEffect(() => {
    const t0 = performance.now()
    let raf = 0
    let hold = 0
    const step = (t: number) => {
      const p = Math.min(1, (t - t0) / fillMs)
      setPct(Math.round(p * 100))
      if (p < 1) raf = requestAnimationFrame(step)
      else hold = window.setTimeout(() => done.current(), holdMs)
    }
    raf = requestAnimationFrame(step)
    return () => {
      cancelAnimationFrame(raf)
      window.clearTimeout(hold)
    }
    // one clock for the block's life: the spans are read once, on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div data-slot="setup-beat" className={cn("bp-setup", className)}>
      <ChatIntro lottie={lottie} title={title} sub={sub} as="h2" className="bp-setup__intro" />
      <hr className="bp-setup__rule" />
      <div className="bp-setup__well">
        <Progress value={pct} label={label} instant className="bp-setup__bar" />
      </div>
    </div>
  )
}

export { SetupBeat }
export type { SetupBeatProps }

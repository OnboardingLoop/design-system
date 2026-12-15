import * as React from "react"

import { cn } from "@/lib/utils"
import { Icon } from "../base/icon"
import { DoodleLottie } from "./doodle"
import { THINK_MARKS, type ThinkMark } from "./think-marks"

// Ported from the kit (kit/chat.css .bp-thinking). The pause between a user turn
// and the agent's reply, so a wait reads as working, not broken. Four forms, and
// WHICH one is a claim about who is making you wait — see think-marks.ts, which
// is where the words and the artwork live so this component and the imperative
// conversation engine can never say different things:
//   variant="bulb"     — the lightbulb, gently breathing (the product default)
//   variant="dots"     — three pulsing dots, the guaranteed fallback contract
//   variant="radar"    — a person is being PAGED ("Pinging…", the signal doodle)
//   variant="writing"  — that person is typing ("Writing…", the feedback doodle)
// Every one but the dots is a house doodle Lottie in the same 43px seat, so they
// are all the same kind of drawing (Bal, 2026-09-08).
// The live conversation engine mounts this as a bubble variant that then morphs
// into the reply on one persistent node.

type ThinkingProps = React.ComponentProps<"div"> & {
  variant?: ThinkMark
  label?: React.ReactNode
}

function Thinking({ variant = "bulb", label, className, ...props }: ThinkingProps) {
  const spec = THINK_MARKS[variant]
  const text = label ?? spec.label
  return (
    <div data-slot="thinking" className={cn("bp-thinking", className)} {...props}>
      {variant === "dots" ? (
        <span className="bp-dots" aria-hidden="true">
          <i /><i /><i />
        </span>
      ) : spec.doodle ? (
        <span className="bp-thinking__bulb" aria-hidden="true">
          {/* the seat sizes the mark; DoodleLottie's own box has to fill it or
              lottie renders the svg at the artwork's natural size */}
          <DoodleLottie name={spec.doodle} className="size-full" />
        </span>
      ) : (
        /* the static glyph, which is what a seat outside the live conversation
           gets: the bulb's own Lottie is mounted by the engine's `mountBulb` */
        <span className="bp-thinking__bulb bp-thinking__bulb--pulse" aria-hidden="true">
          <Icon name="bulb" size={24} />
        </span>
      )}
      {text && <span className="bp-thinklbl">{text}</span>}
    </div>
  )
}

export { Thinking }
export type { ThinkingProps }

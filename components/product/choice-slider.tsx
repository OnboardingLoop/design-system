import * as React from "react"

import { cn } from "@/lib/utils"
import { Button } from "../base/button"
import { Slider, sentimentFill } from "./slider"
import { inkOn } from "@/lib/contrast"

/* ============================================================================
   ChoiceSlider — a question answered by DRAGGING between two extremes.

   A short list of options is a stack of cards; a SPECTRUM is a rail. When the
   answers genuinely run from one end of a scale to the other ("self-serve" all
   the way to "talk to sales"), a rail says that in one object, and reading the
   answer off the button as you drag is faster than reading three cards.

   THREE PARTS, AND THE MIDDLE ONE IS THE POINT:

     the rail    the design system's <Slider>, quantised to the number of steps
                 it was given. Two steps or eleven, the control is the same one.
     the ends    the two extremes, UNDER the track. They are the SCALE, not the
                 answer — which is why the button never just repeats them.
     the button  says the answer you have landed on, and accepting it IS
                 answering. Full-bleed, because it is the answer rather than a
                 secondary action beside one.

   Promoted out of the Fit Check (2026-08-30), where it was the gut question's
   own widget and then four more questions wanted it. Nothing here knows what is
   being asked; the host supplies the steps, the ends and what to do with a pick.

   THE KNOB ALWAYS CARRIES THE STEP'S MARK if the step has one, and `sentiment`
   controls only the FILL. Those are two separate decisions and they were one
   for a day, which is the note worth keeping: a rail can want a face at every
   notch (it is nicer to drag, and the mark says the answer twice) while its fill
   must stay neutral, because the red-through-green ramp is a JUDGEMENT and not
   every spectrum has a bad end. The check's "how do people get into your
   product" is exactly that: self-serve on the left is not a failing score, so
   painting it red would be the page grading an answer it never grades.

   Rule for a host: `sentiment` on when the rail runs worst-to-best. Off, with
   marks that do not rank, when it does not.

   ★ THE BUTTON WEARS THE RAIL'S COLOUR, AND POPS WHEN THE ANSWER CHANGES
   (Bal, 2026-08-30). The button IS the answer, so it should look like the place
   on the rail you are standing on rather than staying a constant black slab
   while everything above it moves. And because its LABEL is the thing that
   changes as you drag — the one part of the widget a dragger is not looking at,
   since their eye is on the knob — it takes a short scale bounce on every notch
   change to say "the words under your thumb just changed".

   Two things that had to be got right rather than assumed:

     · THE COLOUR IS A HOVER STATE, NOT THE RESTING ONE (Bal, 2026-08-30). At
       rest the button is the ordinary dark primary; the rail's colour arrives
       when you point at it. A full-bleed button that changes colour under your
       eye on every notch is a lot of movement for a control you have not
       reached yet — and the POP already carries the "the words changed" job on
       its own. The colour is the reward for arriving at the button.
     · THE INK IS A LIGHTNESS GATE, NOT A CONTEST. White on all five stops
       except the yellow middle, which is the one light enough that white
       cannot sit on it (see `inkOn`). Scoring by contrast alone would also flip
       the orange and the green to black, and a dark label on a saturated
       mid-tone reads as disabled before it reads as text.
     · PLAIN MODE IS UNCHANGED, with no branch to keep in step: a plain rail
       publishes `var(--primary)`, which is exactly what the button already was.
   ========================================================================== */

export interface ChoiceStep {
  /** what the confirm button says once you land here. In the PERSON'S voice, so
   *  sentence case rather than the house Title Case for buttons: it is their
   *  answer, not our control. */
  answer: string
  /** what the knob carries at this notch (a sentiment emoji). Sentiment rails
   *  only; a plain rail's knob wears the house grab arrows. */
  emoji?: string
}

export interface ChoiceSliderProps {
  steps: ChoiceStep[]
  /** the two extremes, printed under the track. They label the SCALE. */
  ends: [React.ReactNode, React.ReactNode]
  /** the current step INDEX. Uncontrolled from `defaultIndex` when omitted. */
  index?: number
  /** where an unanswered rail parks. The middle by default: a knob has to be
   *  visible to be grabbable, and the button says what it is accepting. */
  defaultIndex?: number
  onIndexChange?: (index: number) => void
  /** accepting the answer. Omit it and the rail is a read-only spectrum. */
  onConfirm?: (index: number) => void
  /** the rail runs worst-to-best, so the fill may say so: red through green
   *  under it. Off by default; see the note at the top of this file. It does NOT
   *  control the knob's mark, which follows the step. */
  sentiment?: boolean
  /** the answer is IN. The button stops being the loud primary and becomes a
   *  spent secondary, because a filled dark button is the most eye-catching
   *  thing on the screen and it has nothing left to offer (Bal, 2026-08-30). */
  answered?: boolean
  disabled?: boolean
  className?: string
}

export function ChoiceSlider({
  steps,
  ends,
  index,
  defaultIndex,
  onIndexChange,
  onConfirm,
  sentiment = false,
  answered = false,
  disabled,
  className,
}: ChoiceSliderProps) {
  const last = Math.max(0, steps.length - 1)
  const [internal, setInternal] = React.useState(defaultIndex ?? Math.round(last / 2))
  const i = Math.max(0, Math.min(last, index !== undefined ? index : internal))
  const set = (next: number) => {
    const v = Math.max(0, Math.min(last, next))
    if (index === undefined) setInternal(v)
    onIndexChange?.(v)
  }
  const step = steps[i]

  /* the rail's own colour at this notch, published for the button below it. A
     plain rail says `var(--primary)`, which is what the button already wore. */
  const pct = last === 0 ? 0 : (i / last) * 100
  const fill = sentiment ? sentimentFill(pct) : "var(--primary)"
  const ink = sentiment ? inkOn(fill).ink : "var(--primary-foreground)"

  /* ★ THE POP IS A RESTARTED ANIMATION, not a mounted one. Re-keying the button
     would remount it and drop focus mid-drag; toggling the class needs the
     reflow between remove and add or the browser coalesces them into no change
     at all. Same restart the launcher's build sequence uses. It does NOT fire on
     mount: a widget that arrives already bouncing is a widget drawing attention
     to a change nobody made. */
  const btnRef = React.useRef<HTMLButtonElement>(null)
  const mounted = React.useRef(false)
  React.useEffect(() => {
    if (!mounted.current) {
      mounted.current = true
      return
    }
    const el = btnRef.current
    if (!el) return
    el.classList.remove("bp-pop")
    void el.offsetWidth
    el.classList.add("bp-pop")
  }, [i])

  return (
    <div
      data-slot="choice-slider"
      style={{ "--slider-fill": fill, "--slider-ink": ink } as React.CSSProperties}
      className={cn(
        "flex w-full flex-col gap-3",
        // A SPENT WIDGET IS NOT A DIMMED ONE. `answered` locks it but keeps it at
        // full contrast, because the rail is now the RECORD of what they said and
        // a 70%-opacity record is a record nobody can read. `disabled` (the host
        // greying a widget it is about to replace) still dims.
        answered && "pointer-events-none",
        disabled && "pointer-events-none opacity-70",
        className
      )}
    >
      <div>
        <Slider
          plain={!sentiment}
          value={last === 0 ? 0 : (i / last) * 100}
          onValueChange={(pct) => set(Math.round((pct / 100) * last))}
          knob={step?.emoji ? () => step.emoji : undefined}
        />
        {/* THE ENDS SIT UNDER THE RAIL, not a paragraph below it: they label the
            two extremes of the thing directly above them, and air between a
            label and what it labels reads as a gap, not as breathing room. */}
        <div className="bp-scale__ends">
          <span>{ends[0]}</span>
          <span>{ends[1]}</span>
        </div>
      </div>
      {onConfirm && (
        <Button
          ref={btnRef}
          variant={answered ? "secondary" : "primary"}
          size="sm"
          /* `bp-choice__cta` is what kit.css paints with `--slider-fill`; it is
             inert once `answered` puts the button in its spent secondary, which
             is right — a spent control should not still be wearing the colour of
             a rail nobody is dragging. */
          className="bp-choice__cta w-full"
          disabled={answered}
          onClick={() => onConfirm(i)}
        >
          {step?.answer}
        </Button>
      )}
    </div>
  )
}

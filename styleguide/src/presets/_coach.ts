import type { LauncherApi } from "@/components/product/launcher-engine"

// ============================================================================
// The walkthrough coach — pointing the launcher's spotlight at one control on
// the page after another, with the page locked behind it.
//
// It was [client]'s, inline in that preset, until 2026-09-07: the [client]
// portal's V3 Store page walks a snippet install exactly this way (that
// version has no agent column at all, so a coach off the launcher is the
// ONLY way the agent can point at anything). Two things had to be shared, and
// they are the two things here:
//
//   revealForCoach   a tooltip opening UNDER a target near the bottom of a
//                    scroller has nowhere to draw itself. This scrolls just
//                    enough to make room and never past the target's own top,
//                    so a step that was just ridden to the top stays there.
//   runCoachTour     N targets in order, page locked, with Previous and a
//                    final "Got it". `runTwoStepCoach` is the two-target case,
//                    kept by name because [client] has four call sites.
//
// EVERY TARGET IS RESOLVED LATE (a thunk, not an element): a later step's
// control usually does not exist yet when the tour starts — the step it lives
// in has not been opened. A thunk that returns null ends the tour cleanly,
// which is also what "the visitor navigated away mid-tour" looks like.
// ============================================================================

export type CoachTarget = {
  el: HTMLElement
  title: string
  desc: string
  /** which side the tooltip hangs off; the engine still overrules it if there
   *  is no room (resolveCoachSide) */
  side?: "left" | "top"
  /** what the forward button says on a step that is NOT the last one. The
   *  engine's own fallback for a plain step is "Skip", which is the escape
   *  hatch a DO-IT step grows — right there, wrong on an informational step
   *  whose button is the only way on. Pass "Next" for those (the portal's
   *  Welcome tour does); left unset, nothing changes for the tours that were
   *  written against the old default. */
  nextLabel?: string
  /** no Previous on this step, whatever its place in the tour. A two-step
   *  welcome ends on one button and one only (Bal, 2026-09-16): a way back to
   *  something already read is a second answer to "what now". */
  noPrev?: boolean
}

/** a step of a tour: resolved when the tour reaches it, null = stop here */
export type CoachStep = () => CoachTarget | null

/** the room a tooltip needs under its target before it is worth opening */
const COACH_ROOM = 190

/* make room for a coach tooltip UNDER a target: if the target's bottom sits too
   close to the bottom of its content scroller, scroll just enough (never past
   the target's own top); a target already clear stays put (the page was just
   scrolled to put its step at the top) */
export function revealForCoach(el: HTMLElement) {
  const scroller = el.closest<HTMLElement>("[data-step-scroller]")
  if (!scroller) {
    el.scrollIntoView({ behavior: "smooth", block: "nearest" })
    return
  }
  const r = el.getBoundingClientRect()
  const s = scroller.getBoundingClientRect()
  let delta = 0
  if (r.top < s.top + 12) delta = r.top - (s.top + 12)
  else {
    const need = r.bottom + COACH_ROOM - (s.bottom - 10)
    if (need > 0) delta = Math.min(need, r.top - (s.top + 12))
  }
  if (Math.abs(delta) > 2) scroller.scrollTo({ top: scroller.scrollTop + delta, behavior: "smooth" })
}

/* an N-step walkthrough (page locked) over N targets, with Previous and a
   final "Got it". The dots say how far in you are, so the total is the number
   of steps HANDED IN, not how many turn out to resolve — a tour that ends early
   because a control has gone is a tour that was interrupted, not a shorter one. */
export function runCoachTour(L: LauncherApi | null | undefined, steps: CoachStep[]) {
  if (!L || steps.length === 0) return
  const total = steps.length
  const go = (i: number) => {
    const t = steps[i]?.()
    if (!t) {
      L.dismissCoach()
      return
    }
    revealForCoach(t.el)
    const last = i === total - 1
    window.setTimeout(
      () =>
        L.showCoach({
          el: t.el,
          side: t.side ?? "top",
          title: t.title,
          desc: t.desc,
          step: {
            index: i,
            total,
            nextLabel: last ? "Got it" : t.nextLabel,
            onNext: last ? () => L.dismissCoach() : () => go(i + 1),
            onPrev: i > 0 && !t.noPrev ? () => go(i - 1) : undefined,
          },
        }),
      // a coach already up has to slide to the new target; one opening from the
      // resting pill has a morph to finish first
      L.state === "coach" ? 350 : 500
    )
  }
  go(0)
}

/** the two-target case, by its old name ([client]'s four walkthroughs) */
export function runTwoStepCoach(
  L: LauncherApi | null | undefined,
  first: CoachTarget,
  second: CoachStep
) {
  runCoachTour(L, [() => first, second])
}

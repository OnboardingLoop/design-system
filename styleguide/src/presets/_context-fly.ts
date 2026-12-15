// ============================================================================
// The Context Engine fly-over kit — how a scripted demo SHOWS the agent's work
// landing in its Context Engine. Three moves, shared by every preset:
//
//   flyToContext      a task's RESULT LINE (check + text at reading size) lifts
//                     off the chat and lands on its engine row; `land` fires on
//                     arrival (bump the store there), then the row pulses.
//   flyCheckToContext a LITTLE round check for every finished sub-step (a
//                     ticked checklist row, a bar milestone) — the ambient
//                     traffic BETWEEN results; `land` typically bumps the row
//                     count by one.
//   (both)            the destination wears a light brand-tint ring for the
//                     whole flight (ringCtxTarget), and every landing pulses
//                     the receiver (pulseCtxTarget).
//
// Flight grammar (WAAPI, no CSS transitions): lift-off pop (scale 1.12 at
// 12%), FULLY OPAQUE travel — never fade mid-air — growing slightly toward
// arrival (checks end 1.3, results 0.8), then a fast absorb (shrink+fade
// 170ms) only ON the row. Chip visuals live in _context-fly.css (.pv-fly,
// --check), loaded here, so every app that flies gets them.
//
// Targets resolve by DOM contract with the demo renderer: the row is
// [data-ctx-label="<label>"], the group fallback is the first
// [data-slot='section'] inside [data-slot='agent-home-header'].
// Reduced motion skips every flight and just fires `land`.
// ============================================================================

import "./_context-fly.css"

import type { IconName } from "@/components/base/icon"

export type CtxRef = { icon: IconName; label: string; count: number }

const CHECK_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2a10 10 0 1 0 0 20a10 10 0 0 0 0 -20"/><path d="M9 12l2 2l4 -4"/></svg>`

const FLY_EASE = "cubic-bezier(0.22, 1, 0.36, 1)" // --ease-emphasized

const reduceMotion = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches

/* where a fly-over lands: the label's Context Engine row once it exists, else
   the Context Engine group itself (still filling up), else the agent header */
export function ctxTarget(label: string) {
  return (
    document.querySelector(`[data-ctx-label="${CSS.escape(label)}"]`) ??
    document.querySelector("[data-slot='agent-home-header'] [data-slot='section']") ??
    document.querySelector("[data-slot='agent-home-header']")
  )
}

/* the arrival beat: whatever just received a delivery scales up quickly and
   settles, so the Context Engine visibly TAKES the work in (strong for a task's
   final result, soft for the little in-between checks) */
export function pulseCtxTarget(label: string, strong = false) {
  ;(ctxTarget(label) as HTMLElement | null)?.animate?.(
    [{ transform: "scale(1)" }, { transform: `scale(${strong ? 1.07 : 1.04})` }, { transform: "scale(1)" }],
    { duration: strong ? 460 : 340, easing: "cubic-bezier(0.34, 1.56, 0.64, 1)" }
  )
}

/* the destination shows WHERE the delivery is heading: a light brand-tinted
   ring on the receiving row (or the group, before the row exists) that holds
   for the flight and releases after the landing pulse */
export function ringCtxTarget(label: string, ms: number) {
  const ring = "0 0 0 2px color-mix(in oklab, var(--primary) 35%, transparent)"
  ;(ctxTarget(label) as HTMLElement | null)?.animate?.(
    [
      { boxShadow: "0 0 0 0 transparent", offset: 0 },
      { boxShadow: ring, offset: 0.18 },
      { boxShadow: ring, offset: 0.82 },
      { boxShadow: "0 0 0 0 transparent" },
    ],
    { duration: ms + 420, easing: "linear" }
  )
}

/* ONE flight, shared by the little checks and the big result lines */
function flyChip(
  chip: HTMLDivElement,
  from: DOMRect,
  label: string,
  opts: { ms: number; end: number },
  land?: () => void
) {
  const target = ctxTarget(label)
  if (!target) {
    land?.()
    return
  }
  chip.style.left = `${Math.round(from.left)}px`
  chip.style.top = `${Math.round(from.top)}px`
  document.body.appendChild(chip)
  const b = target.getBoundingClientRect()
  const dx = Math.round(b.left + 14 - from.left)
  const dy = Math.round(b.top + b.height / 2 - chip.offsetHeight / 2 - from.top)
  ringCtxTarget(label, opts.ms)
  const flight = chip.animate(
    [
      { transform: "translate(0, 0) scale(1)", offset: 0 },
      { transform: "translate(0, 0) scale(1.12)", offset: 0.12 },
      { transform: `translate(${dx}px, ${dy}px) scale(${opts.end})` },
    ],
    { duration: opts.ms, easing: FLY_EASE, fill: "forwards" }
  )
  flight.onfinish = () => {
    land?.()
    // absorbed INTO the row: a fast shrink+fade only now, at the destination
    const absorb = chip.animate(
      [
        { transform: `translate(${dx}px, ${dy}px) scale(${opts.end})`, opacity: 1 },
        { transform: `translate(${dx}px, ${dy}px) scale(${opts.end * 0.5})`, opacity: 0 },
      ],
      { duration: 170, easing: "ease-in", fill: "forwards" }
    )
    absorb.onfinish = () => chip.remove()
  }
}

/* a completed task's result lifts off the chat and lands on its Context Engine
   row — THE tie between what the agent says and what it saves. The landing
   fires `land` (set the row's true count there), then the row pulses. */
export function flyToContext(fromEl: HTMLElement, label: string, text: string, land: () => void) {
  if (reduceMotion() || !ctxTarget(label)) {
    land()
    return
  }
  const chip = document.createElement("div")
  chip.className = "pv-fly"
  chip.innerHTML = CHECK_SVG
  chip.appendChild(document.createTextNode(text))
  flyChip(chip, fromEl.getBoundingClientRect(), label, { ms: 720, end: 0.8 }, () => {
    land()
    // the row may only exist AFTER land() creates it — pulse on the next frame
    requestAnimationFrame(() => pulseCtxTarget(label, true))
  })
}

/* a LITTLE check that lifts off a just-finished sub-step and glides into the
   Context Engine; `land` typically bumps the row's count by one (creating the
   row on the first delivery) */
export function flyCheckToContext(fromEl: HTMLElement, label: string, land: () => void) {
  if (reduceMotion() || !ctxTarget(label)) {
    land()
    return
  }
  const chip = document.createElement("div")
  chip.className = "pv-fly pv-fly--check"
  chip.innerHTML = CHECK_SVG
  flyChip(chip, fromEl.getBoundingClientRect(), label, { ms: 680, end: 1.3 }, () => {
    land()
    requestAnimationFrame(() => pulseCtxTarget(label))
  })
}

/* Which element should wear the landing ring: the target itself when it has a
   radius of its own, otherwise the Card inside it (a content card is usually
   wrapped in a bare grid-cell div that carries the id). */
function ringTarget(el: HTMLElement): HTMLElement {
  const r = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0
  if (r > 0) return el
  return el.querySelector<HTMLElement>('[data-slot="card"]') ?? el
}

/* a delivery to an ARBITRARY element (not a Context Engine row): the same
   result-line flight, aimed at e.g. a content card the agent just updated. The
   target rings for the flight and pulses on landing; `land` fires on arrival. */
export function flyToElement(fromEl: HTMLElement, target: HTMLElement, text: string, land: () => void) {
  if (reduceMotion()) {
    land()
    return
  }
  const chip = document.createElement("div")
  chip.className = "pv-fly"
  chip.innerHTML = CHECK_SVG
  chip.appendChild(document.createTextNode(text))
  const from = fromEl.getBoundingClientRect()
  chip.style.left = `${Math.round(from.left)}px`
  chip.style.top = `${Math.round(from.top)}px`
  document.body.appendChild(chip)
  const b = target.getBoundingClientRect()
  // land on the card's top-left corner region (where its header reads)
  const dx = Math.round(b.left + Math.min(40, b.width * 0.1) - from.left)
  const dy = Math.round(b.top + 22 - from.top)
  const ms = 760
  const ring = "0 0 0 3px color-mix(in oklab, var(--primary) 40%, transparent)"
  // a box-shadow traces the element's OWN radius, so the ring has to go on the
  // radiused card, not on a bare positioning wrapper — otherwise a squircled
  // card gets a square halo (Bal, 2026-08-27)
  const ringHost = ringTarget(target)
  ringHost.animate?.(
    [
      { boxShadow: "0 0 0 0 transparent", offset: 0 },
      { boxShadow: ring, offset: 0.18 },
      { boxShadow: ring, offset: 0.85 },
      { boxShadow: "0 0 0 0 transparent" },
    ],
    { duration: ms + 520, easing: "linear" }
  )
  const flight = chip.animate(
    [
      { transform: "translate(0, 0) scale(1)", offset: 0 },
      { transform: "translate(0, 0) scale(1.12)", offset: 0.12 },
      { transform: `translate(${dx}px, ${dy}px) scale(0.8)` },
    ],
    { duration: ms, easing: FLY_EASE, fill: "forwards" }
  )
  flight.onfinish = () => {
    land()
    const absorb = chip.animate(
      [
        { transform: `translate(${dx}px, ${dy}px) scale(0.8)`, opacity: 1 },
        { transform: `translate(${dx}px, ${dy}px) scale(0.4)`, opacity: 0 },
      ],
      { duration: 170, easing: "ease-in", fill: "forwards" }
    )
    absorb.onfinish = () => chip.remove()
  }
}

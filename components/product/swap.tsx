"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

// ============================================================================
// Swap — one element whose CONTENT changes, obeying the build-out / build-in
// law: the outgoing content reverse-builds out (quick), the incoming content
// builds in (slower, with the eased overshoot). It is the same pair of kit
// animations the launcher's own modal swap uses (bp-anim-out -> bp-anim-rise),
// applied to a single node instead of a whole block.
//
// Use it when a surface stays PUT and only some of its values change: a product
// switch that moves the headline, the copy and the price but keeps the card, the
// tabs and the buttons exactly where they are. Animating the whole surface there
// reads as a flicker, because almost everything is identical either side of the
// change; animating only what moved is what draws the eye to what moved.
//
// `seq` places this Swap in a SEQUENCE with its siblings. Several values changing
// at once (a product switch moving the art, the heading, the copy and the price)
// read as one flat blink if they all animate together; staggered, the eye is
// walked through what changed. It follows the kit's law — reverse-build out
// QUICKER and tighter (18ms apart), build back in SLOWER and wider (60ms apart) —
// and each element waits out its own delay before swapping its content, so the
// out and in stay paired per element.
//
// `token` is the identity of the current content: when it changes, Swap plays.
// Passing children alone is not enough, because elements are new objects on
// every render and would animate constantly. That makes `token` a CONTRACT: it
// must change whenever the content does, because content that changes under a
// token that did not is never picked up.
// ============================================================================
/** bp-anim-out's own duration, and the two stagger steps (the launcher's block
 *  swap uses the same 18 / 60 pairing). */
const OUT_MS = 160
const OUT_STEP = 18
const IN_STEP = 60

export function Swap({
  token,
  children,
  className,
  as: Tag = "span",
  seq = 0,
  ...props
}: React.HTMLAttributes<HTMLElement> & {
  /** identity of the content; a change to it plays the swap */
  token: string | number
  /** the element to render (defaults to a span) */
  as?: React.ElementType
  /** position in the sibling sequence; 0 leads, each step delays the pair */
  seq?: number
}) {
  const [shown, setShown] = React.useState(children)
  const ref = React.useRef<HTMLElement>(null)
  const seen = React.useRef(token)
  const latest = React.useRef(children)
  const buildIn = React.useRef(false)

  // keep the newest children reachable from the timer below WITHOUT putting them
  // in a dependency array: they are a fresh object on every render, so a `children`
  // dep would re-run the swap effect on unrelated re-renders and its cleanup would
  // cancel the pending build-in, leaving the element stuck mid-build-out.
  React.useLayoutEffect(() => {
    latest.current = children
  })

  // token changed: build the current content OUT, then mount the new one
  React.useLayoutEffect(() => {
    if (seen.current === token) return
    seen.current = token
    const el = ref.current
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
    if (!el || reduce) {
      setShown(latest.current)
      return
    }
    const outDelay = seq * OUT_STEP
    el.classList.remove("bp-anim-rise", "bp-anim-out")
    el.style.animationDelay = `${outDelay}ms`
    void el.offsetWidth // restart the animation
    el.classList.add("bp-anim-out")
    const t = window.setTimeout(() => {
      buildIn.current = true
      setShown(latest.current)
    }, OUT_MS + outDelay) // its own build-out, delay included
    return () => window.clearTimeout(t)
  }, [token, seq])

  // the new content is mounted: build it in
  React.useLayoutEffect(() => {
    if (!buildIn.current) return
    buildIn.current = false
    const el = ref.current
    if (!el) return
    el.classList.remove("bp-anim-out", "bp-anim-rise")
    el.style.animationDelay = `${seq * IN_STEP}ms`
    void el.offsetWidth
    el.classList.add("bp-anim-rise")
  }, [shown, seq])

  return (
    <Tag ref={ref} className={cn(className)} {...props}>
      {shown}
    </Tag>
  )
}

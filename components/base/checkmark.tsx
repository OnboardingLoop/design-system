import * as React from "react"

import { cn } from "@/lib/utils"

// The kit's shared checkmark glyph (kit/widgets.css .bp-checkmark). One data-URI
// tick, masked so it inherits whatever colour the element paints.
//
// THE TICK IS TABLER'S `circle-check-filled` TICK, so this control and the
// marketing sites' <CheckCircle> draw the SAME mark (Bal, 2026-08-26: three
// different circle-checks had drifted across two sites and the product). It
// used to be a heavier, larger tick of its own — `M5 13l4 4L19 7` at width 3,
// which filled far more of the disc.
//
// The geometry is Tabler's, in Tabler's 24-unit box: its disc is r=10 centred at
// (12,12), i.e. 20 of the 24 units. This control's disc is the WHOLE element, so
// the mask is scaled by 24/20 (see GLYPH_RATIO) to land the tick at the same
// proportion of the disc it has in the icon.
//
// THE PATH IS TABLER'S VERBATIM — `M9 12l2 2l4 -4`. It had been re-typed as
// `M9.5 11.5l2 2l4 -4`, which is the same tick moved half a unit right and half
// a unit UP: its bounding box centres on (12.5, 10.5) instead of the box's own
// (12, 12), and centring the MASK then centres the box, not the mark. That is
// why the demo's tick sat high and to the right of the website's, which draws
// the disc and the tick in one path and so cannot drift (Bal, 2026-08-27).
// Tabler's own vertices are (9,12) → (11,14) → (15,10): x spans 9–15 and y
// spans 10–14, both centred on 12. Do not "adjust" them.
export const TICK_MASK =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M9 12l2 2l4 -4' fill='none' stroke='black' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E\")"

/** the mask box as a multiple of the disc — see TICK_MASK. */
export const GLYPH_RATIO = 24 / 20

/* THE ONE PLACE a disc-hosted tick is sized. Pass the DISC's diameter and get
 * the mask style back at the house proportion. Callers that draw their own disc
 * (the checklist step, a reveal ring) must use this rather than picking a glyph
 * px by eye — that drift is exactly how three different circle-checks ended up
 * on screen at once (Bal, 2026-08-27: the onboarding step's tick read at half
 * the size of the conversation's). */
export function tickStyle(discPx: number): React.CSSProperties {
  return maskStyle(Math.round(discPx * GLYPH_RATIO))
}

/* The same thing for a disc whose size is set in CSS (a seat that shrinks the
 * ring — the demo's onboarding checklist runs it at the nav's 18px). Pass the
 * custom property that holds the diameter and the tick scales with it, so
 * resizing the disc can never leave a mis-proportioned mark behind. */
export function tickVarStyle(discVar: string): React.CSSProperties {
  const g = `calc(${discVar} * ${GLYPH_RATIO})`
  return { ...maskStyle(0), WebkitMaskSize: `${g} ${g}`, maskSize: `${g} ${g}` }
}

function maskStyle(glyphPx: number): React.CSSProperties {
  return {
    WebkitMaskImage: TICK_MASK,
    maskImage: TICK_MASK,
    WebkitMaskRepeat: "no-repeat",
    maskRepeat: "no-repeat",
    WebkitMaskPosition: "center",
    maskPosition: "center",
    WebkitMaskSize: `${glyphPx}px ${glyphPx}px`,
    maskSize: `${glyphPx}px ${glyphPx}px`,
  }
}

// The "approve" mark: a real 50% circle (never squircled). Rests either as a
// filled disc with a knocked-out white tick, or — for the choice / menu
// reveal — as a hollow outline ring with a muted line tick that fills to the
// disc on select. Colour transitions are smooth so the outline -> filled swap
// doesn't flash.
//
// TWO TONES. `primary` (the default) fills with the brand ink, the mark of a
// thing that is on. `success` fills with the semantic green: a CONFIRMATION,
// the tone a chosen answer wears (Bal, 2026-10-08), green on every brand, the
// neutral included, because confirming is a state and not a brand.
function Checkmark({
  filled = true,
  size = 20,
  tone = "primary",
  className,
  ...props
}: React.ComponentProps<"span"> & { filled?: boolean; size?: number; tone?: "primary" | "success" }) {
  const tick = tickStyle(size)
  const success = tone === "success"
  return (
    <span
      data-slot="checkmark"
      data-tone={success ? "success" : undefined}
      aria-hidden="true"
      className={cn(
        "relative block shrink-0 rounded-full [corner-shape:round] transition-[background,box-shadow] duration-150",
        filled ? (success ? "bg-success" : "bg-primary") : "bg-transparent shadow-[inset_0_0_0_1.5px_var(--border-strong)]",
        className
      )}
      style={{ width: size, height: size }}
      {...props}
    >
      <span
        className="absolute inset-0 transition-colors duration-150"
        style={{
          /* the green is the same in both schemes, so its tick is always white */
          background: filled ? (success ? "var(--neutral-0)" : "var(--primary-foreground)") : "var(--muted-foreground)",
          ...tick,
        }}
      />
    </span>
  )
}

export { Checkmark, maskStyle }

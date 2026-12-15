import * as React from "react"

import { cn } from "@/lib/utils"
import { BP_ICONS, iconMarkup, registerIconSet, viewBoxUnits, type IconName, type IconGlyph } from "./icons"

export { BP_ICONS, iconMarkup, registerIconSet }
export type { IconName, IconGlyph }

// The house icon set is DATA and lives next door in icons.ts, so the imperative
// surfaces that write their own markup can reach it without importing React
// (see the note there). Both names are re-exported here, so `from "./icon"`
// keeps working everywhere it already did.


// Icon-loop preset -> the kit hover class (needs a .bp-ico-host ancestor, or force with `anim`).
const LOOPS = {
  nudge: "bp-ico-nudge",
  pulse: "bp-ico-pulse",
  bob: "bp-ico-bob",
  spin: "bp-ico-spin",
  fly: "bp-ico-fly",
  pop: "bp-ico-pop",
} as const

function paths(html: string) {
  // add pathLength="1" to every <path> so draw-in reveals work (kit parity)
  return html.replace(/<path /g, '<path pathLength="1" ')
}

/* ONE MARKUP OBJECT PER DRAWING (2026-10-11). React 19 compares the
   dangerouslySetInnerHTML object by identity, not its string, so a fresh
   { __html } on every render re-wrote the icon's paths every time its parent
   rendered: every icon in view blinked whenever anything above it re-rendered
   (the map's canvas, re-rendering as it panned, made the whole map and the
   sidebar flash). The same string now always hands React the same object. */
const markup = new Map<string, { __html: string }>()
function markupOf(html: string) {
  let m = markup.get(html)
  if (!m) markup.set(html, (m = { __html: paths(html) }))
  return m
}

/* ============================================================================
   ★★ THE ICON SCALE, AND THE ONE RULE ABOUT STROKE (Bal, 2026-09-09).

   The audit that produced this: 228 <Icon> call sites carrying SIXTEEN
   different sizes and TEN different stroke widths in fifty-three combinations,
   and six of those sizes on one screen. Bal caught it by eye — "the filters
   icon looks larger and thicker than the 30-day icon" — and he was right: a
   Button's reveal icon drew at 20/2, a segment's at 16/1.75, a date picker's at
   18/2 and a nav row's at 17/1.75, all inside 34px-tall controls sitting in a
   row.

   TWO THINGS FIX IT, AND BOTH LIVE HERE so everything downstream inherits them.

   1 · ONE SCALE. Five steps, named. A caller picks the step for the SLOT — a
       control, a header, a chip — and never invents a number in between.

   2 · STROKE IS DERIVED, NOT CHOSEN. This is the part that is easy to get wrong
       and the reason "different thicknesses" survived so long: a single nominal
       stroke does NOT look the same at two sizes. The paths live in a 24-unit
       viewBox, so a stroke of 1.75 draws 1.24px at a 17px box and 1.46px at a
       20px one — the same number, visibly heavier. What has to stay constant is
       the RENDERED weight, so the nominal stroke has to move inversely with the
       box: stroke = WEIGHT · 24 / size.

       WEIGHT is 1.25px, which is what the primary nav was already drawing
       (17px at 1.75) — the one surface Bal said looked right. The clamp keeps
       tiny glyphs from turning to wire and big ones from turning to rope.

   Passing `stroke` by hand is therefore almost always a mistake; it is kept for
   the rare glyph that has to hold its own weight against something else, and a
   call site that passes it should say why.
   ========================================================================== */

/** the five steps, by the SLOT each one belongs to */
export const ICON = {
  /** 12 — inside a chip, a badge, a meta row */
  xs: 12,
  /** 14 — dense rows, table cells, a checklist tick */
  sm: 14,
  /** 16 — small controls (a 32px button, an icon button) */
  base: 16,
  /** 18 — THE CONTROL SIZE: every 34px control. Buttons, segmented tabs, nav
   *  rows, dropdown rows, select and date triggers. If a control is 34px tall
   *  its glyph is this. */
  md: 18,
  /** 20 — section and card headers, the content header's own title glyph */
  lg: 20,
  /** 24 — empty states, hero glyphs, a 48px button */
  xl: 24,
} as const

/** the rendered stroke weight every icon holds, in CSS px */
const WEIGHT = 1.25

/** the nominal stroke that draws WEIGHT px at this box size, on a grid of
 *  `units` (24 for the house set; a client glyph may bring its own) */
export function iconStroke(size: number, units = 24): number {
  const raw = (WEIGHT * units) / size
  return Math.round(Math.min(2, Math.max(1.3, raw)) * 100) / 100
}

/* "stroke" is omitted from the svg props too: the native attribute types it
   as string, and the intersection with our numeric prop collapsed to
   `undefined` — every `stroke={1.5}` call site was a type error */
export type IconProps = Omit<React.ComponentProps<"svg">, "name" | "stroke"> & {
  name: IconName
  /** px size for width + height. Use a step off `ICON` — a number in between is
   *  how the scale drifted in the first place. */
  size?: number
  /** ESCAPE HATCH ONLY. Leave it unset: the stroke is derived from `size` so the
   *  rendered weight matches every other icon on the screen. */
  stroke?: number
  /** draw the strokes in on a .bp-ico-host hover (or force with `drawn`) */
  draw?: boolean
  drawn?: boolean
  /** hover-loop preset, matched to the icon's meaning */
  loop?: keyof typeof LOOPS
  /** run the loop at rest (no hover needed) */
  anim?: boolean
}

function Icon({
  name,
  size = ICON.md,
  stroke,
  draw,
  drawn,
  loop,
  anim,
  className,
  ...props
}: IconProps) {
  const glyph = iconMarkup(name)
  return (
    <svg
      viewBox={glyph.viewBox}
      fill="none"
      stroke="currentColor"
      strokeWidth={stroke ?? iconStroke(size, viewBoxUnits(glyph.viewBox))}
      strokeLinecap="round"
      strokeLinejoin="round"
      width={size}
      height={size}
      aria-hidden="true"
      data-slot="icon"
      data-icon={name}
      className={cn(
        "block shrink-0",
        draw && "bp-ico-draw",
        drawn && "is-drawn",
        loop && LOOPS[loop],
        anim && "is-anim",
        className
      )}
      dangerouslySetInnerHTML={markupOf(glyph.html)}
      {...props}
    />
  )
}

export { Icon }

"use client"

import * as React from "react"
import { Checkbox as CheckboxPrimitive } from "@base-ui/react/checkbox"

import { cn } from "@/lib/utils"

// Ported to the kit (kit/checkbox.css .bp-checkbox): a 14px squircle box with a
// crisp outline that fills to the accent with a knocked-out tick when checked.
// The tick scales in on an ease-back curve. Base UI keeps ARIA + keyboard.
//
// A CHECKBOX IS NOT A CIRCLE-CHECK. It is a control the visitor ticks; the
// circle-check is a mark that says something IS done or selected. They are
// different components and they draw different ticks, so this file owns its own
// glyph and does NOT import the circle-check's (checkmark.tsx TICK_MASK).
//
// That import is exactly what went wrong: this box borrowed the circle-check's
// tick, which is drawn small on purpose because it sits inside a disc that is
// only 20 of its 24 units wide. Dropped into a 14px square it came out about
// 2.5px across and was, in Bal's words, "almost illegible" (2026-08-27). A
// checkbox tick fills its box, corner to corner.
const BOX_TICK =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M5 13l4 4L19 7' fill='none' stroke='black' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E\")"

/* ★ THE BOX AND THE TICK ARE EXPORTED (2026-08-30), because a checkbox is not
   always allowed to be a checkbox. `<Choices multiple>` draws one at the head of
   a row that is ITSELF a <button>, and a Base UI Checkbox.Root inside a button
   is invalid markup that browsers unnest. The alternative was a hand-drawn
   lookalike in the choices file, which is how one control becomes two controls
   that drift. So the LOOK lives here as two exports and the interactive control
   below is simply the first host of them.

   The tick's mask is 10px in the 14px default box. It scales with the box so a
   larger seat (the 22px choice badge) keeps the same proportion rather than
   holding a mark that shrinks inside it. */
const TICK_RATIO = 10 / 14

/** the box's own classes, minus size — a host that needs a bigger seat passes
 *  its own `size-*`, and everything about the fill / border / tick stays shared */
export const CHECKBOX_BOX_CLASS =
  "relative flex shrink-0 items-center justify-center rounded-[10px] border-[1.5px] border-border-strong bg-card outline-none transition-[background,border-color,box-shadow] duration-150 data-[checked]:border-primary data-[checked]:bg-primary"

function tickStyle(boxPx: number, tone: "primary" | "success" = "primary"): React.CSSProperties {
  const g = Math.round(boxPx * TICK_RATIO)
  return {
    /* on the brand ink, the ink's own foreground; on the confirmation green
       (a host that paints the box `bg-success`), white in both schemes */
    background: tone === "success" ? "var(--neutral-0)" : "var(--primary-foreground)",
    WebkitMaskImage: BOX_TICK,
    maskImage: BOX_TICK,
    WebkitMaskRepeat: "no-repeat",
    maskRepeat: "no-repeat",
    WebkitMaskPosition: "center",
    maskPosition: "center",
    WebkitMaskSize: `${g}px ${g}px`,
    maskSize: `${g}px ${g}px`,
  }
}

const TICK_CLASS =
  "block size-full origin-center transition-[opacity,transform] duration-150 [transition-timing-function:var(--ease-back)]"

/** The knocked-out tick, for a host drawing its own box. `box` is the BOX's
 *  size in px, not the tick's — the mark is derived from it. */
export function CheckboxTick({ checked, box = 14, tone, className }: { checked?: boolean; box?: number; tone?: "primary" | "success"; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(TICK_CLASS, !checked && "scale-[0.6] opacity-0", className)}
      style={tickStyle(box, tone)}
    />
  )
}

function Checkbox({ className, ...props }: CheckboxPrimitive.Root.Props) {
  return (
    <CheckboxPrimitive.Root
      data-slot="checkbox"
      className={cn(
        CHECKBOX_BOX_CLASS,
        "size-3.5",
        "focus-visible:shadow-[0_0_0_3px_var(--accent-tint)]",
        "disabled:pointer-events-none disabled:opacity-45",
        className
      )}
      {...props}
    >
      <CheckboxPrimitive.Indicator
        keepMounted
        aria-hidden="true"
        className={cn(TICK_CLASS, "data-[unchecked]:scale-[0.6] data-[unchecked]:opacity-0")}
        style={tickStyle(14)}
      />
    </CheckboxPrimitive.Root>
  )
}

export { Checkbox }

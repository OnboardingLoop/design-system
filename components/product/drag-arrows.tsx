import * as React from "react"

/* The two chevrons inside the house drag knob (`.ol-drag`, components/kit.css):
   the mark that says "grab this and scrub". They are their own file because
   TWO knobs draw them and neither owns the other —
     <DragHandle> (components/web/DragHandle.tsx)  the before/after and pricing
                  sliders' knob, which is a button
     <Slider>     (components/product/slider.tsx)  the design system's own rail,
                  whose knob is a div and carries an emoji instead in sentiment
                  mode
   Sizing and colour are `.ol-drag svg` in kit.css, so a caller only places
   them. Do not retype these paths anywhere; they are the arrows. */
export function DragArrows() {
  return (
    <>
      <svg viewBox="0 0 11 15" aria-hidden="true">
        <path d="M9.5 2 2 7.5 9.5 13Z" />
      </svg>
      <svg viewBox="0 0 11 15" aria-hidden="true">
        <path d="M1.5 2 9 7.5 1.5 13Z" />
      </svg>
    </>
  )
}

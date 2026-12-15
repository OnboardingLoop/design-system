import * as React from "react"

import { cn } from "@/lib/utils"
import { useMagnet } from "@/lib/magnet"
import { DragArrows } from "./drag-arrows"

// Ported from the kit (kit/widgets.css .bp-slider + widgets.js): a draggable
// rail. Sentiment mode colours red -> green; plain mode uses the brand accent
// and shows an optional reading line for the current value. Emits 0-100.
//
// ★ THE RAIL IS THE PROGRESS BAR (Bal, 2026-08-29). Not a slider-shaped copy of
// it: literally `.bp-bar` / `.bp-bar__fill`, the same two classes <Progress>
// renders, so the track behind the knob is the house pill — a true round cap,
// the content-area fill inside a hairline stroke, and a fill standing 1px proud
// top and bottom. It used to draw its own 8px `rounded-full` track, which is
// how the same bar ends up two different objects on one screen. Change the
// treatment in kit.css and this moves with every other bar in the system.
//
// ============================ THE KNOB (Bal, 2026-08-29) ====================
// IT IS THE HOUSE DRAG KNOB, not a knob of its own. It used to be a 34px white
// circle — small, and in sentiment mode with a bare emoji floating in it. It is
// `.ol-drag` now (components/kit.css): the same squircle the case-study
// before/after slider and the [client] pricing slider are grabbed by, at the
// same size, with the sentiment emoji where the arrows go. Three sliders, one
// knob. That rule moved OUT of web.css to make this possible, because the
// product demos are not inside `.ol-web` and a scoped rule could never reach
// them.
//
// AND IT IS MAGNETIC. The same lean the pricing slider has (lib/magnet.ts): the
// knob tips toward your cursor as it comes near the rail and stands down while
// you are actually dragging, on touch, and under reduced motion. Y is capped
// low because this knob only travels horizontally, so a vertical lean would
// just read as loose.
//
// IT STARTS IN THE MIDDLE. `defaultValue` is 50 and a host that wants it
// elsewhere passes its own. A slider parked at an end reads as a slider nobody
// has answered yet, which is exactly what the handle is for.
// ===========================================================================
const STOPS: [number, string, string][] = [
  [0.2, "#d92d20", "☹️"],
  [0.4, "#dc6803", "😕"],
  [0.6, "#eab308", "😐"],
  [0.8, "#17b26a", "🙂"],
  [1.01, "#067647", "🤗"],
]
const stopFor = (v: number) => STOPS.find((s) => v <= s[0]) ?? STOPS[STOPS.length - 1]

/** ★ THE RAMP'S COLOUR AT A GIVEN VALUE (0-100), exported so a WRAPPER can
 *  agree with the rail it contains. <ChoiceSlider> paints its confirm button
 *  this colour, and the button is a SIBLING of the rail rather than a child, so
 *  it cannot simply inherit the `--slider-fill` this component publishes on
 *  itself. One lookup, two callers, no second copy of the five stops. */
export const sentimentFill = (pct: number) => stopFor(Math.max(0, Math.min(100, pct)) / 100)[1]
const clamp = (v: number) => Math.max(0, Math.min(100, v))

type SliderProps = Omit<React.ComponentProps<"div">, "onChange" | "defaultValue"> & {
  plain?: boolean
  value?: number
  defaultValue?: number
  onValueChange?: (value: number) => void
  /** plain mode only: the reading label under the rail for the current value */
  readFor?: (value: number) => React.ReactNode
  /** what the knob carries. Sentiment mode puts the emoji for the current value
   *  in it; plain mode gets the house grab arrows. */
  knob?: (value: number) => React.ReactNode
}

function Slider({ plain = false, value, defaultValue = 50, onValueChange, readFor, knob, className, style, ...props }: SliderProps) {
  const [internal, setInternal] = React.useState(defaultValue)
  const current = value !== undefined ? value : internal
  const railRef = React.useRef<HTMLDivElement>(null)
  const knobRef = React.useRef<HTMLDivElement>(null)
  const dragging = React.useRef(false)
  /* the PRESS is a rendered state, not just a ref: the knob goes dark while the
     rail is being held, and only React can put that on the DOM. The ref stays
     because the magnet and the pointer handlers read it synchronously, mid-event,
     where a state value would be one render stale. */
  const [held, setHeld] = React.useState(false)
  // read by the magnet's `rest`, which must not re-bind on every value change
  const posRef = React.useRef(current)
  posRef.current = current

  /* THE MAGNET LEANS THE KNOB, it does not move it: `--mx` / `--my` are an
     offset from wherever `left: %` parked it, which is why the knob's transform
     below consumes them. `rest` reports that parked centre in viewport
     coordinates, measured rather than derived, so a rail that is scrolled,
     scaled or inside a modal still leans the right way. */
  useMagnet(knobRef, {
    boundsRef: railRef,
    enabled: () => !dragging.current,
    maxX: 14,
    maxY: 4,
    margin: 80,
    rest: () => {
      const r = railRef.current!.getBoundingClientRect()
      return { x: r.left + (r.width * posRef.current) / 100, y: r.top + r.height / 2 }
    },
  })

  const set = (v: number) => {
    const next = clamp(Math.round(v))
    if (value === undefined) setInternal(next)
    onValueChange?.(next)
  }
  const fromClientX = (clientX: number) => {
    const rail = railRef.current
    if (!rail) return
    const r = rail.getBoundingClientRect()
    set(((clientX - r.left) / r.width) * 100)
  }
  const onPointerDown = (e: React.PointerEvent) => {
    dragging.current = true
    setHeld(true)
    e.currentTarget.setPointerCapture(e.pointerId)
    fromClientX(e.clientX)
  }
  const onPointerMove = (e: React.PointerEvent) => {
    if (dragging.current) fromClientX(e.clientX)
  }
  const onPointerUp = (e: React.PointerEvent) => {
    dragging.current = false
    setHeld(false)
    e.currentTarget.releasePointerCapture(e.pointerId)
  }

  const stop = stopFor(current / 100)
  /* ★ THE FILL COLOUR IS PUBLISHED AS `--slider-fill` (Bal, 2026-08-30), not just
     painted. The knob's hover/press state used to be the primary ink no matter
     what the rail said, so on a sentiment rail you dragged a red fill and the
     handle went black: the one element you are holding was the one element that
     did not agree with the value. kit.css reads this property for that state, so
     the handle now takes the colour of the strip behind it. Plain mode publishes
     `var(--primary)`, which is exactly what the handle already did, so nothing
     about a plain rail changes. */
  const color = plain ? "var(--primary)" : stop[1]
  /* WHAT THE KNOB CARRIES. Sentiment mode puts the emoji for the current value
     in it. Plain mode gets the house grab ARROWS rather than nothing: at the
     old 34px circle an empty knob still read as a knob, but the same emptiness
     in a 46px rounded rectangle reads as a blank pill. The arrows are the mark
     the before/after and pricing knobs already use, from the one file that
     draws them. */
  const face = knob ? knob(current) : plain ? <DragArrows /> : stop[2]

  return (
    <div
      data-slot="slider"
      className={cn("flex w-full flex-col gap-1", className)}
      style={{ "--slider-fill": color, ...style } as React.CSSProperties}
      {...props}
    >
      <div
        ref={railRef}
        data-dragging={held || undefined}
        className="relative h-[34px] cursor-pointer touch-none"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
      >
        {/* the house bar, centred in the rail's hit area. The data-slots stay on
            it so a HOST can still style a state the control has no concept of. */}
        <div
          data-slot="slider-track"
          className="bp-bar absolute inset-x-0 top-1/2 -translate-y-1/2"
        >
          {/* the fill reads the same property the knob does, so there is ONE
              declaration of what colour this value is */}
          <div data-slot="slider-fill" className="bp-bar__fill" style={{ width: `${current}%`, background: "var(--slider-fill)" }} />
        </div>
        {/* THE KNOB CONSUMES --mx / --my, which is the contract every magnet
            caller has: the magnet writes the lean, the caller owns the parking.
            ★ ITS TRAVEL IS A CSS TRANSITION ON `left`, declared in kit.css with
            the transform, and the duration is the one thing to get right: the
            old 75ms was short enough that a stepped host (this rail quantises to
            11 notches) read as a POP from one notch to the next. 220ms on the
            emphasized curve reads as the knob being carried, and it cannot lag a
            drag, because a drag updates every frame and the transition simply
            never completes. */}
        <div
          ref={knobRef}
          data-slot="slider-knob"
          className="ol-drag ol-drag--slider absolute top-1/2"
          style={{ left: `${current}%` }}
        >
          {face}
        </div>
      </div>
      {plain && readFor && (
        <div className="mt-2 text-center text-sm leading-[18px] font-semibold text-primary">{readFor(current)}</div>
      )}
    </div>
  )
}

export { Slider }
export type { SliderProps }

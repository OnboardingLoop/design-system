/* ============================================================
   useMagnet — the house "lean toward the cursor" magnet.

   IT IS A LEAN, NOT A MOVE. It only offsets a handle from wherever its caller
   parked it, by writing `--mx` / `--my` on the element; the caller's own
   transform must consume them. Full strength anywhere over the caller's bounds,
   easing off across a margin outside them, and it stands down entirely while
   dragging, on touch, and under reduced motion.

   IT LIVES IN lib/ BECAUSE IT IS NOT A WEB THING. It was written inside
   components/web/DragHandle.tsx for the case-study before/after slider, then
   wanted by the [client] pricing slider, and on 2026-08-29 by the design
   system's own <Slider> — which is a PRODUCT component and must not import out
   of the web layer. Moving it here is what stopped a third copy of these
   twenty lines. `DragHandle` re-exports it, so nothing that already imported it
   from there had to change.
   ============================================================ */
import * as React from "react"
import { useEffect } from "react"

export interface MagnetOptions {
  /** the area over which the pull is at full strength (usually the track/image) */
  boundsRef: React.RefObject<HTMLElement | null>
  /** the handle's RESTING viewport centre, i.e. where the caller parked it */
  rest: () => { x: number; y: number }
  /** false while the user is actually dragging — the lean would fight the drag */
  enabled: () => boolean
  /** how far the handle may lean, px */
  maxX?: number
  maxY?: number
  /** pull strength (fraction of the cursor's distance) */
  k?: number
  /** how far outside `bounds` the pull fades to nothing, px */
  margin?: number
}

/** Lean `handleRef` toward the pointer by writing --mx / --my on it. */
export function useMagnet(handleRef: React.RefObject<HTMLElement | null>, opts: MagnetOptions) {
  const { boundsRef, rest, enabled, maxX = 22, maxY = 15, k = 0.6, margin = 120 } = opts
  // the callbacks are read through a ref so a caller can pass inline closures
  // without re-running (and re-binding) the whole effect on every render
  const live = React.useRef({ rest, enabled })
  live.current = { rest, enabled }

  useEffect(() => {
    const handle = handleRef.current
    const bounds = boundsRef.current
    if (!handle || !bounds) return
    if (window.matchMedia("(prefers-reduced-motion:reduce)").matches) return

    const clear = () => {
      handle.style.setProperty("--mx", "0px")
      handle.style.setProperty("--my", "0px")
    }
    const clamp = (v: number, m: number) => Math.max(-m, Math.min(m, v))

    let mpx = 0,
      mpy = 0,
      raf = 0

    const tick = () => {
      raf = 0
      /* THE HANDLE MAY BE GONE. A frame can be scheduled by a pointermove and
         land after the component has unmounted — leave a page whose slider is
         under the cursor and this fires exactly once, on the way out. Callers'
         `rest()` closures read their own refs (railRef.current!), which are null
         by then, so the tick threw a TypeError into the console every time.
         Cheap to prove, and it is the ONE place every caller passes through. */
      if (!handle.isConnected) return
      if (!live.current.enabled()) {
        clear()
        return
      }
      const br = bounds.getBoundingClientRect()
      const { x: restX, y: restY } = live.current.rest()
      // how far the cursor sits OUTSIDE the bounds (0 while over them) -> ramp down
      const out = Math.hypot(
        Math.max(br.left - mpx, mpx - br.right, 0),
        Math.max(br.top - mpy, mpy - br.bottom, 0),
      )
      const fac = out <= 0 ? 1 : Math.max(0, 1 - out / margin)
      handle.style.setProperty("--mx", (clamp((mpx - restX) * k, maxX) * fac).toFixed(1) + "px")
      handle.style.setProperty("--my", (clamp((mpy - restY) * k, maxY) * fac).toFixed(1) + "px")
    }
    const onMove = (e: PointerEvent) => {
      if (e.pointerType && e.pointerType !== "mouse") return
      mpx = e.clientX
      mpy = e.clientY
      if (!raf) raf = requestAnimationFrame(tick)
    }

    window.addEventListener("pointermove", onMove, { passive: true })
    window.addEventListener("blur", clear)
    return () => {
      if (raf) cancelAnimationFrame(raf)
      window.removeEventListener("pointermove", onMove)
      window.removeEventListener("blur", clear)
    }
  }, [handleRef, boundsRef, maxX, maxY, k, margin])
}

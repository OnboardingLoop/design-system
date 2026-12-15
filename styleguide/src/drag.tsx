import * as React from "react"
import { createPortal } from "react-dom"

import { iconMarkup, Icon } from "@/components/base/icon"
import type { LauncherApi } from "@/components/product/launcher-engine"
import type { Attachment } from "@/components/product/attach-chip"

// ============================================================================
// Card drag-to-launcher — the pointer-drag that carries a content card to the
// agent launcher (new chat), a dashboard row (pin), or the open chat (attach).
//
// Two touches beyond the old portal:
//   • the ghost card SWINGS — it tilts from the smoothed horizontal velocity of
//     the pointer and settles upright when you stop, so it reads as physical;
//   • the launcher is MAGNETIC — while dragging it leans toward the pointer
//     (a clamped, eased translate) so it's obvious where to drop, then springs
//     back on release.
//
// The whole thing is imperative (rAF + refs) for per-frame smoothness; React
// state only toggles the ghost's existence. The launcher is a fixed singleton
// (`.launcher`) so it's found by query; drops resolve via elementFromPoint
// (the ghost is pointer-events:none, so it never occludes the target).
// ============================================================================

export type DragPayload = Attachment

type Zone =
  | { type: "launcher" }
  | { type: "dashboard"; id: string; name: string }
  | { type: "chat" }
  | null

export type DragCallbacks = {
  onDropLauncher: (p: DragPayload) => void
  onDropDashboard: (id: string, name: string, p: DragPayload) => void
  onDropChat: (p: DragPayload) => void
  launcher: React.RefObject<LauncherApi | null>
}

const Ctx = React.createContext<{ startDrag: (p: DragPayload, e: React.PointerEvent) => void }>({
  startDrag: () => {},
})
export const useDrag = () => React.useContext(Ctx)

const BACK = "cubic-bezier(.68,-0.6,.32,1.6)"

/* ---- the CLICK path: the same journey, performed for you ---------------------
   Attaching a card from its paperclip used to make the chip appear in the
   launcher out of nowhere, which reads as a glitch rather than a move (Bal,
   2026-08-27). This flies the SAME ghost the drag uses from the card to the
   launcher, pulls the launcher toward it on the way (the magnet), and only then
   calls `land` — which stages the attachment and opens the composer, so the
   card is seen going in and the launcher opens around it.

   Returns the ms to wait before the launcher should open, so a caller that
   can't take a callback still stays in step. */
export function flyCardToLauncher(
  fromEl: HTMLElement,
  payload: DragPayload,
  land: () => void,
  icon: "paperclip" | "pencil" = "paperclip"
) {
  const L = document.querySelector<HTMLElement>(".launcher")
  const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
  if (!L || reduce) {
    land()
    return
  }
  const ghost = document.createElement("div")
  ghost.className = "drag-ghost"
  ghost.setAttribute("aria-hidden", "true")
  // the glyph comes from the SAME registry the <Icon> component reads, so the
  // click ghost can never drift from the drag ghost
  ghost.innerHTML =
    '<span class="drag-ghost__clip"><svg width="15" height="15" viewBox="' + iconMarkup(icon).viewBox + '" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">' +
    iconMarkup(icon).html +
    "</svg></span>"
  if (payload.accent) {
    const a = document.createElement("span")
    a.className = "drag-ghost__accent"
    a.textContent = payload.accent
    ghost.appendChild(a)
  }
  const t = document.createElement("span")
  t.className = "drag-ghost__title"
  t.textContent = payload.title
  ghost.appendChild(t)
  document.body.appendChild(ghost)

  const from = fromEl.getBoundingClientRect()
  const lr = L.getBoundingClientRect()
  ghost.style.left = "0px"
  ghost.style.top = "0px"
  const gr = ghost.getBoundingClientRect()
  const x0 = Math.round(from.left + from.width / 2 - gr.width / 2)
  const y0 = Math.round(from.top + from.height / 2 - gr.height / 2)
  const x1 = Math.round(lr.left + lr.width / 2 - gr.width / 2)
  const y1 = Math.round(lr.top + lr.height / 2 - gr.height / 2)

  const MS = 620
  // the launcher behaves exactly as it does under a real drag: primary outline,
  // the glow blooming in, and a lean toward the incoming card
  L.classList.add("is-drag-active")
  L.style.setProperty("--drag-glow", "0")
  const lean = L.animate(
    [
      { transform: "translate(0px, 0px) scale(1)" },
      {
        transform: `translate(${Math.max(-40, Math.min(40, (x0 - x1) * 0.08)).toFixed(1)}px, ${Math.max(-22, Math.min(0, (y0 - y1) * 0.05)).toFixed(1)}px) scale(1.02)`,
        offset: 0.7,
      },
      { transform: "translate(0px, 0px) scale(1)" },
    ],
    { duration: MS + 260, easing: "cubic-bezier(.32,.72,0,1)" }
  )
  const glow = { v: 0 }
  const t0 = performance.now()
  const tick = (now: number) => {
    const p = Math.min(1, (now - t0) / MS)
    glow.v = p
    L.style.setProperty("--drag-glow", p.toFixed(3))
    if (p < 1) requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)

  const flight = ghost.animate(
    [
      { transform: `translate(${x0}px, ${y0}px) scale(0.86)`, opacity: 0, offset: 0 },
      { transform: `translate(${x0}px, ${y0 - 10}px) scale(1.06)`, opacity: 1, offset: 0.16 },
      { transform: `translate(${x1}px, ${y1}px) scale(0.62)`, opacity: 1 },
    ],
    { duration: MS, easing: "cubic-bezier(.42,0,.2,1)", fill: "forwards" }
  )
  flight.onfinish = () => {
    land()
    const absorb = ghost.animate(
      [
        { transform: `translate(${x1}px, ${y1}px) scale(0.62)`, opacity: 1 },
        { transform: `translate(${x1}px, ${y1}px) scale(0.3)`, opacity: 0 },
      ],
      { duration: 200, easing: "ease-in", fill: "forwards" }
    )
    absorb.onfinish = () => {
      ghost.remove()
      lean.cancel()
      L.classList.remove("is-drag-active")
      L.style.removeProperty("--drag-glow")
      L.style.transform = ""
    }
  }
}

export function DragProvider({
  children,
  cb,
  ghostIcon = "paperclip",
  disabled,
}: {
  children: React.ReactNode
  cb: DragCallbacks
  /** the ghost chip's glyph (a preset that frames attach as edit passes "pencil") */
  ghostIcon?: "paperclip" | "pencil"
  /** NOTHING can be dragged while this is true. It is fed the same `busy` flag
   *  that turns the launcher's resting pill into a status bar, so the one rule
   *  is: while the agent is working, the launcher is not a target. Dropping a
   *  card on a launcher that is mid-analysis stages an attachment against a
   *  composer that cannot open (Bal, 2026-08-27). Gated HERE rather than at the
   *  dozen call sites, so it holds for every card in every demo. */
  disabled?: boolean
}) {
  const cbRef = React.useRef(cb)
  cbRef.current = cb
  const [dragging, setDragging] = React.useState(false)
  const ghostRef = React.useRef<HTMLDivElement>(null)

  const s = React.useRef({
    active: false,
    payload: null as DragPayload | null,
    x: 0,
    y: 0, // live cursor
    gx: 0,
    gy: 0, // ghost pos (lags the cursor a touch)
    vx: 0, // smoothed horizontal velocity
    angle: 0,
    lox: 0,
    loy: 0, // current launcher offset
    sourceEl: null as HTMLElement | null,
    zoneEl: null as HTMLElement | null,
    zone: null as Zone,
    raf: 0,
  })

  const launcherEl = () => document.querySelector<HTMLElement>(".launcher")

  const updateZone = () => {
    const d = s.current
    const under = document.elementFromPoint(d.x, d.y) as HTMLElement | null
    let zoneEl: HTMLElement | null = null
    let zone: Zone = null
    if (under) {
      const dash = under.closest<HTMLElement>('[data-drop="dashboard"]')
      const chat = under.closest<HTMLElement>('[data-drop="chat"]')
      const onLauncher = under.closest<HTMLElement>(".launcher")
      if (onLauncher) {
        zone = { type: "launcher" }
        zoneEl = onLauncher
      } else if (dash) {
        zone = { type: "dashboard", id: dash.dataset.dashId || "", name: dash.dataset.dashName || "" }
        zoneEl = dash
      } else if (chat) {
        zone = { type: "chat" }
        zoneEl = chat
      }
    }
    // launcher hit-padding: near it counts too (the magnetism pulls it toward you)
    if (!zone) {
      const L = launcherEl()
      if (L) {
        const r = L.getBoundingClientRect()
        const pad = 46
        if (d.x > r.left - pad && d.x < r.right + pad && d.y > r.top - pad && d.y < r.bottom + pad) {
          zone = { type: "launcher" }
          zoneEl = L
        }
      }
    }
    if (d.zoneEl !== zoneEl) {
      d.zoneEl?.classList.remove("is-drop")
      zoneEl?.classList.add("is-drop")
      d.zoneEl = zoneEl
    }
    d.zone = zone
  }

  const loop = () => {
    const d = s.current
    if (!d.active) return
    // ghost trails the cursor slightly; velocity comes from that lag
    const dx = d.x - d.gx
    const dy = d.y - d.gy
    d.gx += dx * 0.35
    d.gy += dy * 0.35
    d.vx = d.vx * 0.72 + dx * 0.28
    const target = Math.max(-22, Math.min(22, d.vx * 1.1))
    d.angle += (target - d.angle) * 0.18
    const g = ghostRef.current
    if (g) g.style.transform = `translate3d(${Math.round(d.gx + 16)}px, ${Math.round(d.gy + 16)}px, 0) rotate(${d.angle.toFixed(2)}deg)`

    // launcher magnetism: it's a magnet — the pull toward the card grows sharply
    // the closer the card gets, so the launcher visibly reaches out to meet it.
    // Very close, it vibrates playfully (excited for the drop).
    const L = launcherEl()
    if (L) {
      const r = L.getBoundingClientRect()
      const cx = r.left + r.width / 2 - d.lox // resting centre (undo the live offset + jitter isn't stored)
      const cy = r.top + r.height / 2 - d.loy
      const dx = d.x - cx
      const dy = d.y - cy
      const dist = Math.hypot(dx, dy) || 1
      const near = Math.max(0, 1 - dist / 460) // 0 far → 1 at the centre
      const strength = 0.1 + near * near * 0.55 // eased: a gentle far pull, a strong near one
      const tox = Math.max(-76, Math.min(76, dx * strength))
      const toy = Math.max(-60, Math.min(60, dy * strength))
      d.lox += (tox - d.lox) * 0.2
      d.loy += (toy - d.loy) * 0.2

      // "receiving" = the card is over the launcher, so it has morphed out of its
      // resting pill into the input field (any state but default). The anticipation
      // wiggle is ONLY for the resting pill; once it's receiving, it holds still.
      const receiving = L.getAttribute("data-state") !== "default"

      // GLOW: a primary-coloured bloom that ramps in with proximity, held full while
      // the card is over the launcher. CSS reads --drag-glow (0→1) for blur/spread.
      const glow = receiving ? 1 : Math.max(0, Math.min(1, (260 - dist) / (260 - 40)))
      L.style.setProperty("--drag-glow", glow.toFixed(3))

      // SHAKE: an anticipation wiggle — very subtle as the card gets close, ramping UP
      // the nearer it gets — that STOPS completely the moment the card is over the top
      // (the launcher becomes the input field). Ramp-up over distance from ~230px in.
      const S_START = 230
      const S_PEAK = 60
      let shake = 0
      if (!receiving && dist < S_START) {
        // eased ramp-up (subtle at first), holding at the peak until it's over the top
        shake = Math.min(1, Math.pow((S_START - dist) / (S_START - S_PEAK), 1.6))
      }
      let jx = 0
      let jy = 0
      let rot = 0
      let scale = 1
      if (shake > 0) {
        const t = performance.now()
        const amp = shake * 3.2
        jx = Math.sin(t / 26) * amp
        jy = Math.cos(t / 21) * amp
        rot = Math.sin(t / 34) * shake * 2
        scale = 1 + shake * 0.022
      }
      L.style.transform = `translate(${(d.lox + jx).toFixed(1)}px, ${(d.loy + jy).toFixed(1)}px) rotate(${rot.toFixed(2)}deg) scale(${scale.toFixed(3)})`
    }

    updateZone()
    d.raf = requestAnimationFrame(loop)
  }

  const end = (commit: boolean) => {
    const d = s.current
    if (!d.active) return
    d.active = false
    cancelAnimationFrame(d.raf)
    if (commit && d.zone && d.payload) {
      const p = d.payload
      if (d.zone.type === "launcher") cbRef.current.onDropLauncher(p)
      else if (d.zone.type === "dashboard") cbRef.current.onDropDashboard(d.zone.id, d.zone.name, p)
      else if (d.zone.type === "chat") cbRef.current.onDropChat(p)
    }
    d.zoneEl?.classList.remove("is-drop")
    d.zoneEl = null
    d.zone = null
    if (d.sourceEl) {
      d.sourceEl.style.opacity = ""
      d.sourceEl = null
    }
    document.body.style.userSelect = ""
    document.body.classList.remove("is-dragging-card")
    // spring the launcher back to its dock (drop the drag outline + glow + wiggle)
    const L = launcherEl()
    if (L) {
      L.classList.remove("is-drag-active", "is-excited")
      L.style.removeProperty("--drag-glow")
      L.style.transition = `transform .42s ${BACK}`
      L.style.transform = "translate(0px, 0px) rotate(0deg) scale(1)"
      window.setTimeout(() => {
        if (L && !s.current.active) L.style.transition = ""
      }, 440)
    }
    d.payload = null
    setDragging(false)
  }

  const disabledRef = React.useRef(disabled)
  disabledRef.current = disabled

  const startDrag = (payload: DragPayload, e: React.PointerEvent) => {
    if (disabledRef.current) return
    // mouse: only the primary button. touch / pen: any (button is 0 / -1).
    if (e.pointerType === "mouse" && e.button !== 0) return
    const target = e.target as HTMLElement
    if (target.closest("button, a, input, textarea, [role='button']")) return // let controls handle it
    const sourceEl = e.currentTarget as HTMLElement
    const sx = e.clientX
    const sy = e.clientY
    const touch = e.pointerType === "touch"
    const pointerId = e.pointerId
    let started = false
    let aborted = false
    let holdTimer = 0

    // actually pick the card up (shared by the mouse-threshold + touch-hold paths)
    const begin = (cx: number, cy: number) => {
      started = true
      const d = s.current
      d.active = true
      d.payload = payload
      d.x = d.gx = cx
      d.y = d.gy = cy
      d.vx = 0
      d.angle = 0
      d.lox = 0
      d.loy = 0
      d.sourceEl = sourceEl
      sourceEl.style.transition = "opacity .15s ease"
      sourceEl.style.opacity = ".4"
      document.body.style.userSelect = "none"
      document.body.classList.add("is-dragging-card")
      // route all further pointer events to the source so a fast finger can't
      // slip off and strand the drag
      try {
        sourceEl.setPointerCapture(pointerId)
      } catch {
        /* noop */
      }
      // touch: once the card is picked up, block the page from scrolling under it.
      // (a non-passive touchmove preventDefault reliably stops touch-scroll, which
      // pointermove.preventDefault does not.)
      if (touch) window.addEventListener("touchmove", blockScroll, { passive: false })
      const L = launcherEl()
      if (L) {
        L.style.transition = "" // we drive transform per-frame while dragging
        L.classList.add("is-drag-active") // outline goes primary the moment a drag begins
      }
      setDragging(true)
      d.raf = requestAnimationFrame(loop)
    }

    const blockScroll = (ev: TouchEvent) => {
      if (started) ev.preventDefault()
    }

    const move = (ev: PointerEvent) => {
      if (aborted) return
      if (!started) {
        const dist = Math.hypot(ev.clientX - sx, ev.clientY - sy)
        if (touch) {
          // during the press-and-hold window, real finger travel = the user meant to
          // SCROLL, not drag → bail and let the page scroll normally
          if (dist > 8) {
            aborted = true
            if (holdTimer) clearTimeout(holdTimer)
            cleanup()
          }
          return // touch only picks up via the hold timer, never on move
        }
        if (dist < 6) return
        begin(ev.clientX, ev.clientY)
      }
      s.current.x = ev.clientX
      s.current.y = ev.clientY
      ev.preventDefault()
    }
    const cleanup = () => {
      if (holdTimer) clearTimeout(holdTimer)
      window.removeEventListener("pointermove", move)
      window.removeEventListener("pointerup", up)
      window.removeEventListener("pointercancel", up)
      window.removeEventListener("keydown", key)
      window.removeEventListener("touchmove", blockScroll)
    }
    const up = () => {
      cleanup()
      if (started) end(true)
    }
    const key = (ev: KeyboardEvent) => {
      if (ev.key === "Escape") {
        cleanup()
        if (started) end(false)
      }
    }
    // touch: press-and-hold ~200ms (finger roughly still) picks the card up, so a
    // quick swipe still scrolls the list. mouse: the 6px move threshold in `move`.
    if (touch) holdTimer = window.setTimeout(() => {
      holdTimer = 0
      if (!aborted) begin(sx, sy)
    }, 200)
    window.addEventListener("pointermove", move, { passive: false })
    window.addEventListener("pointerup", up)
    window.addEventListener("pointercancel", up)
    window.addEventListener("keydown", key)
  }

  const p = s.current.payload
  return (
    <Ctx.Provider value={{ startDrag }}>
      {children}
      {dragging &&
        p &&
        createPortal(
          <div ref={ghostRef} className="drag-ghost" aria-hidden="true">
            <span className="drag-ghost__clip">
              <Icon name={ghostIcon} size={16} />
            </span>
            {p.accent && <span className="drag-ghost__accent">{p.accent}</span>}
            <span className="drag-ghost__title">{p.title}</span>
          </div>,
          document.body
        )}
    </Ctx.Provider>
  )
}

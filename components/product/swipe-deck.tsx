import * as React from "react"

import { cn } from "@/lib/utils"
import { Icon, type IconName } from "../base/icon"
import { Chip } from "./chip"
import { Tooltip } from "./tooltip"

/* ============================================================================
   SwipeDeck: a stack of cards, one decision each.

   Built 2026-10-21 for the [client] portal's Ideas section, from Kenn's proof
   of concept (a weekly deck of findings, swiped right to act on and left to
   set aside) and Bal's brief: the simplest thing a store owner can use
   without reading a manual, nothing on the screen that is not needed, and
   nothing to scroll.

   WHAT IT OWNS. The stage (two piles either side of the stack), the depth
   behind the front card, the drag, the stamp that names what a drop will do,
   the flight of a decided card ONTO its pile, the three round buttons under
   the card that do the same things, the flip to the card's back, the
   keyboard (arrows, Space, Z) and the empty state's seat. The HOST owns the
   card's content and what a decision means: `renderCard` draws the front
   item's face, `onDecide` is told which way it went, and what happens next
   (a question, a toast with Undo) is the host's, on the launcher.

   MOTION, by the house rules:
     THE PICK-UP (Bal, 2026-10-21, "like the partner portal"): the card
       lifts under the pointer and SWINGS, tilting from the smoothed
       velocity of the drag and settling upright when you stop, the same
       physics as the drag-to-launcher ghost (styleguide drag.tsx). It
       trails the pointer a touch, which is where the velocity comes from.
     THE DECISION carries the card, shrinking, to the pile it was sent to;
       the pile lights up as the drag nears it and the miniature lands with
       a small bounce. The next card steps forward from the depth behind it.
     THE FLIP (Bal, 2026-10-21): Details lifts the card off the page (the
       shadow grows), turns it to its edge, and the back turns in and
       settles; Back does the same the other way. One element, two faces.
   Reduced motion skips the flights and lands at once.

   THE CARD'S SIZE IS THE STAGE'S, NOT THE CONTENT'S (2026-10-22, Kenn's pass
   on the [client] portal: "insights with a lot of data are getting crunched",
   "every card stays the same size", "use whatever screen space is
   available"). The deck measures itself (it is a size container): the card
   is as tall as the stage less the room the buttons need, as wide as that
   height times `ratio`, and never wider than `maxWidth` or the stage. So on
   a big monitor the card is big, on a laptop it is smaller, and on one
   screen every card is the same box, whatever it holds; a host scales its
   type to the card with container units (the portal's Ideas does).

   READ-ONLY (same day): a deck showing ONE card from somebody else's stack,
   to read and discuss, not to decide: no drag, no stamps, no buttons, no
   piles' seats; Space still turns it over.

   Styles: kit.css ".bp-deck".
   ========================================================================== */

export type DeckDecision = "left" | "right" | "up"
/** `primary` is the brand's own ink (the act, in the page's green); the rest are the semantic tones */
export type DeckTone = "primary" | "success" | "warning" | "destructive" | "neutral"
/** the ways a reader has used the deck so far, for a host that drops a hint
 *  once the thing it hints at has been done (Bal, 2026-10-21) */
export type DeckUse = "drag" | "button" | "keys" | "space" | "undo"
const TONE_INK: Record<DeckTone, string> = { primary: "var(--primary)", success: "var(--success)", warning: "var(--warning)", destructive: "var(--destructive)", neutral: "var(--muted-foreground)" }
export type DeckFace = "front" | "back"
export type DeckZone = {
  /** the words on the stamp and the pile ("Set aside") */
  label: string
  /** the button's words, Title Case ("Set Aside"); defaults to `label` */
  button?: string
  icon: IconName
  tone: DeckTone
}

/** how far a card has to travel before letting go counts as the decision */
const THRESH_X = 110
const THRESH_Y = 90
/** the swing: how far the card may tilt, and how the tilt follows the hand */
const TILT_MAX = 12
const LIFT = "translateY(-10px) scale(1.04)"
const SHADOW_REST = "drop-shadow(0 10px 20px rgba(10, 13, 18, 0.10))"
const SHADOW_LIFT = "drop-shadow(0 30px 48px rgba(10, 13, 18, 0.26))"

const reducedMotion = () => typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches

export type SwipeDeckProps<T> = {
  /** what is left to decide, the front card first */
  items: readonly T[]
  keyOf: (item: T) => string
  /** the front card, showing one of its faces: a <Card> whose middle surface
   *  is `min-h-0 flex-1` so it can shrink to the stage and scroll inside if
   *  it must */
  renderCard: (item: T, face: DeckFace) => React.ReactNode
  /** which face the host wants shown; the deck turns the card to it */
  flipped?: boolean
  /** the three ways a card can go. `up` is optional (no "later") */
  zones: { left: DeckZone; right: DeckZone; up?: DeckZone }
  onDecide: (item: T, decision: DeckDecision) => void
  /** the piles either side of the stack (DeckPile): the card flies to the
   *  element carrying `data-deck-target="left" | "right"` */
  left?: React.ReactNode
  right?: React.ReactNode
  /** no dragging (the card's back is open and wants the pointer for itself);
   *  the buttons and the keys still decide */
  locked?: boolean
  /** Space or Enter on the stage (the host flips the card) */
  onOpen?: (item: T) => void
  /** Z on the stage (the button lives on the host's toast) */
  onUndo?: () => void
  /** the first time each way of using the deck is used */
  onUsed?: (use: DeckUse) => void
  /** what stands on the stage when nothing is left */
  empty?: React.ReactNode
  /** under the buttons: a hint line, or whatever the host puts there */
  foot?: React.ReactNode
  /** the card's width at most, px (the stage's height and `ratio` decide the
   *  rest; default 1120) */
  maxWidth?: number
  /** the card's width over its height (default 3:2) */
  ratio?: number
  /** one card to read, not decide (see the note above) */
  readOnly?: boolean
  className?: string
} & Record<`data-${string}`, string | undefined>

type Drag = {
  id: number
  x0: number
  y0: number
  /** the pointer, relative to where it pressed */
  dx: number
  dy: number
  /** the card, trailing the pointer */
  gx: number
  gy: number
  vx: number
  angle: number
  moved: boolean
  raf: number
}

export function SwipeDeck<T>(props: SwipeDeckProps<T>) {
  const { items, keyOf, renderCard, flipped = false, zones, onDecide, left, right, locked, onOpen, onUndo, onUsed, empty, foot, maxWidth = 1120, ratio = 1.5, readOnly = false, className, ...rest } = props
  const front = items.length ? items[0] : undefined
  const frontKey = front == null ? null : keyOf(front)
  const rootRef = React.useRef<HTMLDivElement>(null)
  const cardRef = React.useRef<HTMLDivElement>(null)
  const [zone, setZoneState] = React.useState<DeckDecision | null>(null)
  const zoneRef = React.useRef<DeckDecision | null>(null)
  const [busy, setBusy] = React.useState(false)
  const drag = React.useRef<Drag | null>(null)
  /* the face on screen lags the face asked for by the length of a flip */
  const [shown, setShown] = React.useState<DeckFace>("front")
  const flipping = React.useRef(false)
  const keyRef = React.useRef(frontKey)
  if (keyRef.current !== frontKey) {
    /* a new card always arrives face up */
    keyRef.current = frontKey
    if (shown !== "front") setShown("front")
  }
  /* the handlers are stable; what they act on is read at the moment they run */
  const latest = React.useRef({ items, onDecide, busy, zones, locked: locked || readOnly, onUsed })
  latest.current = { items, onDecide, busy, zones, locked: locked || readOnly, onUsed }
  const used = React.useRef(new Set<DeckUse>())
  const use = (u: DeckUse) => {
    if (used.current.has(u)) return
    used.current.add(u)
    latest.current.onUsed?.(u)
  }

  const setZone = (z: DeckDecision | null) => {
    if (zoneRef.current === z) return
    zoneRef.current = z
    setZoneState(z)
  }

  const zoneFor = (dx: number, dy: number): DeckDecision | null => {
    if (Math.abs(dx) >= THRESH_X) return dx > 0 ? "right" : "left"
    if (latest.current.zones.up && dy <= -THRESH_Y && Math.abs(dx) < THRESH_X * 0.6) return "up"
    return null
  }

  /* ---- the flip ---- */
  React.useEffect(() => {
    const want: DeckFace = flipped ? "back" : "front"
    if (want === shown || flipping.current) return
    const el = cardRef.current
    if (!el || reducedMotion()) {
      setShown(want)
      return
    }
    flipping.current = true
    setBusy(true)
    /* out: lift off the page, then turn to the edge */
    const out = el.animate(
      [
        { transform: "translateY(0) scale(1) rotateY(0deg)", filter: SHADOW_REST },
        { transform: `${LIFT} rotateY(0deg)`, filter: SHADOW_LIFT, offset: 0.42 },
        { transform: `${LIFT} rotateY(90deg)`, filter: SHADOW_LIFT },
      ],
      { duration: 440, easing: "cubic-bezier(.45,0,.55,1)", fill: "forwards" }
    )
    out.onfinish = () => {
      setShown(want)
      requestAnimationFrame(() => {
        /* in: the other face turns in, then settles back onto the page */
        const back = el.animate(
          [
            { transform: `${LIFT} rotateY(-90deg)`, filter: SHADOW_LIFT },
            { transform: `${LIFT} rotateY(0deg)`, filter: SHADOW_LIFT, offset: 0.58 },
            { transform: "translateY(0) scale(1) rotateY(0deg)", filter: SHADOW_REST },
          ],
          { duration: 480, easing: "cubic-bezier(.2,.8,.2,1)", fill: "forwards" }
        )
        back.onfinish = () => {
          out.cancel()
          back.cancel()
          flipping.current = false
          setBusy(false)
        }
      })
    }
  }, [flipped, shown])

  /* THE DECISION: the card flies to its pile (or up and away), then the host
     is told. The flight starts from wherever the drag left the card. */
  const commit = React.useCallback((decision: DeckDecision) => {
    const { items, onDecide, busy } = latest.current
    const el = cardRef.current
    if (!items.length || !el || busy || flipping.current) return
    const item = items[0]
    setBusy(true)
    setZone(decision)
    const finish = () => {
      setBusy(false)
      setZone(null)
      onDecide(item, decision)
    }
    if (reducedMotion()) {
      finish()
      return
    }
    const target = decision === "up" ? null : (rootRef.current?.querySelector<HTMLElement>(`[data-deck-target="${decision}"]`) ?? null)
    /* the holder is the card's own box before any transform */
    const base = (el.parentElement ?? el).getBoundingClientRect()
    let tx = 0
    let ty = -(base.height + 80)
    let scale = 0.9
    let opacity = 0
    if (target) {
      const t = target.getBoundingClientRect()
      tx = t.left + t.width / 2 - (base.left + base.width / 2)
      ty = t.top + t.height / 2 - (base.top + base.height / 2)
      scale = t.width / base.width
      opacity = 0.3
    }
    const rot = decision === "left" ? -8 : decision === "right" ? 8 : 0
    const from = el.style.transform && el.style.transform !== "none" ? el.style.transform : "translate(0px, 0px)"
    el.removeAttribute("data-settling")
    const anim = el.animate(
      [
        { transform: from, opacity: 1 },
        { transform: `translate(${tx}px, ${ty}px) rotate(${rot}deg) scale(${scale})`, opacity },
      ],
      { duration: 400, easing: "cubic-bezier(.2,.8,.2,1)", fill: "forwards" }
    )
    anim.onfinish = finish
  }, [])

  /* ---- the drag: the card trails the pointer and swings with it ---- */
  const frame = React.useCallback(() => {
    const d = drag.current
    const el = cardRef.current
    if (!d || !el) return
    const step = d.dx - d.gx
    d.gx += step * 0.35
    d.gy += (d.dy * 0.6 - d.gy) * 0.35
    d.vx = d.vx * 0.72 + step * 0.28
    const target = Math.max(-TILT_MAX, Math.min(TILT_MAX, d.vx * 0.9))
    d.angle += (target - d.angle) * 0.18
    el.style.transform = `translate(${d.gx.toFixed(1)}px, ${d.gy.toFixed(1)}px) rotate(${d.angle.toFixed(2)}deg) scale(1.03)`
    d.raf = requestAnimationFrame(frame)
  }, [])

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (latest.current.locked || latest.current.busy || flipping.current || e.button !== 0) return
    if ((e.target as HTMLElement).closest("button, a, input, textarea, select, [data-no-drag]")) return
    const el = cardRef.current
    if (!el) return
    /* the pointer is ours: no native text selection runs under the drag (it
       used to, and the browser kept "dragging" a selection after the card
       was let go, and painted it over whatever mounted next), and the stage
       takes the focus the default action would have given it, so the keys
       work right after a drag */
    e.preventDefault()
    rootRef.current?.focus({ preventScroll: true })
    drag.current = { id: e.pointerId, x0: e.clientX, y0: e.clientY, dx: 0, dy: 0, gx: 0, gy: 0, vx: 0, angle: 0, moved: false, raf: 0 }
    el.setPointerCapture(e.pointerId)
    el.removeAttribute("data-settling")
    el.setAttribute("data-dragging", "")
    if (reducedMotion()) return
    drag.current.raf = requestAnimationFrame(frame)
  }
  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current
    if (!d || d.id !== e.pointerId) return
    d.dx = e.clientX - d.x0
    d.dy = e.clientY - d.y0
    if (!d.moved && Math.hypot(d.dx, d.dy) > 4) {
      d.moved = true
      use("drag")
    }
    if (!d.moved) return
    if (reducedMotion() && cardRef.current) cardRef.current.style.transform = `translate(${d.dx}px, ${d.dy * 0.6}px)`
    setZone(zoneFor(d.dx, d.dy))
  }
  const release = (e: React.PointerEvent<HTMLDivElement>, decide: boolean) => {
    const d = drag.current
    const el = cardRef.current
    if (!d || !el || d.id !== e.pointerId) return
    drag.current = null
    if (d.raf) cancelAnimationFrame(d.raf)
    el.removeAttribute("data-dragging")
    window.getSelection?.()?.removeAllRanges()
    try {
      el.releasePointerCapture(e.pointerId)
    } catch {
      /* already released */
    }
    const z = decide && d.moved ? zoneFor(d.dx, d.dy) : null
    if (z) {
      commit(z)
      return
    }
    /* not far enough: spring back */
    el.setAttribute("data-settling", "")
    el.style.transform = ""
    setZone(null)
  }

  /* ---- the keys: on the stage itself ---- */
  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const t = e.target as HTMLElement
    if (t.closest("input, textarea, select, [contenteditable]")) return
    if (readOnly) {
      if ((e.key === "Enter" || e.key === " ") && front != null && !t.closest("button, a, [role=button]")) {
        e.preventDefault()
        onOpen?.(front)
      }
      return
    }
    if (e.key === "ArrowLeft") {
      e.preventDefault()
      use("keys")
      commit("left")
    } else if (e.key === "ArrowRight") {
      e.preventDefault()
      use("keys")
      commit("right")
    } else if (e.key === "ArrowUp" && zones.up) {
      e.preventDefault()
      use("keys")
      commit("up")
    } else if ((e.key === "Enter" || e.key === " ") && front != null && !t.closest("button, a, [role=button]")) {
      e.preventDefault()
      use("space")
      onOpen?.(front)
    } else if ((e.key === "z" || e.key === "Z") && !e.metaKey && !e.ctrlKey) {
      e.preventDefault()
      use("undo")
      onUndo?.()
    }
  }

  const style = { "--deck-max-w": `${maxWidth}px`, "--deck-ratio": ratio } as React.CSSProperties
  const stamp = (side: DeckDecision, z: DeckZone) => (
    <span className="bp-deck__stamp" data-side={side} style={{ color: TONE_INK[z.tone] }} aria-hidden="true">
      <Icon name={z.icon} size={14} />
      {z.label}
    </span>
  )
  /* a round button in the house button's treatment, toned; the word under it */
  const act = (side: DeckDecision, z: DeckZone, hint: string) => (
    <Tooltip label={hint}>
      <button
        type="button"
        className="bp-deck__act"
        data-tone={z.tone}
        onClick={() => {
          use("button")
          commit(side)
        }}
        disabled={front == null || busy}
        aria-label={z.button ?? z.label}
        data-deck-act={side}
      >
        <span className="bp-deck__act-disc" aria-hidden="true">
          <Icon name={z.icon} size={24} />
        </span>
        <span className="bp-deck__act-label">{z.label}</span>
      </button>
    </Tooltip>
  )

  return (
    <div
      ref={rootRef}
      data-slot="swipe-deck"
      className={cn("bp-deck", className)}
      data-zone={zone ?? undefined}
      data-busy={busy || undefined}
      data-face={shown}
      data-readonly={readOnly || undefined}
      style={style}
      tabIndex={0}
      onKeyDown={onKeyDown}
      {...rest}
    >
      <div className="bp-deck__stage">
        <div className="flex justify-end">{left}</div>
        <div className="bp-deck__stack" data-deck-stack>
          {front == null ? (
            <div className="bp-deck__empty">{empty}</div>
          ) : (
            <div className="bp-deck__holder">
              {items.length > 2 && (
                <div className="bp-deck__ghost" data-depth="2" aria-hidden="true">
                  <DeckBlank />
                </div>
              )}
              {items.length > 1 && (
                <div className="bp-deck__ghost" data-depth="1" aria-hidden="true">
                  <DeckBlank />
                </div>
              )}
              <div
                key={frontKey ?? ""}
                ref={cardRef}
                className="bp-deck__card"
                data-deck-card
                data-deck-face={shown}
                data-locked={locked || readOnly || undefined}
                data-zone={zone ?? undefined}
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={(e) => release(e, true)}
                onPointerCancel={(e) => release(e, false)}
                /* the pointer went elsewhere mid-drag (another window took it):
                   never leave the card thinking it is still held */
                onLostPointerCapture={(e) => release(e, false)}
              >
                {!readOnly && stamp("right", zones.right)}
                {!readOnly && stamp("left", zones.left)}
                {!readOnly && zones.up && stamp("up", zones.up)}
                {renderCard(front, shown)}
              </div>
            </div>
          )}
        </div>
        <div className="flex justify-start">{right}</div>
      </div>
      {!readOnly && (
        <div className="bp-deck__actions" data-deck-actions>
          {act("left", zones.left, "Left arrow")}
          {zones.up && act("up", zones.up, "Up arrow")}
          {act("right", zones.right, "Right arrow")}
        </div>
      )}
      {foot}
    </div>
  )
}

/** a blank house card: the depth behind the front one */
export function DeckBlank() {
  return (
    <div className="bp-deck__blank">
      <span />
    </div>
  )
}

/* ---- the piles ------------------------------------------------------------ */

export type DeckPileItem = { key: string; title: React.ReactNode; icon?: IconName; color?: string }

export function DeckPile({
  side,
  label,
  icon,
  tone,
  items,
  emptyHint,
  onOpen,
  className,
}: {
  side: "left" | "right"
  label: string
  icon: IconName
  tone: DeckTone
  /** everything decided this way, oldest first; the last three show */
  items: DeckPileItem[]
  emptyHint: React.ReactNode
  /** the pile opens as a list */
  onOpen?: () => void
  className?: string
}) {
  const top = items.slice(-3)
  const has = items.length > 0
  return (
    <div className={cn("bp-deck__pile", className)} data-side={side} data-tone={tone} data-deck-pile={side}>
      <div
        className="bp-deck__pile-slot"
        data-deck-target={side}
        data-empty={has ? undefined : ""}
        role={has && onOpen ? "button" : undefined}
        tabIndex={has && onOpen ? 0 : -1}
        aria-label={has ? `${label}: ${items.length}` : undefined}
        onClick={has ? onOpen : undefined}
        onKeyDown={(e) => has && onOpen && (e.key === "Enter" || e.key === " ") && (e.preventDefault(), onOpen())}
      >
        {has ? (
          top.map((it, i) => (
            <div key={it.key} className="bp-deck__mini" data-depth={top.length - 1 - i} aria-hidden={i !== top.length - 1 || undefined}>
              <span className="bp-deck__mini-icon" style={{ background: it.color ?? "var(--primary)" }}>
                <Icon name={it.icon ?? "cards"} size={14} />
              </span>
              <span className="bp-deck__mini-title">{it.title}</span>
            </div>
          ))
        ) : (
          <span>{emptyHint}</span>
        )}
      </div>
      <span className="bp-deck__pile-label">
        <Icon name={icon} size={14} />
        {label}
        <Chip size="sm" data-deck-count={side}>
          {items.length}
        </Chip>
      </span>
    </div>
  )
}

/* ---- the count ring --------------------------------------------------------- */

/** how many are left, with the arc saying how far through the deck you are */
export function DeckRing({ value, total, label, className }: { value: number; total: number; label: React.ReactNode; className?: string }) {
  const r = 19
  const c = 2 * Math.PI * r
  const f = total > 0 ? Math.max(0, Math.min(1, value / total)) : 0
  return (
    <span className={cn("bp-deck__ring", className)} role="img" aria-label={`${value} of ${total} decided`} data-deck-ring>
      <svg viewBox="0 0 44 44" aria-hidden="true">
        <circle cx="22" cy="22" r={r} />
        <circle cx="22" cy="22" r={r} strokeDasharray={c} strokeDashoffset={c * (1 - f)} />
      </svg>
      <span className="bp-deck__ring-n">{label}</span>
    </span>
  )
}

/* ============================================================
   The Onboarding Loop System — convo-engine.ts
   The live conversation build-out, ported from the kit's BPConvo
   (kit/convo.js). Framework-agnostic on purpose: it owns the .bp-chat
   container and builds message rows imperatively so it keeps exact
   control of the two things React can't express declaratively —
     • the line-by-line copy reveal (Range measurement, then a nowrap
       clip per visual line), and
     • the think -> reply FLIP: the SAME bubble node measured before
       and after, its width/height eased from thinking size to reply
       size so it reads as one motion.
   It stays out of the widget business: thinkSay() resolves once the
   reply is built, and mountUnderLast() takes a node the host portals a
   real React answer widget into. Echoing a pick back as a user chip is
   just user().  Reduced motion collapses every build to an instant swap.
   ============================================================ */

import { guestAvatarHTML } from "./guest-avatar"
import { iconMarkup, type IconName } from "../base/icons"
import { THINK_MARKS, type ThinkMark } from "./think-marks"

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]
const BULB_PATHS =
  '<path d="M3 12h1m8 -9v1m8 8h1m-15.4 -6.4l.7 .7m12.1 -.7l-.7 .7"/>' +
  '<path d="M9 16a5 5 0 1 1 6 0a3.5 3.5 0 0 0 -1 3a2 2 0 0 1 -4 0a3.5 3.5 0 0 0 -1 -3"/>' +
  '<path d="M9.7 17l4.6 0"/>'
const BULB_SVG =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' +
  BULB_PATHS +
  "</svg>"

function esc(s: string) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
}
function nowStamp() {
  const d = new Date()
  const h = d.getHours()
  const m = d.getMinutes()
  const ap = h < 12 ? "am" : "pm"
  const h12 = h % 12 || 12
  return DAYS[d.getDay()] + " " + h12 + ":" + (m < 10 ? "0" : "") + m + ap
}

/* A LINK THE AGENT HANDS YOU, INSIDE THE BUBBLE (Bal, 2026-09-08).
   Not a widget under it: what is being handed over is part of what was just
   said — "click this meeting link:" and then the link — so it belongs inside
   the same border, and a widget below reads as a separate offer.

   It is its own block rather than words in a sentence because a URL is not
   prose: inline, a long one wraps mid-address and takes the sentence with it.
   The copy reveal only ever rewrites <p> elements (see toLines / reflowBubble),
   so an <a> sibling passes through both untouched and simply builds in after
   the last line. */
export type BubbleLink = {
  href: string
  /** what the link READS as; usually the address with its scheme stripped */
  label: string
  /** an optional house glyph in front of it, saying what the link opens */
  icon?: IconName
}

function linkHTML(link: BubbleLink) {
  const drawing = link.icon ? iconMarkup(link.icon) : null
  const glyph = drawing
    ? '<svg class="bp-bubble__linkico" viewBox="' + drawing.viewBox + '" fill="none" stroke="currentColor" ' +
      'stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      drawing.html +
      "</svg>"
    : ""
  return (
    '<a class="bp-bubble__link" href="' +
    esc(link.href) +
    '" target="_blank" rel="noreferrer">' +
    glyph +
    "<span>" +
    esc(link.label) +
    "</span></a>"
  )
}

/** somebody other than the conversation's agent speaking ONE row: their name,
 *  their role under it, their picture beside it */
export type Speaker = { name: string; role?: string; avatar: string }

export type ConvoOptions = {
  avatar: string
  name?: string
  role?: string
  /** the user's avatar as HTML (a drawing); the guest (guest-avatar.tsx) when omitted */
  userAvatar?: string
  userName?: string
  /** "bulb" (glyph, the product look) or "dots" (the guaranteed fallback contract) */
  thinking?: "bulb" | "dots"
  /** THE MARKS TO CYCLE THROUGH, one per thinking turn, in this order and
   *  round again (think-marks.ts THINK_CYCLE; Bal, 2026-10-15: "it only
   *  shows one at a time, but it doesn't show the same one back to back").
   *  A turn that names its own mark keeps it. None = the bulb every turn. */
  thinkingCycle?: ThinkMark[]
  /** mount a richer thinking indicator into the mark's slot and return a
   *  cleanup. It is handed the MARK this turn asked for (see think-marks.ts) —
   *  the bulb by default, the pinging or writing doodle when a turn says so —
   *  because every one of them is a Lottie and the engine must stay decoupled
   *  from any Lottie dependency; the React layer owns that. When given (and
   *  thinking:"bulb") it replaces the static glyph. */
  mountBulb?: (container: HTMLElement, mark: ThinkMark) => (() => void) | void
  /** ★ HOW LONG THE THINKING BEAT RUNS, END TO END (ms), for a standard
   *  one-loop `think()`: from the thinking bubble appearing to the reply
   *  morphing into it. Omit and the agent keeps the engine's own cadence, which
   *  is the bulb's 1.5s reveal + one 1s loop + the 460ms settle = ~3s.
   *
   *  It exists because that is a property of the AGENT and not of the engine
   *  (Bal, 2026-08-31: the Fit Check's beat "goes for three seconds, let's make
   *  that animation two seconds instead"). A conversation that is asking six
   *  questions in a row cannot afford the same pause as one that answers a
   *  question every few minutes, and the alternative — passing an override at
   *  every `think()` call in the script — states the same cadence four times and
   *  drifts the first time somebody adds a fifth.
   *
   *  A multi-loop think still runs longer: the extra loops are added on top, so
   *  a `{ loops: 2 }` turn stays the longer beat it was written to be.
   *
   *  FLOORED AT THE BULB'S OWN REVEAL. The mark builds itself in over 1.5s and
   *  a beat shorter than that would cut it mid-draw, so anything under
   *  ~2s of budget is clamped rather than honoured. */
  thinkMs?: number
  /** false lets a host drive scrolling itself (the engine's follow loop is disabled) */
  scroll?: boolean
}

type Row = {
  row: HTMLElement
  bubble: HTMLElement
  content: HTMLElement
  avatar: HTMLElement | null
  who: HTMLElement | null
  time: HTMLElement | null
}

export type ConvoApi = ReturnType<typeof createConvo>

export function createConvo(chatEl: HTMLElement, opts: ConvoOptions) {
  const reduceMotion = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches)
  let AVATAR = opts.avatar
  const NAME = opts.name || "Agent"
  const ROLE = opts.role || ""
  const YOU = opts.userName || "You"
  /* the user's turn wears their drawing, or the house placeholder: the
     guest, facing left at the agent (guest-avatar.tsx; it was "ME" initials
     until 2026-10-13) */
  const USER_AVATAR = '<span class="bp-msg__avatar bp-msg__avatar--drawn">' + (opts.userAvatar ?? guestAvatarHTML("left")) + "</span>"
  const THINK: "bulb" | "dots" = opts.thinking || "bulb"
  /* the cycle's place: the next mark each thinking turn takes */
  let cycleAt = 0
  const nextMark = (): ThinkMark => {
    const cycle = opts.thinkingCycle
    if (THINK === "dots") return "dots"
    if (!cycle || !cycle.length) return "bulb"
    const m = cycle[cycleAt % cycle.length]
    cycleAt++
    return m
  }
  const manageScroll = opts.scroll !== false
  let lastContent: HTMLElement | null = null

  /* ---- staggered build-out sequencer (avatar -> name -> time -> bubble) ---- */
  const SEQ = { t: 0, last: -1, stagger: 80 }
  function seqSlot() {
    const now = performance.now()
    if (SEQ.last < 0 || now - SEQ.last > 50) SEQ.t = 0
    SEQ.last = now
    return SEQ.t
  }
  function applyIn(el: HTMLElement | null, delay: number, origin?: string) {
    if (!el) return
    el.style.animationDelay = Math.round(delay) + "ms"
    if (origin) el.style.transformOrigin = origin
    el.classList.remove("bp-anim-in")
    void el.offsetWidth
    el.classList.add("bp-anim-in")
  }
  function seqIn(el: HTMLElement | null, origin?: string) {
    if (!el) return
    const d = seqSlot()
    applyIn(el, d, origin)
    SEQ.t = d + SEQ.stagger
  }
  function seqInGroup(els: ArrayLike<Element>, origin?: string) {
    const arr = Array.prototype.slice.call(els).filter(Boolean) as HTMLElement[]
    if (!arr.length) return
    const d = seqSlot()
    arr.forEach((el) => applyIn(el, d, origin))
    SEQ.t = d + SEQ.stagger
  }
  function applyRise(el: HTMLElement | null, delay: number) {
    if (!el) return
    el.style.animationDelay = Math.round(delay) + "ms"
    el.classList.remove("bp-anim-rise")
    void el.offsetWidth
    el.classList.add("bp-anim-rise")
  }
  function seqRise(el: HTMLElement | null) {
    if (!el) return
    const d = seqSlot()
    applyRise(el, d)
    SEQ.t = d + SEQ.stagger
  }
  function seqRiseGroup(els: ArrayLike<Element>) {
    ;(Array.prototype.slice.call(els).filter(Boolean) as HTMLElement[]).forEach(seqRise)
  }

  /* ---- line-by-line copy reveal ---- */
  function splitLines(p: HTMLElement) {
    const node = p.firstChild
    if (!node || node.nodeType !== 3) return [p.textContent || ""]
    const text = node.textContent || ""
    // a bubble that is not really laid out yet (the panel collapsed or still
    // opening, a near-zero column) wraps at every character: the "split" would
    // be one span per glyph. Reveal such a paragraph whole instead.
    if (p.getBoundingClientRect().width < 80) return [text]
    const range = document.createRange()
    const lines: string[] = []
    let start = 0
    let prevTop: number | null = null
    for (let i = 1; i <= text.length; i++) {
      range.setStart(node, i - 1)
      range.setEnd(node, i)
      const top = range.getBoundingClientRect().top
      if (prevTop === null) prevTop = top
      else if (top > prevTop + 1) {
        lines.push(text.slice(start, i - 1))
        start = i - 1
        prevTop = top
      }
    }
    lines.push(text.slice(start))
    // a degenerate measure (every couple of characters "wrapping") means the
    // geometry was not trustworthy: keep the paragraph whole
    if (lines.length > 1 && text.length / lines.length < 8) return [text]
    return lines.map((s) => s.replace(/^ +/, ""))
  }
  function toLines(bubble: HTMLElement) {
    Array.prototype.forEach.call(bubble.querySelectorAll("p"), (p: HTMLElement) => {
      const orig = p.textContent || ""
      const lines = splitLines(p)
      // keep the EXACT original copy on the node: the reflow after the reveal
      // restores it verbatim (a join can never reconstruct trimmed spaces)
      p.setAttribute("data-txt", orig)
      p.innerHTML = lines
        .map((ln) => '<span class="bp-line"><span class="bp-line__in">' + esc(ln) + "</span></span>")
        .join("")
    })
    return bubble.querySelectorAll(".bp-line__in")
  }
  // collapse the per-visual-line spans back into flowing text so the bubble
  // RE-WRAPS when its column resizes (the nowrap split is only for the reveal).
  function reflowBubble(bubble: HTMLElement | null) {
    if (!bubble) return
    Array.prototype.forEach.call(bubble.querySelectorAll("p"), (p: HTMLElement) => {
      const lines = p.querySelectorAll(".bp-line__in")
      if (!lines.length) return
      const orig = p.getAttribute("data-txt")
      p.textContent = orig != null ? orig : Array.prototype.map.call(lines, (s: HTMLElement) => s.textContent).join(" ")
      p.removeAttribute("data-txt")
    })
  }
  function seqLines(inners: ArrayLike<Element>) {
    const arr = Array.prototype.slice.call(inners) as HTMLElement[]
    if (!arr.length) return
    const bubble = (arr[0].closest ? arr[0].closest(".bp-bubble") : null) as HTMLElement | null
    if (reduceMotion) {
      reflowBubble(bubble)
      return
    }
    const last = arr[arr.length - 1]
    arr.forEach((inner) => {
      const d = seqSlot()
      inner.style.animationDelay = Math.round(d) + "ms"
      inner.classList.remove("bp-anim-line")
      void inner.offsetWidth
      inner.classList.add("bp-anim-line")
      SEQ.t = d + SEQ.stagger
      inner.addEventListener("animationend", function onEnd() {
        if (inner.parentNode) (inner.parentNode as HTMLElement).style.overflow = "visible"
        inner.removeEventListener("animationend", onEnd)
      })
    })
    last.addEventListener("animationend", function onLast() {
      last.removeEventListener("animationend", onLast)
      reflowBubble(bubble)
    })
  }

  /* ---- cascade a message's atomic parts ---- */
  function enterMsg(r: Partial<Row>, isUser: boolean) {
    const head = isUser ? [r.avatar, r.time, r.who] : [r.avatar, r.who, r.time]
    head.forEach((el) => seqIn(el as HTMLElement))
    const corner = isUser ? "top right" : "top left"
    const bubble = r.bubble as HTMLElement
    const isText = !!bubble.querySelector("p")
    const inners = isText ? toLines(bubble) : null
    seqIn(bubble, corner)
    if (isText && inners) seqLines(inners)
    else seqInGroup(bubble.children, corner)
  }

  /* ---- expand the SAME bubble from thinking size to reply size ---- */
  function morphBubble(b: HTMLElement, r0: DOMRect, r1: DOMRect) {
    if (reduceMotion) return
    const ease = "var(--bp-ease-back, cubic-bezier(.68,-0.6,.32,1.6))"
    b.style.boxSizing = "border-box"
    b.style.overflow = "hidden"
    b.style.width = r0.width + "px"
    b.style.height = r0.height + "px"
    void b.offsetWidth
    b.style.transition = "width .3s " + ease + ", height .3s " + ease
    b.style.width = r1.width + "px"
    b.style.height = r1.height + "px"
    b.addEventListener("transitionend", function te(e) {
      if (e.propertyName !== "height") return
      b.style.transition = ""
      b.style.width = ""
      b.style.height = ""
      b.style.overflow = ""
      b.style.boxSizing = ""
      b.removeEventListener("transitionend", te)
    })
  }

  /* ---- the thinking indicator (bulb Lottie / glyph, dots fallback) + a timed resolve.
     The bulb Lottie REVEALS first (its 1.5s intro) and then runs `loops` full
     cycles (1s each) before the reply may take over: the mark always builds in
     and completes at least one loop, never cut mid-reveal. The dots keep the
     quick cadence. ---- */
  const BULB_INTRO_MS = 1500
  const BULB_LOOP_MS = 1000
  /** the default hold after the mark's last loop before the reply takes over */
  const SETTLE_MS = 460
  /** `markMs` (when the agent sets `thinkMs`) replaces the loop arithmetic for
   *  the mark itself: the caller has already taken the settle out of the budget
   *  and added whatever the extra loops are worth. */
  function mountThink(slot: HTMLElement, loops: number, onDone: () => void, markMs?: number, mark?: ThinkMark) {
    let cleanupBulb: (() => void) | void
    /* THE MARK THIS TURN ASKED FOR wins over the agent's default one, and it is
       always a Lottie — the host's `mountBulb` is handed the name and mounts the
       right artwork (see think-marks.ts). The inline SVG below is what a host
       that supplies no mounter falls back to. */
    const dots = mark === "dots" || (!mark && THINK === "dots")
    if (dots) {
      slot.innerHTML = '<span class="bp-dots"><i></i><i></i><i></i></span>'
    } else if (opts.mountBulb) {
      slot.innerHTML = ""
      cleanupBulb = opts.mountBulb(slot, mark ?? "bulb")
    } else {
      slot.innerHTML = BULB_SVG
    }
    const wait =
      markMs != null
        ? markMs
        : dots
          ? Math.max(1, loops) * 700 + 500
          : BULB_INTRO_MS + Math.max(1, loops) * BULB_LOOP_MS + 60
    const t = window.setTimeout(onDone, wait)
    return {
      destroy() {
        clearTimeout(t)
        if (cleanupBulb) cleanupBulb()
      },
    }
  }

  /* ---- keep the newest content in view (stick to bottom) ---- */
  let stick = true
  let followUntil = 0
  let hardUntil = 0
  let followRaf = 0
  function atBottom(px?: number) {
    return chatEl.scrollHeight - chatEl.clientHeight - chatEl.scrollTop <= (px || 24)
  }
  function stepToward(cur: number, tgt: number, k: number, cap: number) {
    const d = (tgt - cur) * k
    return d > cap ? cap : d < -cap ? -cap : d
  }
  // the follow loop: the thread SLIDES to the bottom, never jumps. Every step
  // eases toward the bottom (a share of the distance, capped per frame); a
  // "pinned" window (a bubble growing into its reply) follows with a stronger
  // gain, and the loop keeps running past its window until it has settled, so
  // content that grew late is still caught up smoothly. Reduced motion snaps.
  function followTick(ts: number) {
    const max = chatEl.scrollHeight - chatEl.clientHeight
    const done = ts >= followUntil
    if (stick && max > 0) {
      const pinned = ts < hardUntil
      chatEl.scrollTop = reduceMotion ? max : chatEl.scrollTop + stepToward(chatEl.scrollTop, max, pinned ? 0.42 : 0.3, pinned ? 160 : 90)
    }
    const settled = !stick || max <= 0 || Math.abs(max - chatEl.scrollTop) < 0.75 || reduceMotion
    if (!done || (!settled && ts < followUntil + 2500)) followRaf = requestAnimationFrame(followTick)
    else followRaf = 0
  }
  function scrollDown(ms?: number) {
    if (!manageScroll) return
    followUntil = performance.now() + (ms || 600)
    if (!followRaf) followRaf = requestAnimationFrame(followTick)
  }
  function pinBottom(ms?: number) {
    if (!manageScroll) return
    hardUntil = performance.now() + (ms || 900)
    scrollDown(ms || 900)
  }
  /* ---- host-driven scroll to a point in the thread (a message's top, a search
     hit): the thread eases there and STOPS following the bottom, exactly as if
     the reader had scrolled up; resume() hands the follow back. ---- */
  let toRaf = 0
  function scrollTo(top: number, ms?: number) {
    if (!manageScroll) return
    stick = false
    if (toRaf) cancelAnimationFrame(toRaf)
    const from = chatEl.scrollTop
    /* not pre-clamped: content still growing (a widget expanding) can carry
       the target; the browser clamps each assignment to the live max */
    const tgt = Math.max(0, top)
    if (reduceMotion || ms === 0) {
      chatEl.scrollTop = tgt
      return
    }
    const dur = ms || 420
    const t0 = performance.now()
    const tick = (ts: number) => {
      const k = Math.min(1, (ts - t0) / dur)
      const e = 1 - Math.pow(1 - k, 3)
      chatEl.scrollTop = from + (tgt - from) * e
      toRaf = k < 1 ? requestAnimationFrame(tick) : 0
    }
    toRaf = requestAnimationFrame(tick)
  }
  function resume() {
    if (toRaf) cancelAnimationFrame(toRaf)
    toRaf = 0
    stick = true
  }
  const onWheel = (e: WheelEvent) => {
    if (e.deltaY < 0) stick = false
    else if (atBottom(4)) stick = true
  }
  const onTouchMove = () => {
    if (!atBottom(4)) stick = false
  }
  const onTouchEnd = () => {
    if (atBottom(24)) stick = true
  }
  if (manageScroll) {
    chatEl.addEventListener("wheel", onWheel, { passive: true })
    chatEl.addEventListener("touchmove", onTouchMove, { passive: true })
    chatEl.addEventListener("touchend", onTouchEnd, { passive: true })
  }

  /* ---- rows ---- */
  function headHTML(name: string, role: string) {
    return (
      '<div class="bp-msg__head"><span class="bp-msg__who"><span class="bp-msg__name">' +
      esc(name) +
      "</span>" +
      (role ? '<span class="bp-msg__role">' + esc(role) + "</span>" : "") +
      '</span><span class="bp-msg__time">' +
      nowStamp() +
      "</span></div>"
    )
  }
  /* WHO SAYS A ROW. The conversation has one agent (opts), and that is who
     every row belongs to unless the caller says otherwise for THIS row: the
     [client] desk's first reply is the AI assistant's auto-acknowledgement and
     the next is the person who picked up (2026-10-07). Two speakers, one
     thread, no second engine. */
  function agentRow(who?: Speaker): Row {
    const row = document.createElement("div")
    row.className = "bp-msg"
    row.innerHTML =
      '<span class="bp-fig-avatar"><img src="' +
      (who?.avatar ?? AVATAR) +
      '" alt=""></span><div class="bp-msg__content">' +
      headHTML(who?.name ?? NAME, who ? (who.role ?? "") : ROLE) +
      '<div class="bp-bubble"></div></div>'
    chatEl.appendChild(row)
    const content = row.querySelector(".bp-msg__content") as HTMLElement
    lastContent = content
    return {
      row,
      bubble: row.querySelector(".bp-bubble") as HTMLElement,
      content,
      avatar: row.querySelector(".bp-fig-avatar"),
      who: row.querySelector(".bp-msg__who"),
      time: row.querySelector(".bp-msg__time"),
    }
  }
  function user(text: string, attachments?: { title: string; accent?: string }[]) {
    stick = true
    const hasText = !!(text && text.trim())
    const atts = attachments || []
    const row = document.createElement("div")
    row.className = "bp-msg bp-msg--user"
    const bubbleHTML = hasText ? '<div class="bp-bubble bp-bubble--user"><p>' + esc(text) + "</p></div>" : ""
    // the chip glyph: the paperclip (attach), or a pencil where the host frames
    // attaching as editing-through-chat (opts.attachIcon, e.g. [client])
    const clipPaths =
      opts.attachIcon === "pencil"
        ? '<path d="M4 20h4l10.5 -10.5a2.828 2.828 0 1 0 -4 -4l-10.5 10.5v4"/><path d="M13.5 6.5l4 4"/>'
        : '<path d="M15 7l-6.5 6.5a1.5 1.5 0 0 0 3 3l6.5 -6.5a3 3 0 0 0 -6 -6l-6.5 6.5a4.5 4.5 0 0 0 9 9l6.5 -6.5"/>'
    const clip =
      '<span class="bp-attach__clip"><svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' + clipPaths + "</svg></span>"
    const attHTML = atts.length
      ? '<div class="bp-attachrow">' +
        atts
          .map(
            (a) =>
              '<span class="bp-attach">' +
              clip +
              (a.accent ? '<span class="bp-attach__accent">' + esc(a.accent) + "</span>" : "") +
              '<span class="bp-attach__title">' +
              esc(a.title) +
              "</span></span>"
          )
          .join("") +
        "</div>"
      : ""
    row.innerHTML =
      USER_AVATAR +
      '<div class="bp-msg__content">' +
      headHTML(YOU, "") +
      bubbleHTML +
      attHTML +
      "</div>"
    chatEl.appendChild(row)
    const bubbleEl = row.querySelector(".bp-bubble") as HTMLElement | null
    const attRowEl = row.querySelector(".bp-attachrow") as HTMLElement | null
    // enterMsg needs an element to build in; use the text bubble, else the chip row
    enterMsg(
      {
        bubble: (bubbleEl || attRowEl) as HTMLElement,
        avatar: row.querySelector(".bp-msg__avatar"),
        who: row.querySelector(".bp-msg__who"),
        time: row.querySelector(".bp-msg__time"),
      },
      true
    )
    // if BOTH text + attachments, rise the chip row in just after the bubble
    if (bubbleEl && attRowEl) {
      attRowEl.style.animationDelay = "110ms"
      attRowEl.classList.add("bp-anim-rise")
    }
    scrollDown()
  }
  function say(paras: string | string[], link?: BubbleLink, who?: Speaker) {
    if (typeof paras === "string") paras = [paras]
    const r = agentRow(who)
    r.bubble.innerHTML = paras.map((p) => "<p>" + esc(p) + "</p>").join("")
    if (link) r.bubble.insertAdjacentHTML("beforeend", linkHTML(link))
    enterMsg(r, false)
    scrollDown()
    return r
  }

  /* ---- think, then expand the SAME bubble into the reply ----
     The elapsed divider LEADS: it builds in first with a present-tense ticking
     counter ("Thinking for 1s"), the thinking mark builds in below it, and once
     the reply is ready the label flips to past tense ("Thought for Ns") while the
     same bubble morphs into the answer. Resolves once the reply DOM + line reveal
     have started, so a scripted flow can chain the next turn as one wave. */
  function thinkSay(
    /* ★ OR A PROMISE OF THEM (2026-09-18): a reply that is still being FETCHED.
       The thinking bubble goes up at once and keeps thinking (the mark loops,
       the elapsed counter keeps ticking) until the words arrive, so a live
       answer never leaves the thread silent while the request is out. The beat
       is a floor, not a wait on top: a reply that lands inside it morphs in on
       the usual cadence. The promise must not reject; a host that can fail
       resolves to its own fallback copy. */
    paras: string | string[] | Promise<string | string[]>,
    o?: {
      loops?: number
      settle?: number
      chain?: boolean
      mark?: ThinkMark
      label?: string
      ms?: number
      /** a link handed over INSIDE the bubble, under the copy (see BubbleLink) */
      link?: BubbleLink
      /** this turn is somebody else's (see `say`): their face and name on the row */
      who?: Speaker
    }
  ) {
    o = o || {}
    const ready = Promise.resolve(paras).then((p) => (typeof p === "string" ? [p] : p))
    const start = Date.now()
    /* WHO IS MAKING YOU WAIT, said for this turn only (think-marks.ts). The
       label and the elapsed divider's two verbs travel WITH the drawing: a
       radar over the word "Thinking" would be the mark saying one thing and the
       sentence beside it another. */
    const mark = o.mark ?? nextMark()
    const spec = THINK_MARKS[mark]
    const [nowVerb, pastVerb] = spec.verb
    const waitLbl = o.label ?? spec.label

    /* ★ `chain`: THE AGENT IS STILL TALKING, so there is nothing to divide.
       The elapsed rule measures the gap between a person saying something and
       the agent answering; between two of the agent's OWN turns it is a
       stopwatch on a monologue. Chained, the divider is not emitted at all —
       and that alone is the whole feature, because chat.css already threads two
       ADJACENT agent rows with a dashed line down the avatar column. The rule
       could never fire while a divider sat between them and broke sibling
       adjacency. (Bal, 2026-08-30.)

       It is the HOST's call, not a guess from the DOM: an answer widget resolves
       without ever writing a user row (`ask(..., { echo: false })`), so "was
       there a user turn since" is not the same question as "did the person do
       something", and only the script knows. */
    const chained = !!o.chain
    let lbl: HTMLElement | null = null
    if (!chained) {
      const div = document.createElement("div")
      div.className = "bp-chat__elapsed bp-elapsed"
      div.innerHTML =
        '<span class="bp-elapsed__line"></span><span class="bp-elapsed__txt">' +
        nowVerb +
        ' for 1s</span><span class="bp-elapsed__line"></span>'
      chatEl.appendChild(div)
      lbl = div.querySelector(".bp-elapsed__txt") as HTMLElement
      if (reduceMotion) div.classList.add("is-build")
      else requestAnimationFrame(() => div.classList.add("is-build"))
    }
    scrollDown()

    const r = agentRow(o.who)
    r.bubble.className = "bp-bubble bp-bubble--thinking"
    r.bubble.innerHTML =
      '<span class="bp-thinking__bulb bp-thinking__bulb--pulse" data-bulb></span><span class="bp-thinklbl">' +
      esc(waitLbl) +
      "</span>"
    const revealAgent = () => {
      r.row.style.visibility = ""
      enterMsg(r, false)
      scrollDown()
    }
    if (reduceMotion) revealAgent()
    else {
      r.row.style.visibility = "hidden"
      setTimeout(revealAgent, 240)
    }

    const tick = window.setInterval(() => {
      if (!lbl || !lbl.isConnected) {
        clearInterval(tick)
        return
      }
      lbl.textContent = nowVerb + " for " + Math.max(1, Math.round((Date.now() - start) / 1000)) + "s"
    }, 1000)

    /* THE AGENT'S OWN CADENCE, if it set one. `thinkMs` is the whole beat for a
       one-loop think, so the settle comes out of it here and the extra loops of
       a longer turn go back on — leaving the mark's own run, which is all
       mountThink is timing. The floor keeps the bulb's 1.5s reveal intact. */
    const loops = o.loops || 1
    const settle = o.settle ?? SETTLE_MS
    /* `ms` is THIS TURN's whole beat, and it wins over the agent's `thinkMs`:
       a script that says "page someone for three seconds" is describing one
       moment, not re-tuning the agent. Every mark is a doodle that draws itself
       in over ~1.5s, so they all share the bulb's floor. */
    const budget = o.ms ?? opts.thinkMs
    const markMs =
      budget != null
        ? Math.max(BULB_INTRO_MS + 40, budget - settle + (loops - 1) * BULB_LOOP_MS)
        : undefined

    return new Promise<Row>((resolve) => {
      const ctrl = mountThink(r.bubble.querySelector("[data-bulb]") as HTMLElement, loops, () => void ready.then((parasArr) => {
        clearInterval(tick)
        const secs = Math.max(1, Math.round((Date.now() - start) / 1000))
        if (lbl) lbl.textContent = nowVerb + " for " + secs + "s"
        const finish = () => {
          ctrl.destroy()
          if (!r.bubble.isConnected) {
            resolve(r)
            return
          }
          pinBottom(1100)
          if (lbl) lbl.textContent = pastVerb + " for " + secs + "s"
          const b = r.bubble
          const r0 = b.getBoundingClientRect()
          b.className = "bp-bubble"
          b.innerHTML = parasArr.map((p) => "<p>" + esc(p) + "</p>").join("")
          /* the link goes in BEFORE the measure, or the bubble morphs to a
             height that does not include it and then jumps */
          if (o.link) b.insertAdjacentHTML("beforeend", linkHTML(o.link))
          const inners = toLines(b)
          const r1 = b.getBoundingClientRect()
          morphBubble(b, r0, r1)
          seqLines(inners)
          // ...and it rises in after the last line, continuing the same cascade
          if (o.link) seqRise(b.querySelector(".bp-bubble__link"))
          pinBottom(1100)
          resolve(r)
        }
        /* `settle`: the hold after the last loop before the reply takes over
           (default `SETTLE_MS`; 0 = the reply morphs in the moment the loop lands) */
        if (reduceMotion) finish()
        else setTimeout(finish, settle)
      }), markMs, mark)
    })
  }

  /* ---- attach an answer widget (a host-portaled React node) under the last bubble ----
     The node rises in as a unit; once answered the host adds `is-done` and echoes
     the pick with user(). */
  function mountUnderLast(node: HTMLElement) {
    if (!lastContent) return null
    lastContent.appendChild(node)
    seqRise(node)
    scrollDown()
    return node
  }

  /* ---- mount a host-rendered block at the END of the thread itself (no agent
     row required) — a lead-in widget like the portal's intake recap ---- */
  function mountBlock(node: HTMLElement) {
    chatEl.appendChild(node)
    seqRise(node)
    scrollDown()
    return node
  }

  const api = {
    user,
    say,
    thinkSay,
    mountUnderLast,
    mountBlock,
    scrollDown,
    pinBottom,
    scrollTo,
    resume,
    get lastContent() {
      return lastContent
    },
    /** swap the agent's avatar art in place: rows already in the thread AND
     *  every row from here on (the thread survives; nothing replays) */
    setAvatar(src: string) {
      if (src === AVATAR) return
      AVATAR = src
      chatEl.querySelectorAll<HTMLImageElement>(".bp-fig-avatar img").forEach((img) => {
        img.src = src
      })
    },
    clear() {
      chatEl.innerHTML = ""
      lastContent = null
      stick = true
    },
    /** A THREAD PUT BACK LIVE (conversation.tsx unpark, 2026-10-16): the
     *  host has re-attached the rows it took out; `last` is the bubble
     *  content the next answer widget mounts under, as it was */
    adopt(last: HTMLElement | null) {
      lastContent = last
      stick = true
    },
    destroy() {
      if (followRaf) cancelAnimationFrame(followRaf)
      if (toRaf) cancelAnimationFrame(toRaf)
      if (manageScroll) {
        chatEl.removeEventListener("wheel", onWheel)
        chatEl.removeEventListener("touchmove", onTouchMove)
        chatEl.removeEventListener("touchend", onTouchEnd)
      }
    },
  }
  return api
}

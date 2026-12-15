/* ============================================================
   The Onboarding Loop System — launcher-engine.ts
   The launcher MORPH state machine, ported from the starter-layout
   slice (the source of truth). Framework-agnostic on purpose, the same
   split as convo-engine.ts: React renders the six blocks (with real DS
   components inside) as ONE fixed card + a persistent floating agent
   PNG; this engine owns the one thing React can't express — the
   imperative FLIP geometry (measure a state's target rect, then ease
   left/top/width/height/border-radius on the SAME element so it reads
   as one movement) plus the staggered build-in / reverse-build-out of
   each state's parts, the modal blur backdrop, the coach-mark spotlight
   (dim + masked blur with a squircle cutout), the notif/coach dismiss
   rings, and the saving progress fill.

   Foundational build-out/in law: one element, one motion. Every part
   builds in staggered (bp-anim-rise) and reverse-builds out quicker
   (bp-anim-out) around a --bp-ease-back geometry move; coach opens in
   two distinct beats (travel+collapse to the avatar disc, then expand).
   Reduced motion collapses every morph to an instant state swap.

   The engine drives whatever [data-seq] elements it finds inside the
   active block (agnostic to their markup), and reads/writes text on the
   notif/coach slots by class — so the React tree stays declarative.
   ============================================================ */

export type LauncherState = "default" | "input" | "modal" | "saving" | "notif" | "coach"
/** the toast's tones: the full green band (something worked), the plain card
 *  (a reversible act), a light orange wash (something put away, 2026-10-21) */
export type NotifTone = "positive" | "neutral" | "warning"

export type CoachCfg = {
  el: HTMLElement
  /** where the tip sits: "left" = to the target's right, "top" = below it,
   *  "bottom" = above it (a target at the foot of the window, 2026-10-12) */
  side: "left" | "top" | "bottom"
  title: string
  desc: string
  /** internal: set true once it has fully opened (fires once per target) */
  seen?: boolean
  /** a WALKTHROUGH step: the tooltip holds (no auto-dismiss ring, no close
   *  button) and shows pagination dots + a Next button; `onNext` runs on
   *  Next (typically showing the next step's cfg via showCoach, or dismissing).
   *
   *  `action: true` makes it a DO-IT step: there is no Next button, and the
   *  spotlit target stays clickable through the overlay (the rest of the page
   *  is still locked). The step advances when the visitor performs the real
   *  act the tooltip describes — clicking a star, the pin, the paperclip — so
   *  the host calls showCoach / dismissCoach from that element's own handler.
   *  The dots still render, so the visitor knows they are in a tour. */
  step?: {
    index: number
    total: number
    nextLabel?: string
    onNext: () => void
    prevLabel?: string
    onPrev?: () => void
    /** A WAY OUT OF THE WHOLE TOUR (2026-10-21): a quiet Skip beside Next
     *  (and on a DO-IT step, on its own), which runs this. The map app's
     *  tour for somebody sent a map wears it (Bal: "a little onboarding
     *  sequence ... that they can skip if they want"). */
    skipLabel?: string
    onSkip?: () => void
    /** the spotlit target stays clickable (as on a DO-IT step) while the
     *  footer keeps its button: a tip that points at a card and says "click
     *  one", where either the click or Got It ends it (2026-10-21) */
    clickThrough?: boolean
    action?: boolean
    /** DO-IT steps only: how long to wait for the real act before revealing a
     *  way out. Defaults to ESCAPE_MS; `onNext` is what the button then runs, so
     *  it has to actually advance (never a no-op on an action step). */
    escapeAfterMs?: number
    escapeLabel?: string
    /** DO-IT steps only: `false` = NEVER grow a button. The tooltip names one
     *  act and the spotlit control performs it; a Skip / Got It beside it is a
     *  second answer to the question and visitors press it instead of doing the
     *  thing (Bal, 2026-08-27). Escape still lets anyone out — see onDocKey —
     *  so a step with no button is still not a trap. */
    escape?: boolean
  }
}

/** what the walkthrough footer shows for the active step (mirrored to React) */
export type CoachStepView = { index: number; total: number; nextLabel?: string; prevLabel?: string; hasPrev: boolean; skipLabel?: string; hasSkip: boolean; action?: boolean }

export type LauncherOptions = {
  /** the content region the pill docks to (bottom-centre) */
  dockEl: HTMLElement
  /** the region the modal/saving centres on + the blur covers (defaults to dockEl) */
  regionEl?: HTMLElement
  /** the surface that scrolls under a fixed launcher (re-docks on its scroll) */
  scrollEl?: HTMLElement
  coaches?: CoachCfg[]
  /** the active walkthrough step changed (null = no step footer): the host
   *  renders the footer (dots + Previous / Next) before the block is measured */
  onCoachStep?: (step: CoachStepView | null) => void
  onNewChat?: (text: string) => void
  /** WHERE A SEND TAKES THE CARD (default "default"). By default the composer
   *  drops back into its pill and the host takes the text somewhere else (the
   *  demo opens its chat column). "modal" morphs the composer STRAIGHT UP into
   *  the modal instead, one move rather than a fall into the dock and a second
   *  rise out of it: the OnboardingLoop dock, whose modal is the conversation
   *  itself (2026-09-18). `onNewChat` fires once the modal block is showing, so
   *  whatever the host adds to it is on screen, not in a hidden block. */
  sendTo?: "default" | "modal"
  onSaveDashboard?: (name: string) => void
  /** the agent is busy on a long build: the resting pill is NOT an entry point
   *  (hover / click / cmdK leave it in default until the work is done) */
  isBusy?: () => boolean
  /** what the resting pill opens INTO (default "input", the composer).
   *
   *  "modal" is for a launcher whose whole job is one question: hover no longer
   *  morphs it to a composer, and click / cmdK float it straight up into the
   *  modal instead.
   *
   *  "link" is a pill that GOES somewhere — it has nothing to open at all. It
   *  never morphs: hover leaves it resting, and a click anywhere on it calls
   *  `onEntry`. The OnboardingLoop marketing dock ran this until 2026-09-18,
   *  when it became the composer (see `sendTo`). A click
   *  that lands on a real link inside the pill is left alone, so the anchor's
   *  own navigation (and its middle-click, its ⌘-click, its context menu) still
   *  works — the pill body is a convenience target, not a replacement for it. */
  entry?: "input" | "modal" | "link"
  /** what a click on an `entry: "link"` pill does. Ignored in the other modes. */
  onEntry?: () => void
  onState?: (s: LauncherState) => void
  /** SEARCH capability (opt-in): fired on every composer keystroke with the live
   *  value. When omitted the composer behaves exactly as the agent composer. */
  onQuery?: (value: string) => void
  /** SEARCH: move the host's result highlight (ArrowDown = +1 / ArrowUp = -1). Only
   *  wired when provided, so a plain composer keeps native arrow-key caret motion. */
  onNav?: (dir: 1 | -1) => void
  /** SEARCH: commit the highlighted result on Enter. Return true if the host fully
   *  handled it (the engine then skips its default submit / onNewChat). */
  onCommit?: () => boolean
}

export type LauncherApi = ReturnType<typeof createLauncher>

/* how wide a pop-up modal READS, as a fraction of the width its host asks for.
   House default, applied to every demo (see the modal branch in geom). */
/* EVERY requested modal width is scaled by this — one place, so a house
   decision about how wide modals READ reaches every demo at once (Bal,
   2026-08-26: 20% narrower). Exported because a caller that has to land on an
   EXACT rendered width (the portal's trial checkout, which must come out the
   same width as the sign-up card showing the same block) can only do that by
   asking for the width that scales to it — and a hard-coded 700 in that caller
   would be a magic number nobody could trace back to here. */
export const MODAL_W_SCALE = 0.8
const MODAL_W_MIN = 316
const ARROW_GAP = 14
const COACH_PAD = 8
const COACH_DELAY = 350
/* how long a DO-IT step waits for the real click before it offers a way out */
const ESCAPE_MS = 15_000

/** How long the card takes to MORPH. `big` is any move in or out of the modal /
 *  saving / notif / coach states, `small` is default <-> input.
 *
 *  Exported because a host sometimes has to wait for the morph rather than for
 *  the state: `onState` reports the new state at the START of the move, so a
 *  host that swaps what the card is SHOWING on close would hard-cut the old
 *  content inside a card that is still the old size. The [client] dock waits
 *  this out before putting its Start message back (chrome.tsx). `morphTo`
 *  reads these, so the CSS transition and any host waiting on it cannot drift. */
export const MORPH_MS = { big: 420, small: 300 } as const
const VP_MARGIN = 10

export function createLauncher(root: HTMLElement, opts: LauncherOptions) {
  const reduceMotion = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches)
  const dockEl = opts.dockEl
  const regionEl = opts.regionEl || opts.dockEl
  const coaches = opts.coaches || []

  const avatar = root.querySelector<HTMLElement>(".launcher__av")
  const input = root.querySelector<HTMLTextAreaElement>(".launcher__input-field")
  const sendBtn = root.querySelector<HTMLButtonElement>(".launcher__send")
  // the saving bar is the shared <Progress> (components/product/progress.tsx);
  // these are its documented slots, driven here per frame rather than by React
  const saveFill = root.querySelector<HTMLElement>(".launcher__progress .bp-bar__fill")
  const savePct = root.querySelector<HTMLElement>(".launcher__progress [data-slot='progress-pct']")
  const saveLabel = root.querySelector<HTMLElement>(".launcher__progress [data-slot='progress-label'] > span")
  const savingProg = root.querySelector<HTMLElement>(".launcher__saving .launcher__progress")
  const notifTitleEl = root.querySelector<HTMLElement>(".notif__title")
  const notifDescEl = root.querySelector<HTMLElement>(".notif__desc")
  const notifActionEl = root.querySelector<HTMLButtonElement>(".notif__action")
  const coachTitleEl = root.querySelector<HTMLElement>(".coach__title")
  const coachDescEl = root.querySelector<HTMLElement>(".coach__desc")
  const coachFootEl = root.querySelector<HTMLElement>(".coach__foot")
  const coachCloseEl = root.querySelector<HTMLElement>(".launcher__coach .notif__close")

  // viewport overlays live on <body> so nothing clips them (the blur/dim are fixed)
  const backdrop = document.createElement("div")
  backdrop.className = "launcher-backdrop"
  const coachDim = document.createElement("div")
  coachDim.className = "coach-dim"
  coachDim.setAttribute("aria-hidden", "true")
  const coachBlur = document.createElement("div")
  coachBlur.className = "coach-blur"
  coachBlur.setAttribute("aria-hidden", "true")
  document.body.appendChild(coachBlur)
  document.body.appendChild(coachDim)
  document.body.appendChild(backdrop)

  let state: LauncherState = "default"
  let morphing = false
  /** an openModal() that arrived while a morph was running (see openModal) */
  let pendingModal = false
  let morphTok = 0
  let DEFAULT_W = 220
  let hovered = false
  let focused = false
  /* THE COMPOSER IS BEING HELD OPEN BY SOMETHING OUTSIDE THE CARD. A quick
     action's drop-up panel is PORTALED to <body>, so walking the cursor from the
     button up into the panel leaves the launcher — `hovered` goes false, the card
     collapses to its pill, and the panel is left anchored to a trigger that no
     longer exists (Base UI then parks it in the top-left corner). You could not
     pick a row at all (Bal, 2026-09-07). React sets this while such a panel is
     open; nothing else may. */
  let held = false
  let attachCount = 0 // staged card attachments in the composer (React owns the chips)
  let notifTimer = 0
  let coachSpotTimer = 0
  // the current notif's optional action (e.g. Undo); run by runNotifAction, cleared
  // whenever the notif leaves (auto-dismiss or close), so a stale action never fires.
  let pendingNotifAction: (() => void) | null = null
  let spotlightOn = false
  let savingTok = 0
  let pendingSaveName: string | null = null
  // an arbitrary completion hook run when the saving fill lands (pin / custom flows);
  // when set it supersedes the name-based onSaveDashboard callback
  let pendingComplete: (() => void) | null = null
  // a save flow that HOLDS at the end of the fill: the host takes over from
  // onComplete (a coach-mark between the bar and the toast) and shows the
  // notification itself when it's ready
  let pendingHold = false
  let activeCoach: CoachCfg | null = null
  let coachOn = false
  /* the side the coach is ACTUALLY drawn on. A tooltip asked for "left" (which
     seats the card to the RIGHT of its target) falls back to "top" (below the
     target) when there isn't room — otherwise a control near the right edge,
     like a dashboard's Share button, points at a card that is entirely off the
     viewport and the walkthrough traps the visitor (Bal, 2026-08-27). */
  let coachSide: "left" | "top" | "bottom" = "left"
  let coachHoverTimer = 0
  let coachEscapeTimer = 0

  function blockEl(s: LauncherState) {
    return root.querySelector<HTMLElement>(".launcher__" + s)
  }
  /* ★ THE ON-SCREEN KEYBOARD (Bal, 2026-09-18: on an iPhone "the keyboard pops
     up and covers the text field, so you can't see what you're typing"). The
     card is `position: fixed`, and a phone's keyboard does not shrink the box
     fixed things are laid out in: it slides up OVER it. So the composer, docked
     to the bottom of the screen, sat under the keyboard it had just opened, and
     the chat modal's follow-up field with it (only scrolling the page found
     them). The VISUAL viewport is the part of the screen still showing: above
     the keyboard, wherever the browser has panned to, in the same coordinates
     `fixed` uses. While a field in THIS card has focus, the card docks to the
     bottom of that band and a modal centres in it.

     Only then. A keyboard opened by a field elsewhere on the page must not lift
     the pill up over the field being typed in. The 16px floor that stops the
     page zooming in on the same tap lives in theme.css. */
  function typingBand(): { top: number; bottom: number } | null {
    const vv = window.visualViewport
    const a = document.activeElement
    if (!vv || !a || !root.contains(a)) return null
    // a Send blurs the composer only AFTER it starts the morph (see submit), and
    // by then the keyboard is on its way down: the field being left doesn't count
    if (a === input && !focused) return null
    return { top: vv.offsetTop, bottom: vv.offsetTop + vv.height }
  }
  function dock() {
    const b = dockEl.getBoundingClientRect()
    const band = typingBand()
    const bottom = band ? Math.min(b.bottom, band.bottom) : b.bottom
    return { cx: b.left + b.width / 2, bottom: bottom - 14 }
  }
  /* THE MODAL'S FIELD: its region, or the WHOLE WINDOW when the message says
     so (`cover: "window"`, mirrored by launcher.tsx as data-cover). Then the
     blur lies over everything, chrome included, and the card centres on the
     screen: for a question that has to be answered before anything else can
     be touched (the method's two questions on arrival, 2026-10-08). */
  function coverRect(): DOMRect {
    if (root.dataset.cover === "window") return new DOMRect(0, 0, window.innerWidth, window.innerHeight)
    return regionEl.getBoundingClientRect()
  }
  function placeBackdrop() {
    const b = coverRect()
    backdrop.style.left = Math.round(b.left) + "px"
    backdrop.style.top = Math.round(b.top) + "px"
    backdrop.style.width = Math.round(b.width) + "px"
    backdrop.style.height = Math.round(b.height) + "px"
    /* over the window there is no panel edge to round to */
    backdrop.style.borderRadius = root.dataset.cover === "window" ? "0" : ""
  }

  // measure a state's natural content height at its target width (synchronous, no paint)
  function measureBlockH(s: LauncherState, w: number) {
    const pS = root.dataset.state as LauncherState
    const pW = root.style.width
    const pH = root.style.height
    const pT = root.style.transition
    root.style.transition = "none"
    root.dataset.state = s
    root.style.width = w + "px"
    root.style.height = "auto"
    /* ★ MEASURE THE LAYOUT, NOT THE BUILD-IN (2026-09-18). scrollHeight counts
       transformed overflow, and every part builds in on a 14px rise. The
       relayout at the end of a big morph lands INSIDE that stagger on a modal
       with a few parts, so the last part was still 14px low when measured and
       the card settled 14px taller than its content, a strip of empty card
       under the last row until something else relaid it out (found on the site
       dock's chat modal). `is-measuring` pins the parts' transforms flat for
       this synchronous read only (launcher.css); nothing paints in between, and
       the animations run on untouched. */
    root.classList.add("is-measuring")
    const h = blockEl(s)?.scrollHeight || 68
    root.classList.remove("is-measuring")
    root.dataset.state = pS
    root.style.width = pW
    root.style.height = pH
    root.style.transition = pT
    return h
  }
  function measureDefaultW() {
    const block = root.querySelector<HTMLElement>(".launcher__default")
    const c = root.querySelector<HTMLElement>(".launcher__default .launcher__cta")
    if (!c || !c.offsetWidth) return
    // read the block's real padding: the progress-bar pill widens both sides
    // (launcher.css :has(.launcher__prog)), the plain pill keeps 70/16
    let padL = 70
    let padR = 16
    if (block) {
      const cs = getComputedStyle(block)
      padL = parseFloat(cs.paddingLeft) || padL
      padR = parseFloat(cs.paddingRight) || padR
    }
    /* and the card's own border, which the width it is given has to hold
       (2026-10-13: a 1px border each side left the seat 2px short, so the
       last control sat 2px nearer the right edge than the first to the left) */
    const rs = getComputedStyle(root)
    const border = (parseFloat(rs.borderLeftWidth) || 0) + (parseFloat(rs.borderRightWidth) || 0)
    DEFAULT_W = padL + c.offsetWidth + padR + border
  }
  // notif width = fit its content (avatar pad + main + gap + close + right pad)
  function measureNotifW() {
    const pS = root.dataset.state as LauncherState
    const pW = root.style.width
    const pH = root.style.height
    const pT = root.style.transition
    root.style.transition = "none"
    root.dataset.state = "notif"
    root.style.width = "2000px"
    root.style.height = "68px"
    const main = root.querySelector<HTMLElement>(".launcher__notif .notif__main")
    const mw = main ? main.offsetWidth : 320
    // an optional action button (Undo) sits before the close ring; add its width +
    // the flex gap when it's shown (hidden -> offsetWidth 0)
    const aw = notifActionEl ? notifActionEl.offsetWidth : 0
    root.dataset.state = pS
    root.style.width = pW
    root.style.height = pH
    root.style.transition = pT
    return 84 + mw + (aw ? aw + 14 : 0) + 14 + 40 + 14
  }

  function clampLauncherW(w: number) {
    return Math.min(w, window.innerWidth - 24)
  }

  type Geom = { l: number; t: number; w: number; h: number; r: number }
  function geom(s: LauncherState): Geom {
    const d = dock()
    const cc = coverRect()
    let w: number
    let h: number
    if (s === "input") {
      w = clampLauncherW(480)
      h = Math.max(68, measureBlockH("input", w))
      return { l: d.cx - w / 2, t: d.bottom - h, w, h, r: 34 }
    }
    if (s === "notif") {
      w = clampLauncherW(measureNotifW())
      h = 68
      return { l: d.cx - w / 2, t: d.bottom - h, w, h, r: 34 }
    }
    if (s === "saving") {
      w = clampLauncherW(368)
      h = 68
      return { l: cc.left + (cc.width - w) / 2, t: cc.top + (cc.height - h) / 2, w, h, r: 34 }
    }
    if (s === "modal") {
      // the modal width is mode-driven (React sets data-modal-w before opening): the
      // create/pin flows are 368; the richer Add Context / Add Team forms are wider.
      // Every requested width is then scaled by MODAL_W_SCALE — one place, so a
      // house decision about how wide modals READ reaches every demo at once
      // (Bal, 2026-08-26: 20% narrower). The floor keeps a two-button CTA row
      // from wrapping on the narrowest flows.
      w = clampLauncherW(Math.max(MODAL_W_MIN, Math.round((Number(root.dataset.modalW) || 368) * MODAL_W_SCALE)))
      // cap the height to the region so a tall form (Add Context) never overflows a
      // short viewport; the modal block scrolls its own overflow past that cap (CSS).
      // + the card's own border: the block measures its content INSIDE it, so
      // without this every modal came out 2px short and scrolled by 2px
      const cs = getComputedStyle(root)
      const borderY = (parseFloat(cs.borderTopWidth) || 0) + (parseFloat(cs.borderBottomWidth) || 0)
      // typing in the modal on a phone: centre in what the keyboard leaves showing
      // (typingBand), and the block scrolls the field back into view (keepFieldInView)
      const band = typingBand()
      const top = band ? Math.max(cc.top, band.top) : cc.top
      const bottom = band ? Math.min(cc.bottom, band.bottom) : cc.bottom
      h = Math.min(measureBlockH("modal", w) + borderY, bottom - top - VP_MARGIN * 2)
      return { l: cc.left + (cc.width - w) / 2, t: top + (bottom - top - h) / 2, w, h, r: 24 }
    }
    if (s === "coach") {
      const cfg = activeCoach!
      const tr = coachTargetRect(cfg)
      w = coachCardW()
      h = measureBlockH("coach", w) + (parseFloat(getComputedStyle(blockEl("coach")!).paddingBottom) || 0)
      if (coachSide === "top" || coachSide === "bottom") {
        const lt = Math.max(VP_MARGIN, Math.min(tr.cx - w / 2, window.innerWidth - VP_MARGIN - w))
        root.style.setProperty("--coach-arrow-x", Math.round(Math.max(26, Math.min(w - 26, tr.cx - lt))) + "px")
        /* "bottom": the tip above the target, its arrow pointing down */
        return { l: lt, t: coachSide === "top" ? tr.bottom + ARROW_GAP : tr.y - ARROW_GAP - h, w, h, r: 34 }
      }
      const tt = Math.max(VP_MARGIN, Math.min(tr.cy - h / 2, window.innerHeight - VP_MARGIN - h))
      return { l: tr.right + ARROW_GAP, t: tt, w, h, r: 34 }
    }
    w = clampLauncherW(DEFAULT_W)
    h = 68
    return { l: d.cx - w / 2, t: d.bottom - h, w, h, r: 34 }
  }
  function applyGeom(g: Geom) {
    root.style.left = Math.round(g.l) + "px"
    root.style.top = Math.round(g.t) + "px"
    root.style.width = Math.round(g.w) + "px"
    root.style.height = Math.round(g.h) + "px"
    root.style.borderRadius = g.r + "px"
  }

  // the ordered atomic elements to build in / out per state (top -> bottom)
  function targets(s: LauncherState) {
    const b = blockEl(s)
    return b ? Array.from(b.querySelectorAll<HTMLElement>("[data-seq]")) : []
  }
  function seqIn(els: HTMLElement[], start: number) {
    els.forEach((el, i) => {
      const cls = el.hasAttribute("data-scale") ? "bp-anim-in" : "bp-anim-rise"
      el.style.animationDelay = start + i * 70 + "ms"
      el.classList.remove("bp-anim-in", "bp-anim-rise", "bp-anim-out")
      void el.offsetWidth
      el.classList.add(cls)
    })
  }
  function seqOut(els: HTMLElement[]) {
    els.forEach((el, i) => {
      el.style.animationDelay = i * 26 + "ms"
      el.classList.remove("bp-anim-in", "bp-anim-rise", "bp-anim-out")
      void el.offsetWidth
      el.classList.add("bp-anim-out")
    })
  }
  function clearAnim(rootEl: HTMLElement | null) {
    if (!rootEl) return
    rootEl.querySelectorAll<HTMLElement>(".bp-anim-in, .bp-anim-rise, .bp-anim-out").forEach((el) => {
      el.classList.remove("bp-anim-in", "bp-anim-rise", "bp-anim-out")
      el.style.animationDelay = ""
    })
  }

  // the one entry point: morph the card to `target`, reverse-building the old content out
  // and building the new content in around the geometry move
  function morphTo(target: LauncherState, o?: { force?: boolean; focus?: boolean }) {
    o = o || {}
    if (target === state && !o.force) return
    const from = state
    const tok = ++morphTok
    const out = blockEl(from)
    const inBlock = blockEl(target)
    morphing = true
    if (from === "notif" || from === "coach") clearNotifDraw()
    // leaving the coach for ANY other state (a drop opened the composer, a
    // modal rose) ends the coach: the spotlight must never outlive its tooltip
    if (from === "coach" && target !== "coach" && coachOn) {
      coachOn = false
      hideSpotlight()
    }
    const g = geom(target) // measure BEFORE we flip data-state visibly
    const big =
      ["modal", "saving", "notif", "coach"].indexOf(target) >= 0 ||
      ["modal", "saving", "notif", "coach"].indexOf(from) >= 0
    const durMs = big ? MORPH_MS.big : MORPH_MS.small
    const durS = durMs / 1000 + "s"
    const ease = big ? "cubic-bezier(.4,0,.2,1)" : "var(--bp-ease-back, cubic-bezier(.68,-0.6,.32,1.6))"
    const geomProps = ["left", "top", "width", "height", "border-radius", "background-color", "border-color"]
    const tr = geomProps.map((pr) => pr + " " + durS + " " + ease).join(", ")
    // old content reverse-builds out (skip when the incoming block IS the outgoing one — a
    // coach->coach handoff reuses the same block; seqIn re-hides + rebuilds it)
    if (out && out !== inBlock) {
      out.classList.add("is-leaving")
      seqOut(targets(from))
    }
    state = target
    root.dataset.state = target
    opts.onState?.(target)
    const backdropOn = target === "modal" || target === "saving"
    if (backdropOn) placeBackdrop()
    backdrop.classList.toggle("is-on", backdropOn)
    if (target === "saving") {
      if (saveFill) saveFill.style.width = "0%"
      if (savePct) savePct.textContent = "0%"
      savingProg?.classList.remove("is-complete")
    }
    root.classList.add("is-morphing")
    // coach opens in TWO beats: B1 travel + collapse to the avatar disc; B2 expand into the tooltip
    const twoBeatCoach = target === "coach" && !reduceMotion
    if (twoBeatCoach) {
      const B1 = 420
      const HOLD = 150
      const B2 = 360
      const e1 = "cubic-bezier(.4,0,.2,1)"
      const e2 = "cubic-bezier(.22,1,.36,1)"
      const gc: Geom = { l: g.l, t: g.t, w: 86, h: 90, r: g.r } // avatar-only disc at the landing corner
      seqIn(targets(target), B1 + HOLD + 30) // hold the tooltip content until beat 2
      root.style.transition = ["left", "top", "width", "height", "border-radius"]
        .map((p) => p + " " + B1 / 1000 + "s " + e1)
        .join(", ")
      if (avatar)
        avatar.style.transition = "left " + B1 / 1000 + "s " + e1 + ", top " + B1 / 1000 + "s " + e1 + ", width " + B1 / 1000 + "s " + e1
      void root.offsetWidth
      applyGeom(gc) // BEAT 1
      window.setTimeout(() => {
        if (tok !== morphTok) return
        root.style.transition = ["width", "height", "left", "top", "border-radius"]
          .map((p) => p + " " + B2 / 1000 + "s " + e2)
          .join(", ")
        void root.offsetWidth
        applyGeom(g) // BEAT 2
      }, B1 + HOLD)
    } else {
      seqIn(targets(target), target === "coach" ? 330 : big ? 170 : 120)
      root.style.transition = tr
      if (avatar) avatar.style.transition = "left " + durS + " " + ease + ", top " + durS + " " + ease + ", width " + durS + " " + ease
      void root.offsetWidth
      applyGeom(g)
    }
    const finishMs = twoBeatCoach ? 970 : durMs + 60
    window.setTimeout(() => {
      if (tok !== morphTok) return
      if (out && out !== inBlock) {
        out.classList.remove("is-leaving")
        clearAnim(out)
      }
    }, Math.min(240, durMs - 40))
    window.setTimeout(() => {
      if (tok !== morphTok) return
      morphing = false
      root.classList.remove("is-morphing")
      root.style.transition = ""
      if (avatar) avatar.style.transition = ""
      relayout()
      if (pendingModal) {
        pendingModal = false
        if (state !== "modal") openModalNow()
      }
      if (target === "notif") startNotifDraw()
      if (target === "coach") startCoachDraw()
      if (target === "saving") startSaving()
      if (target === "input" && o!.focus) {
        try {
          input?.focus()
        } catch {
          /* noop */
        }
      }
      // the ask face (launcher.tsx) is a composer: it takes the caret the
      // moment the card has landed, the way the docked composer does
      if (target === "modal") {
        const askField = root.querySelector<HTMLTextAreaElement>(".launcher__ask-field")
        if (askField)
          try {
            askField.focus()
          } catch {
            /* noop */
          }
      }
    }, finishMs)
    if (target === "input" && o.focus)
      window.setTimeout(() => {
        if (tok === morphTok)
          try {
            input?.focus()
          } catch {
            /* noop */
          }
      }, 150)
  }

  // grow the docked composer with its textarea (docked bottom, so the top rises as it grows)
  function resizeInput() {
    if (state !== "input" || morphing) return
    const g = geom("input")
    root.style.transition = "height .16s ease, top .16s ease"
    root.style.height = Math.round(g.h) + "px"
    root.style.top = Math.round(g.t) + "px"
    window.setTimeout(() => {
      if (!morphing) root.style.transition = ""
    }, 180)
  }
  function relayout(o?: { animate?: boolean; spring?: boolean }) {
    if (morphing) return
    // re-read the resting content width first, so a changed agent name / label
    // (or font) resizes the pill instead of clipping (measureDefaultW is a no-op
    // while the default block is hidden). This also runs at the end of every morph
    // (see morphTo) and on resize, so the pill always fits its content.
    measureDefaultW()
    // an animated relayout eases the geometry to the new measure (a modal whose
    // custom body just changed size, e.g. a stepper advancing) instead of jumping.
    // The measure itself thrashes the inline width/height (measureBlockH), so the
    // resting geometry is re-pinned without a transition FIRST, then the eased
    // move starts from it; otherwise the browser sees no change to animate.
    const animate = !!o?.animate && !reduceMotion
    const rest = animate ? { l: root.style.left, t: root.style.top, w: root.style.width, h: root.style.height } : null
    const g = geom(state)
    if (rest) {
      root.style.transition = "none"
      root.style.left = rest.l
      root.style.top = rest.t
      root.style.width = rest.w
      root.style.height = rest.h
      void root.offsetWidth
      // `spring` overshoots on the way in (the kit's ease-back) instead of
      // settling flat: for a pill that resizes to NEW COPY, the bounce is the
      // point, because the resize is what tells the reader the words changed.
      // A back-OUT curve, not the kit's symmetric ease-back: the resting pill's
      // width only moves ~30px between copies, and ease-back spends most of its
      // overshoot budget on the anticipate, leaving ~1px of visible bounce at the
      // end. This lands the whole overshoot on the arrival, where it reads, and
      // runs shorter so it feels snappy rather than floaty.
      const easeR = o?.spring ? "cubic-bezier(.34,1.9,.5,1)" : "cubic-bezier(.4,0,.2,1)"
      const durR = o?.spring ? 0.36 : 0.38
      root.style.transition = ["left", "top", "width", "height"].map((p) => p + " " + durR + "s " + easeR).join(", ")
      window.setTimeout(() => {
        if (!morphing) root.style.transition = ""
      }, durR * 1000 + 40)
    }
    applyGeom(g)
    if (backdrop.classList.contains("is-on")) placeBackdrop()
    if (coachOn) placeSpotlight()
  }

  /* ---- notif / coach dismiss rings ---- */
  function clearCoachSpot() {
    if (coachSpotTimer) {
      clearTimeout(coachSpotTimer)
      coachSpotTimer = 0
    }
  }
  function hideSpotlight() {
    spotlightOn = false
    clearCoachSpot()
    coachDim.classList.remove("is-on")
    coachBlur.classList.remove("is-on", "is-lock")
    coachBlur.style.clipPath = ""
  }
  function clearNotifDraw() {
    if (notifTimer) {
      clearTimeout(notifTimer)
      notifTimer = 0
    }
    // the notif is leaving (auto-dismiss, close, or a new state): drop any pending
    // action so a later Undo click can't fire a stale callback.
    pendingNotifAction = null
    clearCoachSpot()
    root.classList.remove("is-drawing")
  }
  function startNotifDraw() {
    root.classList.remove("is-drawing")
    void root.offsetWidth
    root.classList.add("is-drawing")
    notifTimer = window.setTimeout(() => morphTo("default"), 4000)
  }
  // the coach counts as "seen" only once it has fully landed + the countdown starts. The
  // HIGHLIGHT (2s) and TOOLTIP (6s) run on SEPARATE timers.
  function startCoachDraw() {
    if (activeCoach) activeCoach.seen = true
    clearCoachSpot()
    // a walkthrough step HOLDS: the spotlight stays on the target and the
    // tooltip waits for Next (no ring, no countdown)
    if (activeCoach?.step) return
    root.classList.remove("is-drawing")
    void root.offsetWidth
    root.classList.add("is-drawing")
    coachSpotTimer = window.setTimeout(() => {
      coachSpotTimer = 0
      hideSpotlight()
    }, 2000)
    notifTimer = window.setTimeout(() => dismissCoach(), 6000)
  }

  // set the notif's text + tone + action LABEL/visibility before morphing to it, so
  // the width measures right. The action CALLBACK is set separately (after the morph)
  // so a notif->notif refresh can't wipe it via clearNotifDraw.
  function applyNotifContent(o: { title: string; desc: string; tone?: NotifTone; actionLabel?: string }) {
    if (notifTitleEl) notifTitleEl.textContent = o.title
    if (notifDescEl) notifDescEl.textContent = o.desc
    root.dataset.notifTone = o.tone ?? "positive"
    if (notifActionEl) {
      notifActionEl.hidden = !o.actionLabel
      if (o.actionLabel) notifActionEl.textContent = o.actionLabel
    }
    pendingNotifAction = null
  }

  /* ---- the Saving step: the progress fills 0 -> 100 over ~2s (rAF), then -> notif ---- */
  function startSaving() {
    const t0 = performance.now()
    const dur = 2000
    const tok = ++savingTok
    if (saveFill) saveFill.style.width = "0%"
    if (savePct) savePct.textContent = "0%"
    savingProg?.classList.remove("is-complete")
    const step = () => {
      if (tok !== savingTok || state !== "saving") return
      const e = Math.min(1, (performance.now() - t0) / dur)
      const v = Math.round(e * 100)
      if (saveFill) saveFill.style.width = v + "%"
      if (savePct) savePct.textContent = v + "%"
      if (e < 1) {
        requestAnimationFrame(step)
        return
      }
      savingProg?.classList.add("is-complete")
      window.setTimeout(() => {
        if (tok !== savingTok || state !== "saving") return
        const hold = pendingHold
        pendingHold = false
        if (pendingComplete) {
          const done = pendingComplete
          pendingComplete = null
          done()
        } else if (pendingSaveName != null) {
          opts.onSaveDashboard?.(pendingSaveName)
        }
        pendingSaveName = null
        // the host owns what comes next (it has already morphed us somewhere)
        if (hold) return
        morphTo("notif")
      }, 280)
    }
    requestAnimationFrame(step)
  }

  /* ---- input composer (auto-grow + submit) ---- */
  function autoGrow() {
    if (!input) return
    if (!input.value) {
      input.style.height = "40px"
      return
    }
    input.style.height = "auto"
    input.style.height = Math.min(input.scrollHeight, 80) + "px"
    input.scrollTop = input.scrollHeight
  }
  function submit() {
    if (!input) return
    const t = input.value.trim()
    if (!t && attachCount === 0) return // allow send with attachments + no text
    input.value = ""
    autoGrow()
    opts.onQuery?.("")
    if (sendBtn) sendBtn.disabled = true
    focused = false
    hovered = false
    morphTo(opts.sendTo === "modal" ? "modal" : "default")
    try {
      input.blur()
    } catch {
      /* noop */
    }
    opts.onNewChat?.(t)
  }
  function syncSend() {
    if (sendBtn && input) sendBtn.disabled = input.value.trim().length === 0 && attachCount === 0
    autoGrow()
  }
  function maybeCollapse() {
    // keep the composer open while cards are staged, even without text / focus
    if (state === "input" && !focused && !hovered && !held && !input?.value.trim() && attachCount === 0 && !morphing)
      morphTo("default")
  }

  const onInput = () => {
    syncSend()
    resizeInput()
    opts.onQuery?.(input?.value ?? "")
  }
  const onKeydown = (e: KeyboardEvent) => {
    // SEARCH: arrow keys drive the host's result highlight instead of the caret
    if (opts.onNav && state === "input" && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
      e.preventDefault()
      opts.onNav(e.key === "ArrowDown" ? 1 : -1)
      return
    }
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      // SEARCH: let the host commit the highlighted result; if it did, we're done
      if (opts.onCommit?.()) return
      if (sendBtn && !sendBtn.disabled) submit()
    } else if (e.key === "Escape") {
      if (input) {
        input.value = ""
        autoGrow()
      }
      if (sendBtn) sendBtn.disabled = true
      hovered = false
      input?.blur()
      opts.onQuery?.("")
      if (state === "input") morphTo("default")
    }
  }
  const onFocus = () => {
    focused = true
  }
  const onBlur = () => {
    focused = false
    maybeCollapse()
  }
  const onSendClick = () => {
    // SEARCH: the send button opens the highlighted result (same as Enter)
    if (opts.onCommit?.()) return
    if (sendBtn && !sendBtn.disabled) submit()
  }
  input?.addEventListener("input", onInput)
  input?.addEventListener("keydown", onKeydown)
  input?.addEventListener("focus", onFocus)
  input?.addEventListener("blur", onBlur)
  sendBtn?.addEventListener("click", onSendClick)
  if (sendBtn) sendBtn.disabled = true

  /* ---- hover / ⌘K: default <-> input ---- */
  const entry = opts.entry ?? "input"
  const onEnter = () => {
    hovered = true
    if (opts.isBusy?.()) return // a busy pill (a build's progress bar) stays put
    if (entry !== "input") return // a CTA / link pill has nothing to expand into on hover
    if (state === "default" && !morphing) morphTo("input")
  }
  const onLeave = () => {
    hovered = false
    maybeCollapse()
  }
  const onClick = (e: MouseEvent) => {
    if (morphing) return
    const tgt = e.target as HTMLElement
    if (state === "default" && opts.isBusy?.()) return // busy: not an entry point
    if (entry === "link") {
      // a real link inside the pill owns its own click: let the anchor navigate
      // rather than firing the pill's destination over the top of it
      if (state === "default" && !tgt.closest("a[href]")) opts.onEntry?.()
      return
    }
    // a CTA pill can carry a real link beside its own press ([client]'s expert
    // dock: Book a Demo is the pill, Start for Free opens the demo in a new
    // tab) — the link owns its click, exactly as it does in a `link` pill
    if (state === "default" && entry === "modal" && tgt.closest("a[href]")) return
    if (state === "default") morphTo(entry === "modal" ? "modal" : "input", { focus: entry !== "modal" })
    else if (state === "input" && !tgt.closest("button, textarea, input")) {
      try {
        input?.focus()
      } catch {
        /* noop */
      }
    }
  }
  root.addEventListener("mouseenter", onEnter)
  root.addEventListener("mouseleave", onLeave)
  root.addEventListener("click", onClick)

  const onDocKey = (e: KeyboardEvent) => {
    if (coachOn && activeCoach?.step) {
      // a walkthrough step holds the page — but Escape always advances it, which
      // is what keeps a buttonless DO-IT step (step.escape === false) honest
      if (e.key === "Escape") {
        e.preventDefault()
        activeCoach.step.onNext()
      }
      return
    }
    if ((e.metaKey || e.ctrlKey) && (e.key === "k" || e.key === "K")) {
      e.preventDefault()
      if (morphing) return
      if (state === "default" && opts.isBusy?.()) return // busy: not an entry point
      // a LINK pill has no surface to raise, so the shortcut has nothing to do.
      // It does not navigate either: ⌘K is "open the agent", and a keystroke
      // that silently changes the page is not that.
      if (entry === "link") return
      if (entry === "modal") {
        if (state === "default") morphTo("modal")
        else if (state === "modal" && !root.dataset.locked) morphTo("default")
        return
      }
      if (state === "default") morphTo("input", { focus: true })
      else if (state === "input") {
        hovered = false
        input?.blur()
        morphTo("default")
      }
    } else if (e.key === "Escape" && state === "modal" && !morphing) {
      // a locked message (a milestone the visitor must answer) ignores Escape
      if (root.dataset.locked) return
      morphTo("default")
    }
  }
  document.addEventListener("keydown", onDocKey)
  const onBackdropClick = () => {
    if (root.dataset.locked) return
    if (state === "modal" && !morphing) morphTo("default")
  }
  backdrop.addEventListener("click", onBackdropClick)

  /* ============================================================ COACH-MARKS */
  function coachTargetRect(cfg: CoachCfg) {
    const r = cfg.el.getBoundingClientRect()
    return {
      x: r.left - COACH_PAD,
      y: r.top - COACH_PAD,
      w: r.width + COACH_PAD * 2,
      h: r.height + COACH_PAD * 2,
      right: r.right + COACH_PAD,
      bottom: r.bottom + COACH_PAD,
      cx: r.left + r.width / 2,
      cy: r.top + r.height / 2,
    }
  }
  // a card width that COMPLEMENTS the copy: balance the body into a few equal-ish lines,
  // measuring the TEXT width via a Range on the nowrap copy (NOT scrollWidth, NOT by
  // resizing the launcher — that would re-evaluate :hover and dismiss the coach mid-open)
  function coachCardW() {
    const block = blockEl("coach")!
    const desc = block.querySelector<HTMLElement>(".coach__desc")!
    const title = block.querySelector<HTMLElement>(".coach__title")!
    const pS = root.dataset.state as LauncherState
    root.dataset.state = "coach"
    desc.style.whiteSpace = "nowrap"
    title.style.whiteSpace = "nowrap"
    const rng = document.createRange()
    rng.selectNodeContents(desc)
    const W1 = rng.getBoundingClientRect().width
    rng.selectNodeContents(title)
    const WT = rng.getBoundingClientRect().width
    desc.style.whiteSpace = ""
    title.style.whiteSpace = ""
    root.dataset.state = pS
    const OVERHEAD = 152
    const MAXTEXT = 300
    const MAXCARD = 480
    const lines = Math.max(1, Math.ceil(W1 / MAXTEXT))
    const textW = Math.max(WT, Math.ceil(W1 / lines) + 14)
    return Math.max(300, Math.min(MAXCARD, Math.round(textW) + OVERHEAD))
  }
  // a full-viewport alpha mask, opaque everywhere EXCEPT a rounded-rect hole at the target,
  // so the blur overlay clears the cutout (the crisp squircle edge is the box-shadow dim)
  function spotlightMask(x: number, y: number, w: number, h: number, r: number) {
    x = Math.round(x)
    y = Math.round(y)
    w = Math.round(w)
    h = Math.round(h)
    const vw = window.innerWidth
    const vh = window.innerHeight
    const outer = "M0 0H" + vw + "V" + vh + "H0Z"
    const inner =
      "M" + (x + r) + " " + y + "H" + (x + w - r) + "A" + r + " " + r + " 0 0 1 " + (x + w) + " " + (y + r) +
      "V" + (y + h - r) + "A" + r + " " + r + " 0 0 1 " + (x + w - r) + " " + (y + h) +
      "H" + (x + r) + "A" + r + " " + r + " 0 0 1 " + x + " " + (y + h - r) +
      "V" + (y + r) + "A" + r + " " + r + " 0 0 1 " + (x + r) + " " + y + "Z"
    const svg =
      "<svg xmlns='http://www.w3.org/2000/svg' width='" + vw + "' height='" + vh + "'><path fill-rule='evenodd' fill='#fff' d='" +
      outer + inner + "'/></svg>"
    return 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '")'
  }
  /* the same evenodd hole as a CSS clip-path: a mask only paints, it does not
     affect hit-testing, so a DO-IT step clips the locked overlay away over the
     target and the real element underneath takes the click */
  function spotlightClip(x: number, y: number, w: number, h: number, r: number) {
    x = Math.round(x)
    y = Math.round(y)
    w = Math.round(w)
    h = Math.round(h)
    const vw = window.innerWidth
    const vh = window.innerHeight
    const outer = "M0 0H" + vw + "V" + vh + "H0Z"
    const inner =
      "M" + (x + r) + " " + y + "H" + (x + w - r) + "A" + r + " " + r + " 0 0 1 " + (x + w) + " " + (y + r) +
      "V" + (y + h - r) + "A" + r + " " + r + " 0 0 1 " + (x + w - r) + " " + (y + h) +
      "H" + (x + r) + "A" + r + " " + r + " 0 0 1 " + x + " " + (y + h - r) +
      "V" + (y + r) + "A" + r + " " + r + " 0 0 1 " + (x + r) + " " + y + "Z"
    return 'path(evenodd, "' + outer + inner + '")'
  }
  function placeSpotlight() {
    if (!activeCoach) return
    const r = coachTargetRect(activeCoach)
    coachDim.style.left = Math.round(r.x) + "px"
    coachDim.style.top = Math.round(r.y) + "px"
    coachDim.style.width = Math.round(r.w) + "px"
    coachDim.style.height = Math.round(r.h) + "px"
    const m = spotlightMask(r.x, r.y, r.w, r.h, 24)
    coachBlur.style.webkitMaskImage = m
    coachBlur.style.maskImage = m
    // a DO-IT step punches the same hole out of the overlay's hit area
    coachBlur.style.clipPath = activeCoach.step?.action || activeCoach.step?.clickThrough ? spotlightClip(r.x, r.y, r.w, r.h, 24) : ""
  }
  /* "left" seats the card to the RIGHT of the target; if it cannot fit there,
     drop it BELOW instead (the "top" arrow), which always has the full column
     width to play with. Measured against the real card width, not a guess. */
  function resolveCoachSide(cfg: CoachCfg): "left" | "top" | "bottom" {
    if (cfg.side === "top" || cfg.side === "bottom") return cfg.side
    const prev = activeCoach
    activeCoach = cfg
    let fits = true
    try {
      const tr = coachTargetRect(cfg)
      fits = tr.right + ARROW_GAP + coachCardW() <= window.innerWidth - VP_MARGIN
    } catch {
      fits = true
    }
    activeCoach = prev
    return fits ? "left" : "top"
  }

  /** mirror the active step to the host's footer; `asAction` false reveals Next */
  function emitStep(step: CoachCfg["step"], asAction: boolean) {
    if (!opts.onCoachStep) return
    opts.onCoachStep(
      step
        ? {
            index: step.index,
            total: step.total,
            nextLabel: asAction ? step.nextLabel : (step.escapeLabel ?? step.nextLabel ?? "Skip"),
            prevLabel: step.prevLabel,
            hasPrev: !!step.onPrev,
            skipLabel: step.skipLabel,
            hasSkip: !!step.onSkip,
            action: asAction,
          }
        : null
    )
  }

  function showCoach(cfg: CoachCfg) {
    const handoff = state === "coach"
    activeCoach = cfg
    coachOn = true
    spotlightOn = true
    if (coachTitleEl) coachTitleEl.textContent = cfg.title
    if (coachDescEl) coachDescEl.textContent = cfg.desc
    // the walkthrough footer (dots + Next) vs the plain hover coach's dismiss ring
    const step = cfg.step
    if (coachCloseEl) coachCloseEl.hidden = !!step
    root.classList.toggle("is-coach-step", !!step)
    // a walkthrough step locks the page: nothing under the overlay can be
    // clicked, dragged, or hovered; only the tooltip's Next (the launcher sits
    // above the overlay) moves things on
    coachBlur.classList.toggle("is-lock", !!step)
    // the footer (dots + Previous / Next) is the host's: it renders before the
    // block is measured (see LauncherOptions.onCoachStep)
    emitStep(step, !!step?.action)
    if (!opts.onCoachStep && coachFootEl) coachFootEl.hidden = !step
    // a DO-IT step arms its escape: if the real act hasn't happened by then, the
    // Next button appears so the page can never hold the visitor hostage
    if (coachEscapeTimer) {
      clearTimeout(coachEscapeTimer)
      coachEscapeTimer = 0
    }
    if (step?.action && step.escape !== false) {
      coachEscapeTimer = window.setTimeout(() => {
        coachEscapeTimer = 0
        if (!coachOn || activeCoach !== cfg) return
        emitStep(step, false)
        relayout({ animate: true })
      }, step.escapeAfterMs ?? ESCAPE_MS)
    }
    coachSide = resolveCoachSide(cfg)
    root.classList.toggle("is-coach-top", coachSide === "top")
    root.classList.toggle("is-coach-bottom", coachSide === "bottom")
    root.classList.toggle("is-coach-left", coachSide === "left")
    placeSpotlight()
    coachDim.classList.add("is-on")
    coachBlur.classList.add("is-on")
    morphTo("coach", { force: handoff })
  }
  function dismissCoach() {
    if (!coachOn) return
    coachOn = false
    // the walkthrough marker has to come OFF here: it hides the dismiss ring,
    // and a toast that lands after a tour was inheriting a closeless card.
    // (activeCoach itself stays set — relayout still reads it while the morph
    // out of the coach geometry runs.)
    root.classList.remove("is-coach-step")
    if (coachEscapeTimer) {
      clearTimeout(coachEscapeTimer)
      coachEscapeTimer = 0
    }
    if (notifTimer) {
      clearTimeout(notifTimer)
      notifTimer = 0
    }
    hideSpotlight()
    if (state === "coach") morphTo("default")
  }
  function canArm(cfg: CoachCfg) {
    return !cfg.seen && !spotlightOn && !morphing && (state === "default" || state === "coach")
  }
  function armCoach(cfg: CoachCfg) {
    if (!canArm(cfg)) return
    if (coachHoverTimer) clearTimeout(coachHoverTimer)
    coachHoverTimer = window.setTimeout(() => {
      coachHoverTimer = 0
      if (canArm(cfg) && cfg.el.matches(":hover")) showCoach(cfg)
    }, COACH_DELAY)
  }
  function disarmCoach() {
    if (coachHoverTimer) {
      clearTimeout(coachHoverTimer)
      coachHoverTimer = 0
    }
  }
  const coachHandlers: Array<() => void> = []
  function wireCoach(cfg: CoachCfg) {
    if (!cfg.el) return
    const enter = () => armCoach(cfg)
    const leave = () => disarmCoach()
    const down = () => {
      disarmCoach()
      if (coachOn && activeCoach === cfg) {
        cfg.seen = true
        hideSpotlight()
      }
    }
    cfg.el.addEventListener("mouseenter", enter)
    cfg.el.addEventListener("mouseleave", leave)
    cfg.el.addEventListener("pointerdown", down)
    coachHandlers.push(() => {
      cfg.el.removeEventListener("mouseenter", enter)
      cfg.el.removeEventListener("mouseleave", leave)
      cfg.el.removeEventListener("pointerdown", down)
    })
  }
  coaches.forEach(wireCoach)

  /* ---- keep everything docked / aligned as the layout shifts ---- */
  const onResize = () => relayout() // relayout re-measures the resting width itself
  /* ★ A SCROLL ONLY RE-DOCKS IF THE DOCK MOVED (2026-09-21). Every geometry
     this card has is a function of two boxes, the dock and its region, plus its
     own content. A scroll cannot change the content, so if neither box moved
     there is nothing to re-dock to. On the marketing sites the dock is `fixed`,
     so that is every scroll event there is: the full relayout (a forced style
     and layout pass, the width measure, five inline writes) was running once a
     frame for the whole length of every page and coming back with the numbers
     it already had. Measured on the home hero: 5 to 6ms of every frame on a
     slow machine. A coach is the exception: it hangs off an element IN the
     page, which a scroll does move, so it always re-docks. */
  let dockSeen = ""
  const dockKey = () => {
    const d = dockEl.getBoundingClientRect()
    const r = regionEl === dockEl ? d : regionEl.getBoundingClientRect()
    return `${d.left},${d.top},${d.width},${d.height},${r.left},${r.top},${r.width},${r.height}`
  }
  const onScroll = (e: Event) => {
    // the card's OWN scrolling (the chat thread, a tall modal's block) cannot move
    // the region it docks to, so it is not a reason to re-dock. It used to re-run
    // the whole measure on every frame of a thread scroll, and it would cut short
    // the eased rise to the keyboard below (keepFieldInView scrolls the block).
    if (e.target instanceof Node && root.contains(e.target)) return
    if (!coachOn) {
      const key = dockKey()
      if (key === dockSeen) return
      dockSeen = key
    }
    relayout()
  }
  window.addEventListener("resize", onResize)

  /* the phone's keyboard coming up / going down, and the browser panning under
     it: see typingBand. The rise is eased so the card reads as lifting onto the
     keyboard, not jumping; the resting pill just re-docks (a desktop window
     resize fires this too). A pan follows the finger, so it is not eased. */
  const vv = window.visualViewport
  const onViewportResize = () => {
    relayout({ animate: state !== "default" })
    followField()
  }
  const onViewportScroll = () => relayout()
  vv?.addEventListener("resize", onViewportResize)
  vv?.addEventListener("scroll", onViewportScroll)

  /* A MODAL CAPPED BY THE KEYBOARD scrolls its own block (launcher.css), and its
     field is usually the last thing in it: the site dock's follow-up composer
     sits under the whole thread. Capped, that field would be scrolled off the
     bottom of the card it was just lifted into view in, so the block scrolls
     just far enough to show it, 16px clear. Every frame of the height ease,
     because the block's height is what decides how far that is. When the
     keyboard goes, the block grows back and the browser scrolls it home. */
  function keepFieldInView() {
    if (state !== "modal") return
    const blk = blockEl("modal")
    const a = document.activeElement as HTMLElement | null
    if (!blk || !a || a === blk || !blk.contains(a)) return
    const top = blk.getBoundingClientRect().top - blk.scrollTop
    const r = a.getBoundingClientRect()
    const fTop = r.top - top - 16
    const fBot = r.bottom - top + 16
    if (fBot > blk.scrollTop + blk.clientHeight) blk.scrollTop = fBot - blk.clientHeight
    else if (fTop < blk.scrollTop) blk.scrollTop = Math.max(0, fTop)
  }
  let followTok = 0
  function followField() {
    if (state !== "modal") return
    const tok = ++followTok
    const end = performance.now() + MORPH_MS.big
    const step = () => {
      if (tok !== followTok) return
      keepFieldInView()
      if (performance.now() < end) requestAnimationFrame(step)
    }
    requestAnimationFrame(step)
  }
  opts.scrollEl?.addEventListener("scroll", onScroll, { passive: true })
  // capture-phase so a scroll on ANY ancestor (the docs page's own scroller) re-docks the
  // fixed card too, even when we weren't handed that element as scrollEl
  document.addEventListener("scroll", onScroll, true)
  let ro: ResizeObserver | null = null
  if (window.ResizeObserver) {
    ro = new ResizeObserver(() => relayout())
    ro.observe(dockEl)
    if (regionEl !== dockEl) ro.observe(regionEl)
    // observe the resting content too: when the agent name / label / font changes
    // its width, the pill re-measures and grows/shrinks to fit (no clipped ⌘K)
    const ctaEl = root.querySelector<HTMLElement>(".launcher__default .launcher__cta")
    if (ctaEl) ro.observe(ctaEl)
  }

  // initial dock — synchronously (before first paint) so the card never flashes at 0,0,
  // then again on the next frame once fonts/layout have settled
  root.dataset.state = "default"
  measureDefaultW()
  applyGeom(geom("default"))
  /* the card is fixed at left:0/top:0 until this first placement — on an
     SSR host (the marketing site) that paints as a flash in the corner
     before the engine mounts. launcher.css holds it invisible until the
     flag lands. */
  root.dataset.placed = "true"
  requestAnimationFrame(() => {
    measureDefaultW()
    relayout()
  })

  /* the modal open itself, shared by the api method and the queued retry above.
     From a COACH this morphs the tooltip straight into the modal: dropping to
     "default" first made the card visibly fall back into the dock and rise
     again, which reads as two moves for one handover (Bal, 2026-08-27). */
  function openModalNow() {
    if (state === "coach") {
      coachOn = false
      root.classList.remove("is-coach-step")
      if (coachEscapeTimer) {
        clearTimeout(coachEscapeTimer)
        coachEscapeTimer = 0
      }
      hideSpotlight()
    }
    morphTo("modal")
  }

  return {
    get state() {
      return state
    },
    morphTo,
    /** open the "create dashboard" modal. From a COACH this morphs the tooltip
     *  straight into the modal: dropping to "default" first made the card visibly
     *  fall back into the dock and rise again, which reads as two moves for one
     *  handover (Bal, 2026-08-27). */
    openModal() {
      if (state === "modal") return
      /* ASKED FOR MID-MORPH, HONOUR IT LATER. This used to return, silently, and
         that is a trap: the card collapses to its pill whenever the composer
         loses focus, so ANY control that opens a modal by taking focus away from
         the launcher (the quick-action drop-up's rows) asks for one during that
         collapse and got nothing back. Queue it instead: the morph that is
         running finishes, and the modal opens from wherever it lands. */
      if (morphing) {
        pendingModal = true
        return
      }
      openModalNow()
    },
    /** SEND FROM THE ASK FACE (2026-09-27, the composer as a modal; see
     *  launcher.tsx's `modalMode="ask"`): the host gets the question and the
     *  card takes the road a composer Send takes (`sendTo`: back into its pill,
     *  or on into the modal). The field is React's, so nothing here reads or
     *  clears it. */
    send(text: string) {
      const t = text.trim()
      if (!t || morphing) return
      hovered = false
      focused = false
      morphTo(opts.sendTo === "modal" ? "modal" : "default")
      opts.onNewChat?.(t)
    },
    /** open the composer (e.g. after a card is dropped onto the launcher) */
    openInput(focus = true) {
      hovered = true
      if (state !== "input" && !morphing) morphTo("input", { focus })
    },
    /** prefill the composer — a walkthrough that hands the visitor the question
     *  to send, so the last act of the tour is theirs (Enter / Send) */
    setInput(text: string) {
      if (!input) return
      input.value = text
      autoGrow()
      syncSend()
      if (state === "input" && !morphing) resizeInput()
    },
    /** tell the engine how many card attachments are staged (enables send +
     *  keeps the composer open); React owns the chips */
    setAttachCount(n: number) {
      attachCount = Math.max(0, n | 0)
      syncSend()
      if (state === "input" && !morphing) resizeInput()
    },
    toDefault() {
      if (state !== "default" && !morphing) morphTo("default")
    },
    /** hold the composer open against hover/blur while something OUTSIDE the
     *  card owns the interaction — a quick action's drop-up panel, which is
     *  portaled and therefore not "inside" the launcher as far as hover goes.
     *  Releasing it re-runs the collapse check, so letting go with the cursor
     *  already off the card closes it the way leaving normally would. */
    holdOpen(on: boolean) {
      held = on
      if (!on) maybeCollapse()
    },
    /** run the full Save -> Saving -> Notif flow. Pass `name` for the built-in
     *  create-dashboard path (calls onSaveDashboard), or `onComplete` for any other
     *  flow (e.g. pin-to-dashboard) that applies its own effect when the fill lands. */
    startSaveFlow(o: {
      name?: string
      notifTitle: string
      notifDesc: string
      /** what the filling bar is called — say what is being saved ("Saving
       *  dashboard"), not just "Saving" */
      label?: string
      onComplete?: () => void
      /** stop at the end of the fill instead of morphing to the toast: the
       *  host's onComplete drives what comes next (a coach-mark first, then
       *  its own showNotification) */
      holdNotif?: boolean
    }) {
      if (saveLabel) saveLabel.textContent = o.label ?? "Saving"
      pendingSaveName = o.name ?? null
      pendingComplete = o.onComplete ?? null
      pendingHold = !!o.holdNotif
      applyNotifContent({ title: o.notifTitle, desc: o.notifDesc })
      morphTo("saving")
    },
    /** the reusable system-wide toast: set text + morph to the notif state. `opts`
     *  adds a neutral tone (for a reversible delete) and an action button (e.g.
     *  Undo) whose click runs `onAction` — see runNotifAction. */
    showNotification(
      title: string,
      desc: string,
      opts: { tone?: NotifTone; actionLabel?: string; onAction?: () => void } = {}
    ) {
      applyNotifContent({ title, desc, tone: opts.tone, actionLabel: opts.actionLabel })
      morphTo("notif")
      // set AFTER the morph: a notif->notif refresh runs clearNotifDraw (which nulls
      // pendingNotifAction) during morphTo, so setting it here keeps the new action.
      pendingNotifAction = opts.onAction ?? null
    },
    /** run the current notif's action (the Undo button), then dismiss it */
    runNotifAction() {
      const fn = pendingNotifAction
      pendingNotifAction = null
      fn?.()
      morphTo("default")
    },
    /** dismiss the current transient state (notif close, coach close) back to the pill */
    dismiss() {
      if (state === "notif") morphTo("default")
      else if (state === "coach") dismissCoach()
    },
    /** open a coach-mark immediately (bypasses hover-intent) — for a driver control */
    openCoach(index: number) {
      const cfg = coaches[index]
      if (cfg && !morphing && !spotlightOn) {
        cfg.seen = false
        showCoach(cfg)
      }
    },
    /** register a coach-mark for a target that mounts AFTER boot (e.g. the
     *  portal's first insight card) — hover-armed like any config coach */
    addCoach(cfg: CoachCfg) {
      coaches.push(cfg)
      wireCoach(cfg)
    },
    /** show a coach-mark NOW for any target (no hover arming, not registered):
     *  the walkthrough entry — pass `step` for the dots + Next footer. A call
     *  while a coach is up hands the tooltip over to the new target. */
    showCoach(cfg: CoachCfg) {
      if (morphing) return
      showCoach(cfg)
    },
    /** the walkthrough's Next: runs the active step's onNext */
    coachNext() {
      activeCoach?.step?.onNext()
    },
    /** the walkthrough's Previous: runs the active step's onPrev */
    coachPrev() {
      activeCoach?.step?.onPrev?.()
    },
    /** the walkthrough's Skip: runs the active step's onSkip (the way out of the tour) */
    coachSkip() {
      activeCoach?.step?.onSkip?.()
    },
    /** dismiss an open coach-mark (walkthrough end) */
    dismissCoach,
    relayout,
    /** SEARCH: re-fit the docked composer's height to its live content (e.g. after
     *  the host renders/updates its results list). Safe to call anytime. */
    resizeInput,
    /** SEARCH: clear the composer value + notify onQuery (used after committing a result) */
    clearInput() {
      if (input) input.value = ""
      autoGrow()
      syncSend()
      opts.onQuery?.("")
    },
    destroy() {
      morphTok++
      savingTok++
      disarmCoach()
      clearNotifDraw()
      hideSpotlight()
      input?.removeEventListener("input", onInput)
      input?.removeEventListener("keydown", onKeydown)
      input?.removeEventListener("focus", onFocus)
      input?.removeEventListener("blur", onBlur)
      sendBtn?.removeEventListener("click", onSendClick)
      root.removeEventListener("mouseenter", onEnter)
      root.removeEventListener("mouseleave", onLeave)
      root.removeEventListener("click", onClick)
      document.removeEventListener("keydown", onDocKey)
      backdrop.removeEventListener("click", onBackdropClick)
      coachHandlers.forEach((off) => off())
      window.removeEventListener("resize", onResize)
      vv?.removeEventListener("resize", onViewportResize)
      vv?.removeEventListener("scroll", onViewportScroll)
      followTok++
      opts.scrollEl?.removeEventListener("scroll", onScroll)
      document.removeEventListener("scroll", onScroll, true)
      ro?.disconnect()
      backdrop.remove()
      coachDim.remove()
      coachBlur.remove()
    },
  }
}

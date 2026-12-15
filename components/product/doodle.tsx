import * as React from "react"
import lottie from "lottie-web"


// The design-system doodle Lotties: ink-outlined motifs whose shapes carry the
// `.primary` (outline) / `.secondary` (fill) classes, so every consumer colors
// them with CSS tokens (see kit.css .bp-analyzing__rocket, launcher.css
// .launcher__mherolottie). Each JSON wraps the raw animation in `.data` with
// intro/loop frame markers: the intro reveals once, then the loop runs.
//
// ============================ HOW TO COLOUR ONE ============================
// Two rules, and both of them have bitten:
//
// ★ SINCE 2026-10-07 THE RULES LIVE IN ONE PLACE: every <DoodleLottie> root
//    wears `bp-doodle`, and kit.css ("DOODLE COLOUR") colours it. A seat's own
//    class is for its SIZE. Do not write `.primary` / `.secondary` rules per seat
//    again: that is how five seats drifted (two restated the opacity, three did
//    not, and one pinned every stroke to 3px). The rules the base encodes:
//
// 1. ON A PLAIN SURFACE: ink outline (`.primary`, the foreground, at the
//    artwork's OWN stroke widths: the main lines are ~3.45 and the fine lines
//    `.primary.finesse` ~1.4, and the difference is the drawing), and the BRAND
//    fill (`.secondary`) at 80% when the brand is a COLOUR, at 50% when it is
//    the neutral grey. Bal, 2026-10-07: the fill is the darker green, not the
//    light one; 2026-10-08: on the neutral's near-black at 80% the lines drown,
//    so the fill's opacity is derived from the brand's chroma in kit.css (the
//    two numbers are `--bp-doodle-fill` / `--bp-doodle-fill-neutral`), and the
//    Customize picker, a client build and dark mode all land right by themselves.
//
// 2. ON A COLOURED BAND, THE FILL IS THE BAND'S FOREGROUND AT 20%, NOT THE
//    BRAND (Bal, 2026-08-28). A header band is already painted the brand, so a
//    brand fill on it is invisible and the drawing reads as a bare outline. On
//    colour the pair becomes the band's own foreground: `.primary` at 80%,
//    `.secondary` at 20% — a light line drawing with a soft knock-out, correct
//    on any brand without the seat knowing which brand it is. Add
//    `bp-doodle--on-color` to the seat (or put it under a `[data-bar="dark"]`
//    band, which the rule reads on its own).
//
// 3. ALWAYS RESTATE `fill-opacity` / `stroke-opacity`. The library normalization
//    bakes `o: 16` into every `.secondary` shape, and lottie writes that out as a
//    presentation ATTRIBUTE — so a rule that sets only the colour is multiplied
//    down by it (an intended 80% lands at 13%, the "very light green") and the
//    fill silently does not exist. The base rule puts the alpha in the COLOUR and
//    takes the attribute back to 1; any override must do the same.
// ===========================================================================
//
//   rocket     the firework launching (the "working on it" mark)
//   confetti   the confetti burst (approval milestones)
//   applause   hands clapping (a finished deliverable)
//   cheers     champagne flutes (a list ready to review)
//   balloons   party balloons (a step approved, the next one opening)
//   check      the approved check in a ring (a confirmation: connected, installed, live)
//   signal     the network hub (a signal / pulse: tracking, a feed collecting)
//   growth     the growing bar chart (measurement, results coming in)
//   megaphone  the marketing-campaign megaphone (a campaign kicking off)
//   speedometer the gauge sweeping up (a measure, a score, a read in progress)
//   magnifier  the zoom-search glass (something being read or inspected)
//   document   the sheet of findings (a report, a written result)
//   consultation two people talking (a call, a walkthrough, being taken through it)
//   strategy   the play drawn on a clipboard (a plan agreed before the work)
//   workflow   boxes wired to an approved check (a build running to a finish)
//   trend      the framed chart with a rising arrow (a number compounding)
//   filter     the funnel cone (what pours IN at the top against what comes out)
//   question   the '?' in a speech bubble (a user who does not know what to do)
//   cart       the shopping trolley (a purchase, or one that never happens)
//   exit       a figure walking out through a door (someone leaving for good)
//   todo       the checked to-do list (a checklist, and the tour laid over a product)
//   dashboard  the table of rows in a browser window (a dashboard, empty or full)
//   teamwork   two people under one idea (a team building the thing together)
//   tap        a hand tapping the screen of a phone (using the product itself)
//   target     an arrow landing in the bullseye (the one moment that counts)
//   feedback   a hand sliding two chat bubbles (a message written to someone)
//   plane      the paper plane leaving (a message sent)
//
// The last seven came out of the same Lordicon doodle-motif set as the rest
// (the library lives in the legacy repo's assets/lottie/illustrations) and were
// wrapped to this file's shape by reading their own `in-reveal` and `default:*`
// markers, so the intro/loop frames are the artwork's, not guessed. The wrapper
// rule is written down once, in components/web/motifs/README.md:
//   introStart 0 · introEnd ip - 10 · loopStart ip · loopEnd op
// strategy / workflow / trend were added 2026-08-29 for /discovery's three steps.
// todo / dashboard / teamwork joined on 2026-08-30 for /about's proof row, which
// could not reuse /discovery's three (Bal: "two of them are the same as the ones
// on the Book and Discovery call page, which we don't want to reuse — we've used
// the same type of section in another place on the website"). Sources:
// `529-to-do-list`, `31-table-sheet-spreadsheet`, `531-team-work`, wrapped by the
// same rule. ★ `teamwork` and the [client] nav's `motifs/team.json` are the SAME
// drawing under two names in two families — [client]'s is a hover motif in a nav
// row on the other site, this one is a played doodle in an OL section. Same
// arrangement as `funnel` / `filter`: named apart because they are used apart.
// `filter` (2026-08-29) is `doodle-motif-17-funnel-tools-utensils`, the CONE, and
// it came from a different copy of the same Lordicon library (the archived
// blueprint site) because the set in loop-design-system-legacy does not carry it.
// Same normalization, same wrapper rule.
//
// ★ IT IS NOT THE [client] NAV'S `funnel` MOTIF, which is a bar chart stepping
// DOWN. Two drawings, both about funnels, and they are named apart on purpose:
// the falling bars stand for the funnels FEATURE, this cone is the object. The
// bar chart was tried in /pricing's guarantee band for an hour and pulled (Bal):
// beside the rising bars on the metric next to it, it read as the same
// illustration used twice.
type DoodleData = {
  data: object
  introStart: number
  introEnd: number
  loopStart: number
  loopEnd: number
  /** the frame to HOLD at rest, when the take does not end where it began.
   *  Defaults to `loopStart`; see the note on `hold` below. */
  restFrame?: number
}

/* ★ THE ARTWORK LOADS ON DEMAND (2026-09-05). These twenty-seven Lottie files
   used to be imported statically, which bundled 3.9 MB of animation data into
   ONE chunk that every consumer of this module pulled in; and because the
   site's agent dock is one of those consumers, every marketing page paid about
   200 KB (compressed) for drawings most of them never show, the 404 page
   included. Each file is now its own `import()`, which Vite splits into its own
   chunk, fetched the moment a doodle MOUNTS. So a page loads exactly the
   drawings it places, and it starts loading them at mount rather than at play:
   a doodle that reveals on scroll has its data long before anyone reaches it.
   `loadDoodle` caches the promise, so a name is fetched once per page however
   many seats show it.

   Static import() calls, not a computed path: Vite can only split what it can
   see (the rule motifs.tsx already follows for the nav doodles). The names and
   what each drawing stands for are documented in the header comment above.

   ★ `tap` and `target` were ADDED 2026-09-01 for /product's What You Get, act
   one (`signal` read as a diagram, `magnifier` as inspection; Bal). `feedback`
   and `plane` were ADDED 2026-09-02 for act four, where the three lifecycle
   cards became three CHANNELS: `feedback` is the hand writing into a chat
   bubble, `tap` the phone the notification lands on, `plane` the message
   leaving. `feedback` IS THE SAME DRAWING AS components/web/motifs/feedback.json
   under the same name in the other family; nothing on the site shows both. */
const LOADERS = {
  bulb: () => Promise.reject(new Error("left out of the public copy")),
  rocket: () => Promise.reject(new Error("left out of the public copy")),
  confetti: () => Promise.reject(new Error("left out of the public copy")),
  applause: () => Promise.reject(new Error("left out of the public copy")),
  cheers: () => Promise.reject(new Error("left out of the public copy")),
  balloons: () => Promise.reject(new Error("left out of the public copy")),
  check: () => Promise.reject(new Error("left out of the public copy")),
  signal: () => Promise.reject(new Error("left out of the public copy")),
  growth: () => Promise.reject(new Error("left out of the public copy")),
  megaphone: () => Promise.reject(new Error("left out of the public copy")),
  speedometer: () => Promise.reject(new Error("left out of the public copy")),
  magnifier: () => Promise.reject(new Error("left out of the public copy")),
  document: () => Promise.reject(new Error("left out of the public copy")),
  consultation: () => Promise.reject(new Error("left out of the public copy")),
  strategy: () => Promise.reject(new Error("left out of the public copy")),
  workflow: () => Promise.reject(new Error("left out of the public copy")),
  trend: () => Promise.reject(new Error("left out of the public copy")),
  filter: () => Promise.reject(new Error("left out of the public copy")),
  question: () => Promise.reject(new Error("left out of the public copy")),
  cart: () => Promise.reject(new Error("left out of the public copy")),
  exit: () => Promise.reject(new Error("left out of the public copy")),
  todo: () => Promise.reject(new Error("left out of the public copy")),
  dashboard: () => Promise.reject(new Error("left out of the public copy")),
  teamwork: () => Promise.reject(new Error("left out of the public copy")),
  tap: () => Promise.reject(new Error("left out of the public copy")),
  target: () => Promise.reject(new Error("left out of the public copy")),
  feedback: () => Promise.reject(new Error("left out of the public copy")),
  plane: () => Promise.reject(new Error("left out of the public copy")),
  /* ---- ★ FIVE OF THE NAV'S OWN MOTIFS, ADDED 2026-09-09 for [client].com's
     "What's inside" row, which shows the SIX THINGS THE PRODUCT MENU LISTS and
     therefore has to show the six drawings the menu lists them with.

     They are IMPORTED FROM THE OTHER FAMILY'S FOLDER, not copied into this one.
     The two families are the same normalized Lordicon doodle-motif format (see
     the header comment, and `feedback`, which has lived in both for months) —
     what differs is the BEHAVIOUR each wrapper gives a file, and behaviour is
     the wrapper's, not the JSON's. A nav row wants hover (<Motif>); a ruled row
     wants the relay (<DoodleLottie>). Same drawing, two seats, one file.

     The sixth is `target` above, which this family already had. ---- */
  map: () => Promise.reject(new Error("left out of the public copy")),
  gauge: () => Promise.reject(new Error("left out of the public copy")),
  funnel: () => Promise.reject(new Error("left out of the public copy")),
  clipboard: () => Promise.reject(new Error("left out of the public copy")),
  screen: () => Promise.reject(new Error("left out of the public copy")),
  /* ★ THREE MORE OF THE NAV'S, 2026-09-24, when the Product menu grew A/B
     tests, the attention map and the Chrome extension (Bal) and the homepage's
     "What's inside" row grew the same three cells. Same arrangement: the nav's
     file, imported, not copied. */
  layers: () => Promise.reject(new Error("left out of the public copy")),
  eye: () => Promise.reject(new Error("left out of the public copy")),
  puzzle: () => Promise.reject(new Error("left out of the public copy")),
} as const

export type DoodleName = keyof typeof LOADERS

/* What a file does not say about itself. Every JSON above already wraps its
   animation in `.data` with the intro/loop markers (see the header comment),
   except where this table says otherwise. */
const SHAPE: Partial<Record<DoodleName, Partial<DoodleData> & { raw?: true }>> = {
  /* the raw Lordicon export, so its markers live here */
  confetti: { raw: true, introStart: 0, introEnd: 60, loopStart: 70, loopEnd: 190 },
  /* ★ RESTS ON ITS TAKE'S LAST FRAME, not its first — see `restFrame` above.
     130 is exactly where a hover-take lands, so rest and post-take are the same
     image, which is the invariant every other doodle here satisfies for free. */
  exit: { restFrame: 130 },
}

const loaded = new Map<DoodleName, Promise<DoodleData>>()

/** The data for one doodle, fetched once per page and shared by every seat. */
function loadDoodle(name: DoodleName): Promise<DoodleData> {
  let p = loaded.get(name)
  if (!p) {
    p = LOADERS[name]().then((mod) => {
      const file = (mod as { default: unknown }).default
      const shape: Partial<DoodleData> & { raw?: true } = SHAPE[name] ?? {}
      const { raw, ...over } = shape
      const base = raw ? ({ data: file } as DoodleData) : (file as DoodleData)
      return { ...base, ...over }
    })
    loaded.set(name, p)
  }
  return p
}

/** What a caller gets once a `loop={false}` doodle has finished drawing itself
 *  in and is holding the finished drawing. It exists so a GROUP of doodles can
 *  be choreographed from outside — /discovery runs its three as a relay, one
 *  take at a time, and that needs someone other than the doodle to say when. */
export interface DoodleHandle {
  /** play the artwork's own take once, then hold again. `done` fires at the end
   *  of it — or immediately, without animating, under reduced motion. */
  playOnce(done?: () => void): void
  /** THE WAY OUT (2026-10-21, the map's loader; Bal: "transition in, loop
   *  once, and then transition out"): once the loop under way has come round
   *  (so the take is never cut mid-air), the intro plays BACKWARDS and the
   *  drawing is gone; `done` fires then. These files have no exit of their
   *  own, and the reveal reversed is the same drawing leaving the way it
   *  came. Under reduced motion, at once. */
  leave(done?: () => void): void
}

/** mount a doodle into `container`; returns the cleanup.
 *
 *    default        intro once, then the take on an endless loop
 *    loop: false    intro once, then HOLD the finished drawing. `onReady` then
 *                   hands out a <DoodleHandle> so a caller can play the take on
 *                   its own clock, and is called again with null on teardown.
 *    still          one resting frame, no motion at all
 */
/* `onReady` is handed the handle once a `loop: false` doodle holds its finished
   drawing; a LOOPING doodle hands it out as its intro starts, so a host can ask
   it to leave at any point (the handle waits for the right moment itself). */
type MountOpts = { loop?: boolean; still?: boolean; onReady?: (h: DoodleHandle | null) => void }

function mountDoodle(container: HTMLElement, name: DoodleName, opts?: MountOpts) {
  /* the ONE colour rule rides the container (kit.css "DOODLE COLOUR"), on this
     path too: the conversation engine mounts the waiting marks through here,
     not through the React component, and without the class the writing mark
     drew in the file's own baked white (2026-10-07). */
  container.classList.add("bp-doodle")
  /* the data may not be here yet (see LOADERS): mount the moment it is, unless
     the caller has already torn this down, in which case do nothing at all */
  let cancelled = false
  let dispose: (() => void) | null = null
  loadDoodle(name).then(
    (D) => {
      if (cancelled) return
      dispose = mountLoaded(container, D, opts)
    },
    () => {
      /* a fetch that fails is a doodle that never appears; nothing else on the
         page depends on one, so there is nothing to report */
      const seat = container.closest<HTMLElement>(".bp-thinking__bulb")
      if (seat) seat.style.display = "none"
    },
  )
  return () => {
    cancelled = true
    dispose?.()
  }
}

function mountLoaded(container: HTMLElement, D: DoodleData, opts?: MountOpts) {
  const anim = lottie.loadAnimation({
    container,
    renderer: "svg",
    loop: false,
    autoplay: false,
    animationData: D.data,
  })
  const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches

  /* THE THREE PHASES, tracked because ONE `complete` event has to mean three
     different things: the intro finishing, a commanded take finishing, and the
     endless loop coming round (which is not an end at all). Without this the
     relay's take would be read as an intro and the doodle would start looping
     forever the moment it was played once. */
  let phase: "intro" | "held" | "once" | "out" = "intro"
  let onceDone: (() => void) | null = null
  /* asked to leave: the callback for when the drawing is gone */
  let asked = false
  let outDone: (() => void) | null = null
  const out = () => {
    phase = "out"
    anim.loop = false
    anim.playSegments([D.introEnd, D.introStart], true)
  }

  /* the rest pose: normally the first frame of the take, i.e. the finished
     drawing. goToAndStop counts from the animation's own in-point (these files
     start at the take), so pin the segment to that one frame and render its
     frame 0 — an absolute frame number lands past the out-point and renders
     blank.

     ★ `restFrame` EXISTS BECAUSE THE FIRST FRAME IS NOT ALWAYS THE FINISHED
     DRAWING (Bal, 2026-08-30). The design assumes a take that ends on the same
     image it starts on — true of most of these files and flatly false of
     `exit`, whose take is a figure walking THROUGH a door: frame 70 is him
     mid-fade, a ghost, and only frame 130 has him solid again. The card sat at
     rest showing a half-transparent drawing and only looked right after you
     hovered it. A doodle whose take does not close its own loop names the frame
     it should rest on instead.

     Checked the same way the /discovery motifs were: every candidate rendered
     at its intro end, its loopStart and its loopEnd, side by side. Of the five
     the Fit Check seats, only `exit` disagreed with itself. */
  const rest = D.restFrame ?? D.loopStart
  const hold = () => {
    anim.loop = false
    anim.setSegment(rest, rest + 1)
    anim.goToAndStop(0, true)
  }

  const handle: DoodleHandle = {
    playOnce(done) {
      // reduced motion: the caller still gets its callback, so a relay built on
      // this keeps its bookkeeping straight instead of stalling on a promise
      // that never resolves. Nothing moves.
      if (reduce || phase === "once") return void done?.()
      phase = "once"
      onceDone = done ?? null
      anim.loop = false
      anim.playSegments([D.loopStart, D.loopEnd], true)
    },
    leave(done) {
      if (reduce || opts?.still || phase === "out") return void done?.()
      asked = true
      outDone = done ?? null
      /* holding still (loop: false, after the intro): nothing to wait for; a
         loop or a take under way finishes first (loopComplete / complete) */
      if (phase === "held" && !anim.loop) out()
    },
  }

  const settle = () => {
    phase = "held"
    hold()
    opts?.onReady?.(handle)
  }

  const onDom = () => {
    if (reduce || opts?.still) return settle()
    if (opts?.loop !== false) opts?.onReady?.(handle)
    anim.playSegments([D.introStart, D.introEnd], true)
  }
  /* the endless loop came round: the moment to leave, if asked */
  anim.addEventListener("loopComplete", () => {
    if (asked && phase === "held") out()
  })

  const onComplete = () => {
    if (phase === "out") {
      phase = "held"
      asked = false
      const done = outDone
      outDone = null
      return done?.()
    }
    if (phase === "intro") {
      if (opts?.loop === false) return settle()
      anim.loop = true
      anim.playSegments([D.loopStart, D.loopEnd], true)
      phase = "held"
      return
    }
    if (phase === "once") {
      /* NO re-park here. The take ends on the same finished drawing it starts
         on (checked frame by frame across all three of /discovery's motifs), so
         leaving it where it landed is the same image without the one-frame
         jump a goToAndStop would put in the middle of a relay. */
      phase = "held"
      const done = onceDone
      onceDone = null
      done?.()
      if (asked) out()
    }
  }

  anim.addEventListener("DOMLoaded", onDom)
  anim.addEventListener("complete", onComplete)
  return () => {
    opts?.onReady?.(null)
    anim.destroy()
  }
}

/** a doodle Lottie in a box. Three behaviours, all of them mountDoodle's:
 *
 *    default        intro once, then the hover loop forever
 *    loop={false}   intro once, then HOLD the finished drawing
 *    still          one resting frame, no motion at all
 *
 *  `loop={false}` is what a marketing three-up wants and the default is not
 *  (Bal, 2026-08-29, /discovery). These files are Lordicon `hover-*` motifs: the
 *  loop is the HOVER take, and a hover take erases the drawing and redraws it —
 *  measured across the loop, a third of the frames of `strategy` are a blank
 *  clipboard. That is correct under a pointer and wrong on a page, where three of
 *  them looping out of phase means one mark is always half-drawn. Drawing itself
 *  in once and holding is the same artwork without that.
 *
 *  Colour it via CSS on the className: `.primary { stroke }` /
 *  `.secondary { fill; stroke }`. */
function DoodleLottie({
  name,
  className,
  style,
  still,
  loop,
  hover,
  hoverRef,
  onReady,
}: {
  name: DoodleName
  className?: string
  /** the seat's own inline style. It exists for one reason: a doodle that takes
   *  part in a staggered build-in needs its `--d` delay ON the element, and the
   *  reveal class is already going through `className`. */
  style?: React.CSSProperties
  still?: boolean
  /** false = play the intro, then hold the finished drawing (no endless loop) */
  loop?: boolean
  /** THE TAKE PLAYS ON HOVER (2026-08-30). It draws itself in once, holds the
   *  finished drawing, and replays only while a pointer enters `hoverRef` —
   *  which is usually NOT this box: the check's report puts a small doodle in the
   *  corner of a card and plays it when the CARD is hovered, so the drawing
   *  belongs to the card rather than being a thing to aim at. Implies loop=false.
   *  Under reduced motion `playOnce` is already a no-op, so nothing moves. */
  hover?: boolean
  /** what has to be hovered. Defaults to the doodle's own box. */
  hoverRef?: React.RefObject<HTMLElement | null>
  /** handed the <DoodleHandle> once the intro is done (and null on teardown), so
   *  a parent can play this doodle's take on its own clock. `loop={false}` only. */
  onReady?: (h: DoodleHandle | null) => void
}) {
  const ref = React.useRef<HTMLDivElement>(null)
  const handle = React.useRef<DoodleHandle | null>(null)
  /* onReady is kept in a ref rather than in the dep list: a parent that passes an
     inline arrow would otherwise re-run this effect on every render, which
     destroys and re-mounts the lottie and restarts the drawing-in. */
  const ready = React.useRef(onReady)
  ready.current = onReady
  React.useEffect(() => {
    const el = ref.current
    if (!el) return
    return mountDoodle(el, name, {
      still,
      loop: hover ? false : loop,
      onReady: (h) => {
        handle.current = h
        ready.current?.(h)
      },
    })
  }, [name, still, loop, hover])

  // the hover host: bind once, replay the take on entry. A second enter while a
  // take is running is ignored by `playOnce`, so a pointer moving around inside
  // the card cannot stack takes on top of each other.
  React.useEffect(() => {
    if (!hover) return
    const host = hoverRef ? hoverRef.current : ref.current
    if (!host) return
    const play = () => handle.current?.playOnce()
    host.addEventListener("pointerenter", play)
    return () => host.removeEventListener("pointerenter", play)
  }, [hover, hoverRef])
  /* `bp-doodle` is the ONE colour rule (kit.css): ink outline at the artwork's
     own stroke widths, the brand fill on a plain surface (80% for a colour, 50%
     for the neutral grey, derived from the brand's chroma). A seat adds its
     own class only for SIZE, or for the on-colour pair (`bp-doodle--on-color`). */
  return <div ref={ref} className={className ? `bp-doodle ${className}` : "bp-doodle"} style={style} aria-hidden="true" data-still={still || undefined} />
}

/* ============================================================================
   THE RELAY — a GROUP of doodles taking it in turns, one take at a time.

   Every doodle here is a Lordicon `hover-*` motif whose take ERASES the drawing
   and redraws it, so several of them looping freely means one mark is always
   half-drawn. Mounted with `loop={false}` they draw themselves in together and
   then hold; this hook is the clock that walks the take along them, the first
   handing to the second, the second to the third, the last back to the first.
   ONE is ever moving, and every seat the eye is not on holds a finished drawing.

   Pass each seat's `onReady` back with its index (`(h) => onReady(i, h)`); the
   chain starts when the last handle arrives, and reduced motion leaves every
   drawing at rest.

   ★ THE WEB TIER HAS ITS OWN COPY of this, in components/web/RuledRow.tsx,
   written first and doing one more thing: it gates the chain on the row being
   ON SCREEN, because a marketing page is scrolled past. This is the same clock
   without that gate, living in the module that owns <DoodleHandle>; when the
   ruled row is next opened, it should take this and pass its observer in.
   ========================================================================== */
export function useDoodleRelay(count: number, gapMs = 260, leadMs = 900) {
  const handles = React.useRef<(DoodleHandle | null)[]>([])
  /* state, not a ref: the effect below has to re-run when the last seat arms */
  const [armed, setArmed] = React.useState(0)
  const onReady = React.useCallback((i: number, h: DoodleHandle | null) => {
    handles.current[i] = h
    setArmed(() => handles.current.filter(Boolean).length)
  }, [])

  React.useEffect(() => {
    if (count < 2 || armed < count) return
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return
    let dead = false
    let timer: number | undefined
    let at = 0
    /* the guard is re-checked INSIDE the completion callback too: a take already
       playing runs to its end (a lottie stopped mid-frame is a half-drawn mark),
       so the one in flight at teardown must not restart the chain when it lands */
    const tick = () => {
      if (dead) return
      const h = handles.current[at]
      if (!h) return
      h.playOnce(() => {
        if (dead) return
        at = (at + 1) % count
        timer = window.setTimeout(tick, gapMs)
      })
    }
    timer = window.setTimeout(tick, leadMs)
    return () => {
      dead = true
      window.clearTimeout(timer)
    }
  }, [count, armed, gapMs, leadMs])

  return onReady
}

export { DoodleLottie, mountDoodle, loadDoodle }

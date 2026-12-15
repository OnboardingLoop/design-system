import * as React from "react"
import { flushSync } from "react-dom"

import { cn } from "@/lib/utils"
import { Icon, type IconName } from "../base/icon"
import { Checkmark } from "../base/checkmark"
import { IconButton } from "../base/icon-button"
import { Input } from "../base/input"
import { Textarea } from "../base/textarea"
import { Checkbox } from "../base/checkbox"
import { Button, SEND_ICON_SIDE, buttonVariants } from "../base/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../base/select"
import { Dropdown, DropdownTrigger, DropdownContent, DropdownCheckItem, DropdownItem } from "./dropdown"
import { Choices } from "./choices"
import { FileField } from "./file-field"
import { AttachChip, type Attachment } from "./attach-chip"
import { DoodleLottie, mountDoodle, type DoodleName } from "./doodle"
import { PagerDots } from "./pager-dots"
import { Progress } from "./progress"
import { createLauncher, type LauncherApi, type LauncherState } from "./launcher-engine"

// payloads the launcher's extra modal flows emit on save (mapped by the host to
// its own domain models — a Context Engine document / a team member)
export type ContextSubmit = { name: string; description: string; type: string; fileName: string | null; clients: string[] }
export type MemberSubmit = { email: string; role: string; features: string[] }

// ============================================================
// The agent LAUNCHER — the entry point to the agent-led layer.
// ONE fixed card + one persistent floating agent PNG that MORPH between six
// states (default / input / modal / saving / notif / coach). React renders all
// six blocks (with real DS components inside); launcher-engine.ts owns the
// imperative FLIP geometry + build-in/out sequencing + spotlight (mirrors the
// convo-engine / conversation.tsx split). Foundational build-out/in law: one
// element, one motion — never separate elements that swap or jump.
// ============================================================

// The resting-pill CONTENT — "Ask <agent>" (or a custom `label`) + a ⌘K hint.
// SHARED by the standalone LauncherPill and the full Launcher's default state, so
// the resting pill can never drift between them: one markup, one set of classes
// (styled in launcher.css) → one font, and one flexible content model. `label`
// overrides "Ask <agent>" entirely (the pill isn't always "Ask <name>"); `seq`
// tags the parts for the full Launcher's engine build-in/out sequencing. Because
// the engine measures this content's width, any label just sizes the pill to fit.
function LauncherResting({
  agentName,
  label,
  kbd = "⌘K",
  badge,
  seq,
}: {
  agentName?: string
  label?: React.ReactNode
  kbd?: string
  /** ANYTHING IN THE ⌘K HINT'S SEAT, and it wins over it. The hint tells you
   *  how to open the card, which is the right thing to say when the card is a
   *  command palette; a launcher that is a way through to PEOPLE has something
   *  truer to put there ([client] V3's "Online"). It is a node, not a
   *  string, so a caller hands in the house <StatusBadge> rather than this
   *  growing a tone of its own. */
  badge?: React.ReactNode
  seq?: boolean
}) {
  const seqAttr = seq ? { "data-seq": true } : {}
  return (
    <span className="launcher__cta">
      <span className="launcher__ask" {...seqAttr}>
        {label ?? `Ask ${agentName ?? ""}`.trim()}
      </span>
      {badge ? (
        <span className="launcher__badge" {...seqAttr}>
          {badge}
        </span>
      ) : kbd ? (
        <span className="launcher__kbd" {...seqAttr}>
          {kbd}
        </span>
      ) : null}
    </span>
  )
}

/* ============================================================================
   THE AGENT IS A TEAM — one face at rest, five on hover.
   The launcher's avatar is a single persistent element that TRAVELS between the
   card's states (see .launcher__av); this is that same element with a row of
   people in it instead of one drawing, so nothing about the morph changes: the
   row rides from the resting pill to the composer's line as one piece.

   ★ THE RESTING PILL SHOWS ONE PERSON (Bal, 2026-09-08). The other four are
   stacked exactly behind the lead, and they SLIDE OUT FROM BEHIND HIM as the
   card opens — so the pill is still one face at one size, and the desk is what
   opening it reveals. That fan is CSS on `--i` (each face's index), keyed on the
   card's state, so it rides the same morph rather than running a clock of its
   own. Left-on-top stacking is what makes it read as sliding out from under
   him rather than from over him.
   ========================================================================== */
export type LauncherFace = {
  src: string
  /** the person, for the alt text and the title */
  name: string
  /** THE FACE THE RESTING PILL SHOWS, and the one the other four slide out from
   *  behind. Drawn FIRST whatever its place in the roster, because the fan opens
   *  out from under whoever is in front. Defaults to the first face. */
  lead?: boolean
  /** THE FACE A HEADER BAND NAMES — the modal, a notification, a coach mark.
   *  Those surfaces carry a name beside the picture, so the one face they have
   *  room for has to be the person that name belongs to, which is not
   *  necessarily the one on the pill: [client] V3 rests on the desk's own face
   *  and hands you to whoever is free. Defaults to the lead. */
  speaker?: boolean
}

function LauncherFaces({ faces }: { faces: LauncherFace[] }) {
  /* the lead leads: the row is re-ordered so the person the pill shows is the
     one the other four slide out from behind */
  const ordered = React.useMemo(() => {
    const i = faces.findIndex((f) => f.lead)
    return i > 0 ? [faces[i], ...faces.filter((_, n) => n !== i)] : faces
  }, [faces])
  return (
    <div className="launcher__av launcher__faces" aria-hidden="true">
      {ordered.map((f, i) => (
        <span
          key={f.src + i}
          className="launcher__face"
          /* --i is the fan: at rest each face is pulled back --i steps onto the
             lead's seat. z descends so the lead paints over the rest. */
          style={{ "--i": i, zIndex: ordered.length - i } as React.CSSProperties}
          title={f.name}
          data-speaker={f.speaker ? "" : undefined}
        >
          <img src={f.src} alt="" draggable={false} />
        </span>
      ))}
    </div>
  )
}

// The resting pill AS A PROGRESS BAR: the agent is working on something long
// (a report building, a list discovering) and the pill shows it: the label,
// the percentage, and a track under them. Hand it to <Launcher label> (with
// kbd="" so the ⌘K hint steps aside) while the work runs; the engine re-measures
// the pill to fit. Fixed-width so the pill never jitters as the number ticks.
function LauncherProgress({ label, value, width = 236 }: { label: React.ReactNode; value: number; width?: number }) {
  const v = Math.max(0, Math.min(100, value))
  return (
    <span className="launcher__prog" style={{ width }} data-slot="launcher-progress" data-value={Math.round(v)}>
      <span className="launcher__prog-row">
        <span className="launcher__prog-label">{label}</span>
        <span className="launcher__prog-pct">{Math.round(v)}%</span>
      </span>
      <span className="launcher__prog-track bp-bar">
        <span className="launcher__prog-fill bp-bar__fill" style={{ width: `${v}%` }} />
      </span>
    </span>
  )
}

// The resting pill on its own — the DEFAULT state as a static, standalone
// component (docked bottom-centre of a content area). The full morph machine is
// <Launcher> below; this is handy where only the resting entry point is wanted.
// Both render <LauncherResting>, so they stay identical.
function LauncherPill({
  agentName = "Bal",
  avatarSrc,
  kbd = "⌘K",
  label,
  className,
  ...props
}: React.ComponentProps<"button"> & { agentName?: string; avatarSrc?: string; kbd?: string; label?: React.ReactNode }) {
  return (
    <button
      type="button"
      data-slot="launcher"
      className={cn(
        "relative inline-flex h-[68px] cursor-pointer items-center rounded-[34px] [corner-shape:superellipse(1.5)] border border-border bg-card pr-4 pl-[70px] shadow-card transition-shadow hover:shadow-lift",
        className
      )}
      {...props}
    >
      {/* lift the disc by the canvas headroom (height - width) so it sits centred in the pill,
          head breaking out the top — matches .launcher__av in the full Launcher */}
      {avatarSrc && (
        <img src={avatarSrc} alt="" className="pointer-events-none absolute top-2 left-[14px] block w-[51px] [transform:translateY(calc(-100%+51px))]" />
      )}
      <LauncherResting agentName={agentName} label={label} kbd={kbd} />
    </button>
  )
}

/* A MOVING AVATAR — the same `.launcher__av` seat, playing instead of drawn.
   Muted + playsInline + loop is what lets it autoplay at all on iOS and in
   Chrome; `poster` is the still, so the seat is never empty while the first
   frame loads. A reader who asked for stillness gets the poster and nothing
   moving: the video cannot be paused from CSS, so the effect does it. */
function AvatarLoop({
  webm,
  mp4,
  disc,
  poster,
}: {
  webm?: string
  mp4?: string
  disc?: boolean
  poster?: string
}) {
  const ref = React.useRef<HTMLVideoElement>(null)
  React.useEffect(() => {
    const v = ref.current
    if (!v) return
    const still = window.matchMedia("(prefers-reduced-motion: reduce)")
    const apply = () => {
      if (still.matches) v.pause()
      else void v.play().catch(() => {})
    }
    apply()
    still.addEventListener("change", apply)
    return () => still.removeEventListener("change", apply)
  }, [])
  return (
    <video
      ref={ref}
      className={cn("launcher__av", disc && "launcher__av--disc")}
      poster={poster}
      autoPlay
      loop
      muted
      playsInline
      aria-hidden="true"
    >
      {webm && <source src={webm} type="video/webm" />}
      {mp4 && <source src={mp4} type="video/mp4" />}
    </video>
  )
}

const TIMER_RING_D =
  "M20 39 L13 39 A12 12 0 0 1 1 27 L1 13 A12 12 0 0 1 13 1 L27 1 A12 12 0 0 1 39 13 L39 27 A12 12 0 0 1 27 39 L20 39 Z"

function TimerRingButton({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" className="notif__close" data-seq aria-label="Dismiss" onClick={onClick}>
      <span className="notif__x">
        <Icon name="x" size={16} />
      </span>
      <svg className="notif__timer" viewBox="0 0 40 40" aria-hidden="true">
        <path className="notif__timer-ring" pathLength={1} d={TIMER_RING_D} />
      </svg>
    </button>
  )
}

/** what the walkthrough footer renders for the active coach step. `action` is
 *  a DO-IT step: the spotlit control takes the click, so there is no Next. */
export type CoachStepView = { index: number; total: number; nextLabel?: string; prevLabel?: string; hasPrev: boolean; skipLabel?: string; hasSkip: boolean; action?: boolean }

export type CoachTarget = {
  ref: React.RefObject<HTMLElement | null>
  side: "left" | "top"
  title: string
  desc: string
}

type LauncherProps = {
  agentName?: string
  /** the agent's role line, shown beside the name in the setup-hero header */
  agentRole?: string
  /** overrides the "Ask <agent>" resting label (the pill isn't always "Ask <name>") */
  label?: React.ReactNode
  /** the agent is busy on a long build (the pill wears a progress bar): the
   *  resting pill stops being an entry point — hover / click / ⌘K do NOT
   *  morph it into the composer until the work is done */
  busy?: boolean
  /** what the resting pill opens INTO (default "input", the composer). "modal"
   *  is the launcher whose whole job is ONE question, where the pill is the CTA:
   *  hover no longer expands it, and click / ⌘K float it straight up into the
   *  modal. "link" is a pill that GOES somewhere and opens nothing — it never
   *  morphs, and a click on it calls `onEntry`. See the engine's own note. */
  entry?: "input" | "modal" | "link"
  /** what a click on an `entry="link"` pill does. Ignored in the other modes. */
  onEntry?: () => void
  /** A BARE RESTING PILL (Bal, 2026-10-11, the system's dock): at rest the
   *  pill shows no face and no hint, only its `label`, which the host fills
   *  with live controls (a page's Back / Step N of M / Next); with nothing in
   *  the label (`.launcher__slot:empty`) the pill is not shown at rest at all.
   *  The face still rides out for every modal, notification and coach mark.
   *  Pair it with `entry="link"`, so the pill never opens a composer. */
  bareRest?: boolean
  /** where Send takes the card: back into the pill (default), or "modal",
   *  straight up into the modal in one move (see the engine's `sendTo`). */
  sendTo?: "default" | "modal"
  avatarSrc?: string
  /** A MOVING avatar, in place of the still one. Some agents have a recorded
   *  loop rather than a drawing (OnboardingLoop's marketing dock, 2026-08-28 —
   *  the same clip the activation audit runs). Given this, `avatarSrc` is the
   *  poster and the reduced-motion still, so a caller always supplies both.
   *  `disc` rounds it, for a square recording rather than the standalone
   *  floating canvas the drawn avatars use. */
  avatarVideo?: { webm?: string; mp4?: string; disc?: boolean }
  /** THE AGENT IS A TEAM (see <LauncherFaces>): a row of real people in the one
   *  avatar's seat, each wearing a presence dot. It REPLACES `avatarSrc` in the
   *  resting pill and the composer; the modal/notif/coach states still show one
   *  face, because a header band has room for a person, not a crowd. */
  team?: LauncherFace[]
  kbd?: string
  /** what sits where the ⌘K hint does, when this launcher has something truer
   *  to say there (see <LauncherResting>) */
  badge?: React.ReactNode
  /** the content region the pill docks to (bottom-centre) */
  dockRef: React.RefObject<HTMLElement | null>
  /** the region the modal/saving centres on + the blur covers (defaults to dockRef) */
  regionRef?: React.RefObject<HTMLElement | null>
  /** the surface that scrolls under the fixed launcher (re-docks on its scroll) */
  scrollRef?: React.RefObject<HTMLElement | null>
  /** coach-mark targets (their DOM refs) */
  coaches?: CoachTarget[]
  /** the "New Dashboard" access options */
  accessOptions?: string[]
  /** which modal the "modal" state renders. The host flips this (before calling
   *  openModal) to reuse the ONE morphing card for every flow: create a dashboard,
   *  pin a card, add a Context Engine document, invite a team member, or show an
   *  agent message (a heads-up with a single Dismiss). */
  modalMode?: "create" | "pin" | "context" | "team" | "message" | "ask"
  /** the message-mode content (title in the modal header, body + Dismiss below);
   *  `icon` swaps the header glyph per message (defaults to sparkles).
   *  `setup` swaps the standard header for the SETUP-HERO header (the DS's
   *  filled band: avatar + name/role, title, completed progress + count pill)
   *  and lists its checked tasks in the body; `celebrate` plays the confetti
   *  Lottie (~160px) at the top of the content area. */
  message?: {
    title: string
    body: string
    icon?: IconName
    dismissLabel?: string
    celebrate?: boolean
    /** `gone` folds the progress bar away once it has filled (the
     *  celebration band: the bar runs to its end, then leaves) */
    setup?: { title: string; done: number; total: number; tasks: string[]; gone?: boolean }
    /** the filled hero band WITHOUT title/progress: `message` is the band's
     *  headline, `sub` the copy under it, both riding beside the optional
     *  Lottie (hero.lottie, or the celebrate confetti when none is given).
     *  `art` puts a host-supplied graphic in the Lottie's slot instead (an
     *  illustration per product, say); it wins over `lottie` when both are set.
     *  headline/sub take nodes, so a host that keeps ONE face (see `face`) can
     *  hand in an element that animates its own content changes in place. */
    hero?: {
      message: React.ReactNode
      sub?: React.ReactNode
      lottie?: DoodleName
      art?: React.ReactNode
      /** THE CELEBRATION BAND (Bal, 2026-10-15, the end of a part and the
       *  end of a map: "different from all the other modals and ... a little
       *  bit more special"): everything centred. The engine's avatar sits
       *  large in the middle of the band's top (the agent column's own size),
       *  the name and role under it, the headline a size up, the sub under
       *  that; the doodle leaves the band and stands at the top of the
       *  content, centred (.launcher__mlottie), over the host's body. */
      center?: boolean
      /** the centred doodle at the avatar's size (68) instead of the seat's
       *  128 (Bal, 2026-10-21, the map over a welcome: "a little bit big") */
      small?: boolean
    }
    /** a CUSTOM body: a host component rendered in place of the plain body +
     *  Dismiss (a question with option cards, a multi-step picker). It gets
     *  `close` (morph the launcher back to its pill) and `relayout` (re-measure
     *  after its content changes size, e.g. a step change). */
    Content?: React.ComponentType<{ close: () => void; relayout: () => void }>
    /** pagination dots under the body (a two-step modal): 0-based `index` of `total` */
    pager?: { index: number; total: number }
    /** the modal width for this message (defaults to 400) */
    width?: number
    /** false = a milestone the visitor must answer: no close X, Escape and
     *  the backdrop don't dismiss it (only its own buttons move on) */
    closable?: boolean
    /** what the blur lies over and the card centres on: the launcher's region
     *  (the default), or the WHOLE WINDOW, chrome included, for a question that
     *  has to be answered before anything else can be touched. Pair it with
     *  `closable: false`. */
    cover?: "region" | "window"
    /** identity of the modal's FACE, for the swap below. Two messages carrying
     *  the same `face` are treated as one modal whose values changed, so the
     *  card holds still and the body keeps its state instead of reverse-building
     *  out and back in. Give it to a modal the host mutates in place (a product
     *  switch that only moves the headline, the copy and the price) and animate
     *  those parts yourself; leave it off and the field-by-field compare below
     *  decides, which is what every existing caller gets. */
    face?: string
  }
  /** THE ASK FACE (modalMode "ask", Bal, 2026-09-27): the composer AS a modal.
   *  The card floats up to the centre of its region over the blur, with the
   *  agent in the header (the engine's avatar, bigger than the standard
   *  modal's, the name and role, and `title`, the question the agent asks,
   *  "What can I do for you?" by default), the "Ask me anything" field and
   *  its Send in a well in the middle, and `prompts` under it: the common
   *  questions, as buttons. A click feeds a prompt's `query` (its label when
   *  none) into the field and sends it. Three words to a label. The docked
   *  pill is untouched: hover still grows it into the composer; a host opens
   *  this face on purpose (flip `modalMode`, then `openModal()`), from a
   *  "New conversation" button say. */
  ask?: LauncherAsk
  /** Add Context modal: the "type of context" options + the clients it can scope to */
  contextTypes?: { value: string; label: string }[]
  contextClients?: string[]
  /** confirm an Add Context save (runs after the saving fill lands) */
  onSaveContext?: (v: ContextSubmit) => void
  /** Add Team Member modal: the role options + the confirm callback */
  teamRoles?: { value: string; label: string }[]
  onInviteMember?: (v: MemberSubmit) => void
  /** the live dashboards a card can be pinned to (pin mode's picker) */
  dashboards?: { id: string; name: string }[]
  /** confirm a pin: the chosen dashboard names (runs after the saving fill lands) */
  onPinConfirm?: (dashboardNames: string[]) => void
  /** jump the open pin modal to the create-dashboard modal (picker's "New Dashboard") */
  onSwitchToCreate?: () => void
  /** staged card attachments shown as chips in the composer (host-owned) */
  attachments?: Attachment[]
  /** the attachment chips' glyph (paperclip by default; a preset that frames
   *  attaching as editing-through-chat passes "pencil") */
  attachIcon?: "paperclip" | "pencil"
  onRemoveAttachment?: (index: number) => void
  onNewChat?: (text: string, attachments?: Attachment[]) => void
  /** a NEW board was named and saved: its `view` is the Snapshot / Live choice
   *  made in the same modal, which the board then keeps (nothing pinned to it
   *  later re-asks). */
  onSaveDashboard?: (name: string, view: DashView) => void
  /** receive the engine API (drive states from a parent control bar) */
  onReady?: (api: LauncherApi | null) => void
  /** the card MORPHED: "default" | "input" | "modal" | "saving" | "notif" |
   *  "coach". For a host that keeps state ABOUT the open card and has to let go
   *  of it when the card closes — the [client] dock carries two different modal
   *  messages and resets to its own the moment the card is back in its pill,
   *  however it got there (its buttons, the X, Escape, the backdrop). The engine
   *  has always reported this; it just was not handed on. */
  onState?: (state: LauncherState) => void
  // ---- SEARCH capability (opt-in). When `searchMode` is on, the composer acts as a
  // command-palette: the send button is dropped, the resting agent avatar is hidden
  // while expanded, and `resultsSlot` renders a results list ABOVE the field. All of
  // this is gated, so the demo/agent usage (no search props) is unchanged. ----
  /** the composer placeholder (defaults to "Ask me anything…") */
  placeholder?: string
  /** QUICK ACTIONS above the composer field: the two or three things this
   *  workspace expects to be asked for, offered as real buttons instead of
   *  waiting to be typed. They build in with the rest of the composer (the
   *  engine staggers every [data-seq] in the block) and the row is dropped
   *  entirely in searchMode, where the space belongs to results. */
  actions?: LauncherAction[]
  /** a FOOTNOTE under the field: the caveat this agent comes with, small and
   *  quiet. It aligns with the field rather than with the avatar, because it is
   *  a note about what you are typing into, and the card grows upward to make
   *  room for it (it is docked to the bottom edge). */
  note?: React.ReactNode
  /** turn the composer into a search palette (see above) */
  searchMode?: boolean
  /** the results list rendered above the field (host-owned; only shown in searchMode) */
  resultsSlot?: React.ReactNode
  /** fired on every keystroke with the live query */
  onQuery?: (value: string) => void
  /** move the host's result highlight (ArrowDown = +1 / ArrowUp = -1) */
  onNav?: (dir: 1 | -1) => void
  /** commit the highlighted result on Enter (return true if handled) */
  onCommit?: () => boolean
}

/** the ask face's content (see LauncherProps.ask) */
export type LauncherAsk = {
  title?: React.ReactNode
  placeholder?: string
  /** the buttons under the field: a prompt feeds its `query` (its label when
   *  none) into the field and sends it; one with `onClick` does its own thing
   *  instead (Bal, 2026-10-13: the system's View Sample Map, Contact Bal, Book
   *  a Call). `icon` slides in on hover (the house revealIcon). */
  prompts?: { label: string; query?: string; icon?: IconName; onClick?: () => void }[]
}

/** one quick action above the composer. `variant` is the DS button's, so a row
 *  reads as a hierarchy (tertiary, then secondary, then the primary one). */
export type LauncherAction = {
  label: string
  variant?: "primary" | "secondary" | "tertiary" | "ghost"
  icon?: IconName
  onClick?: () => void
  /** an action that OPENS rather than does: the button becomes the trigger for a
   *  panel that drops UP out of it (the launcher is bottom-docked, so there is
   *  no room below). The launcher owns the trigger and the placement; whatever
   *  is handed in here is the panel's whole content, so a caller can put its own
   *  menu in it. A chevron is drawn for it automatically. */
  menu?: React.ReactNode
  /** how wide that panel is allowed to be (default: at least the trigger) */
  menuWidth?: number
}

/* The two ways a saved board can read its data, with the agency portal's own
   one-liners VERBATIM: "Freezes data" and "Keeps updating". Longer rewrites of
   them kept creeping back in (a sentence each here, another pair in the portal
   preset) and turned a two-option pick into a paragraph (Bal, 2026-08-27). This
   is THE list: a caller that needs one option disabled maps over it, it does not
   re-type the strings. */
export const DASHBOARD_VIEW_OPTS = [
  // the glyphs, not letters: a board's view is a THING (a photograph, a pulse),
  // and the same two icons mark the saved board's row in the nav afterwards, so
  // the choice and its result read as one idea (Bal, 2026-08-27)
  { value: "snapshot", label: "Snapshot", icon: "camera" as const, desc: "Freezes data" },
  { value: "live", label: "Live", icon: "activity" as const, desc: "Keeps updating" },
]

/** the glyph a saved board wears for the view it was created with */
export const DASH_VIEW_ICON = { snapshot: "camera", live: "activity" } as const
export type DashView = keyof typeof DASH_VIEW_ICON
const VIEW_OPTS = DASHBOARD_VIEW_OPTS

function Launcher({
  agentName = "Bal",
  agentRole,
  label,
  busy = false,
  entry,
  onEntry,
  bareRest = false,
  sendTo,
  avatarSrc,
  avatarVideo,
  team,
  badge,
  kbd = "⌘K",
  dockRef,
  regionRef,
  scrollRef,
  coaches,
  accessOptions = ["Only myself", "My team", "Everyone"],
  modalMode = "create",
  message,
  ask,
  contextTypes = [],
  contextClients = [],
  onSaveContext,
  teamRoles = [],
  onInviteMember,
  dashboards = [],
  onPinConfirm,
  onSwitchToCreate,
  attachments = [],
  attachIcon,
  onRemoveAttachment,
  onNewChat,
  onSaveDashboard,
  onReady,
  onState,
  placeholder,
  actions,
  note,
  searchMode = false,
  resultsSlot,
  onQuery,
  onNav,
  onCommit,
}: LauncherProps) {
  const rootRef = React.useRef<HTMLDivElement>(null)
  const apiRef = React.useRef<LauncherApi | null>(null)
  /* THE FOOTNOTE'S HEIGHT, published to CSS. The avatar is anchored to the
     card's BOTTOM in the input state (so a staged attachment chip stacks above
     it instead of shoving it up), which means a note under the composer would
     leave the avatar sitting beside the note rather than beside the field. This
     is what it has to be raised by, and the note wraps, so it is measured
     rather than guessed. */
  const noteRef = React.useRef<HTMLParagraphElement>(null)
  /* ...AND THE COMPOSER ROW'S OWN TOP, for the same reason and to the same CSS.
     The avatar has to sit on the same line as the field and the send button
     (Bal, 2026-09-07: "the profile pic is sitting in a weird place"). Anchoring
     it to the card's BOTTOM could not do that: the disc's real position is the
     box bottom plus the canvas headroom (height - width, which the transform
     lifts), so with a footnote under the composer it landed ~9px low, beside the
     note rather than beside the field. Positioning by TOP is what the transform
     is written for — the disc then lands exactly at `top` — and the one number
     it needs is where the composer row starts, which moves with the quick-action
     row and any staged attachment chips and so has to be measured. */
  const composerRef = React.useRef<HTMLDivElement>(null)
  React.useLayoutEffect(() => {
    const root = rootRef.current
    if (!root) return
    const h = note ? (noteRef.current?.offsetHeight ?? 0) : 0
    root.style.setProperty("--note-h", h ? `${h}px` : "0px")
    root.style.setProperty("--composer-top", `${composerRef.current?.offsetTop ?? 0}px`)
  })
  const [lState, setLState] = React.useState<LauncherState>("default")
  /* WHICH quick action's drop-up is open (by label), or null. It is controlled
     here rather than left to <Dropdown>'s own state for two reasons: the engine
     has to be told to HOLD the composer open while a portaled panel has the
     cursor, and the panel has to be shut the instant the launcher leaves the
     composer for any other reason — a popup whose trigger has gone re-anchors to
     the top-left corner of the page. */
  const [menuOpen, setMenuOpen] = React.useState<string | null>(null)
  React.useEffect(() => {
    if (lState !== "input" && menuOpen) setMenuOpen(null)
  }, [lState, menuOpen])
  React.useEffect(() => {
    apiRef.current?.holdOpen(menuOpen != null)
  }, [menuOpen])
  // the walkthrough footer (dots + Previous / Next), fed by the engine's active
  // coach step; rendered by React so the buttons keep their reveal icons
  const [coachStep, setCoachStep] = React.useState<CoachStepView | null>(null)

  // the message actually RENDERED. A new message arriving while the modal is
  // already up (a modal that turns into the next one: the goals ask into the
  // working heads-up) never hard-cuts: the current parts reverse-build out,
  // the new message mounts, and its parts build in as a stagger. A change that
  // only moves the pager (a stepper advancing inside its own Content) applies
  // at once, so the body keeps its state and the dots ease along the row.
  const [shown, setShown] = React.useState(message)
  const modalRef = React.useRef<HTMLDivElement>(null)
  const buildInPending = React.useRef(false)
  React.useLayoutEffect(() => {
    if (message === shown) return
    const api = apiRef.current
    const block = modalRef.current
    const live = !!api && api.state === "modal" && modalMode === "message" && !!shown && !!message && !!block
    /* Is this the same modal with new values, or a different modal? An explicit
       `face` IS the answer (the host is telling us), otherwise the fields decide. */
    const declared = live && (!!shown!.face || !!message!.face)
    const sameFace = declared
      ? shown!.face === message!.face
      : live &&
        shown!.title === message!.title &&
        shown!.body === message!.body &&
        shown!.Content === message!.Content &&
        shown!.hero?.message === message!.hero?.message &&
        shown!.hero?.sub === message!.hero?.sub &&
        shown!.hero?.lottie === message!.hero?.lottie &&
        shown!.icon === message!.icon &&
        !!shown!.setup === !!message!.setup &&
        !!shown!.celebrate === !!message!.celebrate
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
    if (!live || sameFace || reduce) {
      setShown(message)
      // A same-face update keeps the card and its body state, but the new values
      // can still be taller or shorter (a longer headline, a different price), so
      // EASE the box to the new measure rather than leaving it at the old one.
      // Everything else here still snaps, exactly as before.
      if (live && sameFace) window.setTimeout(() => apiRef.current?.relayout({ animate: true }), 0)
      else if (live) window.setTimeout(() => apiRef.current?.relayout({ animate: false }), 0)
      return
    }
    const parts = Array.from(block!.querySelectorAll<HTMLElement>("[data-seq]"))
    parts.forEach((el, i) => {
      el.style.animationDelay = i * 18 + "ms"
      el.classList.remove("bp-anim-in", "bp-anim-rise", "bp-anim-out")
      void el.offsetWidth
      el.classList.add("bp-anim-out")
    })
    // remember the header's height so it can ease to its new one after the swap
    headH0.current = block!.querySelector<HTMLElement>(".launcher__mhead")?.getBoundingClientRect().height ?? null
    const t = window.setTimeout(() => {
      buildInPending.current = true
      setShown(message)
    }, 170)
    return () => window.clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [message])
  const headH0 = React.useRef<number | null>(null)
  React.useLayoutEffect(() => {
    if (!buildInPending.current) return
    buildInPending.current = false
    const block = modalRef.current
    if (!block) return
    const parts = Array.from(block.querySelectorAll<HTMLElement>("[data-seq]"))
    parts.forEach((el, i) => {
      el.style.animationDelay = i * 60 + "ms"
      el.classList.remove("bp-anim-in", "bp-anim-rise", "bp-anim-out")
      void el.offsetWidth
      el.classList.add(el.hasAttribute("data-scale") ? "bp-anim-in" : "bp-anim-rise")
    })
    // the box eases to the new measure (measured with the header at its natural
    // new height), then the header itself eases from its old height to the new
    // one, so a standard header MORPHS into the hero band and back
    const head = block.querySelector<HTMLElement>(".launcher__mhead")
    if (head) {
      // snap the header's padding/height to their new values for the measure
      // (the fill keeps easing); the height eases separately below
      head.style.height = ""
      head.style.transitionProperty = "background-color, color, border-color"
    }
    apiRef.current?.relayout({ animate: true })
    const h0 = headH0.current
    headH0.current = null
    if (head && h0 == null) head.style.transitionProperty = ""
    if (head && h0 != null) {
      const target = head.getBoundingClientRect().height
      if (Math.abs(target - h0) > 1) {
        head.style.height = h0 + "px"
        void head.offsetHeight
        head.style.transitionProperty = ""
        head.style.height = target + "px"
        window.setTimeout(() => {
          head.style.height = ""
        }, 460)
      } else head.style.transitionProperty = ""
    }
  }, [shown])

  // THE BAR FOLDED AWAY (setup.gone): the card's height was measured with the
  // bar still standing, so it eases to the room left once the fold has run
  // (Bal, 2026-10-16: "too much of a gap below the CTA")
  const barGone = !!shown?.setup?.gone
  React.useEffect(() => {
    if (!barGone) return
    const t = window.setTimeout(() => apiRef.current?.relayout({ animate: true }), 480)
    return () => window.clearTimeout(t)
  }, [barGone])

  // the celebration Lottie (message.celebrate): the confetti doodle mounts into
  // its slot whenever a celebratory message is shown, loops until it clears
  const lottieSlot = React.useRef<HTMLDivElement>(null)
  const celebrate = shown?.celebrate ?? false
  const celebrateSlotKey = `${celebrate}:${shown?.title ?? ""}:${!!shown?.hero}:${shown?.hero?.lottie ?? ""}:${!!shown?.setup}`
  React.useEffect(() => {
    const el = lottieSlot.current
    if (!el || !celebrate) return
    return mountDoodle(el, "confetti")
    // re-mount only when the slot itself changes (a new message / header kind),
    // not on a pager step inside the same message
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [celebrateSlotKey])

  // modal form (owned by React; the engine only drives the morph geometry)
  const [dashName, setDashName] = React.useState("")
  const [access, setAccess] = React.useState<string[]>([])
  const [view, setView] = React.useState<string | null>(null)
  const [pinTargets, setPinTargets] = React.useState<string[]>([]) // chosen dashboard names (pin mode)
  // Add Context form
  const [ctxName, setCtxName] = React.useState("")
  const [ctxDesc, setCtxDesc] = React.useState("")
  const [ctxType, setCtxType] = React.useState<string | null>(null)
  const [ctxFile, setCtxFile] = React.useState<string | null>(null)
  const [ctxClients, setCtxClients] = React.useState<string[]>([])
  const [ctxNoClient, setCtxNoClient] = React.useState(false)
  // Add Team Member form
  const [tmEmail, setTmEmail] = React.useState("")
  const [tmRole, setTmRole] = React.useState<string | null>(teamRoles[0]?.value ?? null)

  // the view picked in the create modal, held for the engine's save callback
  // (which fires after the fill, by which time the form has been reset)
  const pendingView = React.useRef<DashView>("snapshot")

  // the ASK face's field (React's own; the engine only sends). It grows like
  // the docked composer's, one to three lines, and the card re-measures to it.
  // A prompt button feeds its question in and sends it a beat later, so the
  // words are seen in the field before they go.
  const [askText, setAskText] = React.useState("")
  const askRef = React.useRef<HTMLTextAreaElement>(null)
  const feedTimer = React.useRef(0)
  const sendAsk = (text: string) => {
    if (!text.trim()) return
    window.clearTimeout(feedTimer.current)
    setAskText("")
    apiRef.current?.send(text)
  }
  const feedPrompt = (p: { label: string; query?: string }) => {
    const q = p.query ?? p.label
    setAskText(q)
    window.clearTimeout(feedTimer.current)
    feedTimer.current = window.setTimeout(() => sendAsk(q), 240)
  }
  React.useLayoutEffect(() => {
    const el = askRef.current
    if (!el) return
    el.style.height = "auto"
    el.style.height = askText ? Math.min(el.scrollHeight, 80) + "px" : ""
    if (lState === "modal") apiRef.current?.relayout({ animate: true })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [askText])
  // the face starts empty each time the card rises into it, and a prompt
  // mid-feed is dropped if the card leaves first
  React.useEffect(() => {
    if (lState !== "modal") {
      setAskText("")
      window.clearTimeout(feedTimer.current)
    }
  }, [lState])
  React.useEffect(() => () => window.clearTimeout(feedTimer.current), [])

  const isPin = modalMode === "pin"
  const isContext = modalMode === "context"
  const isTeam = modalMode === "team"
  const isMessage = modalMode === "message"
  /** a hero band with only the name row to show (see the head's class list) */
  const heroBare =
    isMessage && !!shown?.hero && !shown.setup && shown.hero.message == null && !shown.hero.sub && !shown.hero.lottie && !shown.hero.art && !celebrate
  const isAsk = modalMode === "ask"
  /** the celebration band (hero.center): centred, the avatar large */
  const heroCenter = isMessage && !!shown?.hero?.center
  const emailValid = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(tmEmail.trim())
  const saveEnabled = isPin
    ? pinTargets.length > 0
    : isContext
      ? // the client scoping only gates the save where clients exist (an agency
        // build); a customer build has no client list and no such field
        !!ctxName.trim() && !!ctxType && (contextClients.length === 0 || ctxNoClient || ctxClients.length > 0)
      : isTeam
        ? emailValid && !!tmRole
        : !!dashName.trim() && access.length > 0 && !!view

  // keep the newest callbacks + attachments reachable from the mount-only engine effect
  const cb = React.useRef({ onNewChat, onSaveDashboard, onReady, onState, coaches, attachments, onQuery, onNav, onCommit, onEntry })
  cb.current = { onNewChat, onSaveDashboard, onReady, onState, coaches, attachments, onQuery, onNav, onCommit, onEntry }
  // busy, readable live from the engine's mount-only listeners
  const busyRef = React.useRef(busy)
  busyRef.current = busy
  const entryRef = React.useRef(entry)
  entryRef.current = entry

  // sync staged attachments to the engine (enables send, keeps composer open, resizes)
  React.useEffect(() => {
    apiRef.current?.setAttachCount(attachments.length)
  }, [attachments])

  React.useEffect(() => {
    const root = rootRef.current
    const dock = dockRef.current
    if (!root || !dock) return
    const coachCfgs = (cb.current.coaches || [])
      .map((c) => (c.ref.current ? { el: c.ref.current, side: c.side, title: c.title, desc: c.desc } : null))
      .filter(Boolean) as { el: HTMLElement; side: "left" | "top"; title: string; desc: string }[]
    const api = createLauncher(root, {
      dockEl: dock,
      regionEl: regionRef?.current || undefined,
      scrollEl: scrollRef?.current || undefined,
      coaches: coachCfgs,
      isBusy: () => busyRef.current,
      entry: entryRef.current,
      onEntry: () => cb.current.onEntry?.(),
      sendTo,
      onNewChat: (t) => cb.current.onNewChat?.(t, cb.current.attachments),
      onSaveDashboard: (n) => cb.current.onSaveDashboard?.(n, pendingView.current),
      onState: (s) => {
        setLState(s)
        cb.current.onState?.(s)
      },
      // the walkthrough footer renders synchronously so the engine measures the
      // coach block with its dots + buttons in place
      onCoachStep: (st) => flushSync(() => setCoachStep(st)),
      // SEARCH hooks are wired ONLY in searchMode, so a plain agent composer keeps
      // native arrow-key caret motion + its default Enter-to-send behaviour.
      ...(searchMode
        ? {
            onQuery: (v: string) => cb.current.onQuery?.(v),
            onNav: (d: 1 | -1) => cb.current.onNav?.(d),
            onCommit: () => cb.current.onCommit?.() ?? false,
          }
        : {}),
    })
    apiRef.current = api
    cb.current.onReady?.(api)
    return () => {
      api.destroy()
      apiRef.current = null
      cb.current.onReady?.(null)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Reset the form each time the modal OPENS — the transition, not any render
  // while it sits open. The `teamRoles` dep is a fresh array on most parent
  // renders (the `= []` default), so gating on lState alone would re-run this
  // every render of an open modal: an infinite setState loop that also wipes
  // whatever the user is typing.
  const wasModal = React.useRef(false)
  React.useEffect(() => {
    const opening = lState === "modal" && !wasModal.current
    wasModal.current = lState === "modal"
    if (opening) {
      setDashName("")
      setAccess([])
      setView(null)
      setPinTargets([])
      setCtxName("")
      setCtxDesc("")
      setCtxType(null)
      setCtxFile(null)
      setCtxClients([])
      setCtxNoClient(false)
      setTmEmail("")
      setTmRole(teamRoles[0]?.value ?? null)
    }
  }, [lState, teamRoles])

  const handleSave = () => {
    if (isPin) {
      // NO progress bar. A filling bar is for something being BUILT (a board
      // created, a document saved); dropping a card onto a board that already
      // exists is instant, and a two-second bar in front of it is theatre
      // (Bal, 2026-08-27). Modal straight to toast.
      const names = pinTargets
      onPinConfirm?.(names)
      apiRef.current?.showNotification(
        "New pin created",
        names.length === 1 ? `Pinned to the ${names[0]} dashboard` : `Pinned to ${names.length} dashboards`
      )
      return
    }
    if (isContext) {
      const submit: ContextSubmit = {
        name: ctxName.trim(),
        description: ctxDesc.trim(),
        type: ctxType!,
        fileName: ctxFile,
        clients: ctxNoClient ? [] : ctxClients,
      }
      apiRef.current?.startSaveFlow({
        notifTitle: "Document saved",
        notifDesc: `"${submit.name}" was added to the Context Engine.`,
        onComplete: () => onSaveContext?.(submit),
      })
      return
    }
    if (isTeam) {
      const submit: MemberSubmit = { email: tmEmail.trim(), role: tmRole!, features: [] }
      apiRef.current?.startSaveFlow({
        notifTitle: "Invitation sent",
        notifDesc: `Invited ${submit.email} to the team.`,
        onComplete: () => onInviteMember?.(submit),
      })
      return
    }
    const name = dashName.trim()
    pendingView.current = (view as DashView) ?? "snapshot"
    apiRef.current?.startSaveFlow({
      name,
      notifTitle: "New dashboard created",
      notifDesc: `Your dashboard "${name}" has been saved.`,
    })
  }

  const toggleCtxClient = (name: string) =>
    setCtxClients((prev) => {
      const next = prev.includes(name) ? prev.filter((x) => x !== name) : [...prev, name]
      if (next.length) setCtxNoClient(false)
      return next
    })
  const pickNoClient = () => {
    setCtxNoClient(true)
    setCtxClients([])
  }

  const togglePin = (name: string) =>
    setPinTargets((prev) => (prev.includes(name) ? prev.filter((x) => x !== name) : [...prev, name]))

  return (
    <div
      className={cn("launcher", bareRest && "is-bare-rest", searchMode && "is-search", team && team.length > 0 && "is-team", isAsk && "is-ask", heroCenter && "is-hero-center")}
      ref={rootRef}
      data-busy={busy || undefined}
      data-state="default"
      data-modal-w={isAsk ? 700 : isContext || isTeam ? 468 : isMessage ? shown?.width ?? 400 : 368}
      data-locked={isMessage && shown?.closable === false ? "1" : undefined}
      data-cover={isMessage && shown?.cover === "window" ? "window" : undefined}
    >
      {team && team.length > 0 ? (
        <LauncherFaces faces={team} />
      ) : avatarVideo ? (
        <AvatarLoop {...avatarVideo} poster={avatarSrc} />
      ) : (
        <img className="launcher__av" src={avatarSrc} alt="" />
      )}

      {/* DEFAULT: the resting pill — the SAME <LauncherResting> the standalone
          LauncherPill renders, so the two can't drift. The engine measures its
          width (see measureDefaultW / relayout), so any label sizes the pill. */}
      <div className="launcher__block launcher__default">
        <LauncherResting agentName={agentName} label={label} kbd={kbd} badge={badge} seq />
      </div>

      {/* INPUT: the composer (auto-grow field + send), engine-wired */}
      <div className="launcher__block launcher__input">
        {attachments.length > 0 && (
          <div className="launcher__attachrow" data-seq>
            {attachments.map((a, i) => (
              <AttachChip key={i} att={a} icon={attachIcon} className="bp-attach--field" onRemove={() => onRemoveAttachment?.(i)} />
            ))}
          </div>
        )}
        {/* the quick actions sit ABOVE the field, in the order they are given:
            the row reads left to right as quietest to loudest, so the one thing
            the workspace most wants asked for is the primary at the end. */}
        {!searchMode && actions && actions.length > 0 && (
          <div className="launcher__actions" data-seq>
            {actions.map((a) =>
              a.menu ? (
                <Dropdown
                  key={a.label}
                  open={menuOpen === a.label}
                  onOpenChange={(o: boolean) => setMenuOpen(o ? a.label : null)}
                >
                  {/* the trigger IS the button: Popover.Trigger renders its own
                      <button>, wearing the DS button's classes. Handing it our
                      <Button> through `render` looked equivalent and was not:
                      the trigger's ref never reached the element, so the panel
                      had nothing to anchor to and never opened. */}
                  <DropdownTrigger
                    data-variant={a.variant ?? "secondary"}
                    className={cn(
                      buttonVariants({ variant: a.variant ?? "secondary", size: "sm" }),
                      "launcher__action gap-0"
                    )}
                  >
                    {a.label}
                    {/* the chevron is this button's REVEAL ICON, not a standing
                        glyph (Bal, 2026-09-07). The trigger cannot be a <Button>
                        — handing Popover.Trigger our component through `render`
                        loses the ref and the panel has nothing to anchor to — so
                        it wears the same `bp-reveal-slot` markup <Button> emits
                        for `revealIcon`, which is what keeps the two identical. */}
                    <span className="bp-reveal-slot bp-reveal-slot--trail bp-reveal-slot--sm">
                      <Icon name={a.icon ?? "chevron-up"} size={18} className="bp-reveal-ico" />
                    </span>
                  </DropdownTrigger>
                  {/* UP, because the launcher is docked to the bottom edge —
                      and hung off the CARD, not this button: anchored to the
                      trigger it opened "above" a button that sits 13px inside
                      the card, so it overlapped the card's own top edge instead
                      of clearing it (Bal, 2026-09-07). */}
                  <DropdownContent
                    side="top"
                    align="start"
                    anchor={rootRef}
                    sideOffset={10}
                    className="launcher__menu p-0"
                    positionerClassName="z-[70]"
                    style={a.menuWidth ? { width: a.menuWidth } : undefined}
                  >
                    {a.menu}
                  </DropdownContent>
                </Dropdown>
              ) : (
                <Button
                  key={a.label}
                  type="button"
                  size="sm"
                  variant={a.variant ?? "secondary"}
                  className="launcher__action"
                  onClick={a.onClick}
                  revealIcon={a.icon}
                >
                  {a.label}
                </Button>
              )
            )}
          </div>
        )}
        <div className="launcher__composer" ref={composerRef}>
          <div className="launcher__field" data-seq>
            <div className="launcher__field-control">
              <textarea className="launcher__input-field" rows={1} placeholder={placeholder ?? "Ask me anything…"} />
            </div>
          </div>
          {/* the DS Button: reveal-label secondary, sized (in launcher.css) to the field
              height so "Send" grows out the LEFT of the icon on hover. Engine-wired.
              Kept identical in searchMode (consistent with the agent composer); there the
              engine routes its click through onCommit to open the highlighted result. */}
          <Button
            type="button"
            variant="secondary"
            revealLabel="Send"
            revealIconSide={SEND_ICON_SIDE}
            aria-label="Send"
            className="launcher__send bp-ico-host"
            data-seq
          >
            <Icon name="send" size={20} loop="fly" />
          </Button>
        </div>
        {!searchMode && note && (
          <p className="launcher__note" data-seq ref={noteRef}>
            {note}
          </p>
        )}
        {/* SEARCH: results / answer render BELOW the composer (conventional command
            palette). The card is bottom-docked and grows upward, so the composer +
            avatar stay put and identical to the demo launcher — no chrome divergence. */}
        {searchMode && resultsSlot}
      </div>

      {/* MODAL: the ONE morphing modal, in create OR pin mode — a header + a body
          of real DS fields. Pin swaps the name+access fields for a dashboard picker. */}
      <div className="launcher__block launcher__modal" ref={modalRef}>
        {/* the ONE header element: it MORPHS between the standard header (icon +
            title) and the filled hero band (name/role, doodle + message) when a
            message swaps in place, its fill / padding easing while the parts
            inside build out and in; never two headers */}
        <div
          className={cn(
            "launcher__mhead",
            isMessage && (shown?.setup || shown?.hero) && "launcher__mhero",
            /* A BARE BAND (2026-10-07): a hero with nothing to say but who is
               speaking (message null, no sub, no drawing) carries the name row
               alone, centred, with the copy block and its gap left out; the
               system's sign-in face. */
            heroBare && "launcher__mhero--bare",
            heroCenter && "launcher__mhero--center",
            isAsk && "launcher__mask"
          )}
        >
        {isAsk ? (
          /* the ASK header (2026-09-27): the engine's avatar at the left, a size
             up from the standard modal's, the name and role over the question
             the agent asks, and the close ON THE NAME LINE (Bal: in the corner
             it sat too far out; on the band's centre line, too low), its right
             edge on the Send button's below. A white band with no rule under it. */
          <div className="launcher__askid" data-seq>
            <span className="launcher__askname">
              {agentName}
              {agentRole && <span className="launcher__askrole">{agentRole}</span>}
              <IconButton
                icon="x"
                motion="rotate"
                className="launcher__mclose"
                aria-label="Close"
                onClick={() => apiRef.current?.toDefault()}
              />
            </span>
            <h2 className="launcher__asktitle">{ask?.title ?? "What can I do for you?"}</h2>
          </div>
        ) : isMessage && (shown?.setup || shown?.hero) ? (
          /* the SETUP-HERO header: the filled band from the onboarding modal —
             the engine's avatar sits over its top-left, the name/role ride
             beside it, then the title and the completed progress + count pill.
             The `hero` variant is the same band without title/progress: just
             the message beside its working Lottie (the analysis heads-up). */
          <>
            <div className="launcher__mherotop" data-seq>
              <span className="launcher__mheroname">
                {agentName}
                {agentRole && <span className="launcher__mherorole">{agentRole}</span>}
              </span>
              {shown.closable !== false && (
                <IconButton
                  icon="x"
                  motion="rotate"
                  className="launcher__mclose bp-icon-btn--inverse"
                  aria-label="Close"
                  onClick={() => apiRef.current?.toDefault()}
                />
              )}
            </div>
            {shown.setup && (
              <h2 className="launcher__mherotitle" data-seq>
                {shown.setup.title}
              </h2>
            )}
            {/* the message rides IN the band, beside the celebration Lottie
                (recolored light so it reads over the filled header) */}
            {!heroBare && (
            <div className="launcher__mheromsg" data-seq>
              {/* ONE lottie, left-aligned: the hero's own doodle, or the
                  celebrate confetti when no doodle is named — never both */}
              {shown.hero?.art ? (
                <span className="launcher__mherolottie launcher__mherolottie--art">{shown.hero.art}</span>
              ) : shown.hero?.lottie && !heroCenter ? (
                <DoodleLottie name={shown.hero.lottie} className="launcher__mherolottie launcher__mherolottie--doodle" />
              ) : celebrate ? (
                <div ref={lottieSlot} className="launcher__mherolottie" aria-hidden="true" />
              ) : null}
              {shown.hero ? (
                /* the header pattern: a headline, then the copy under it */
                <span className="launcher__mherocopy">
                  <p className="launcher__mheroheadline">{shown.hero.message}</p>
                  {shown.hero.sub && <p className="launcher__mherosub">{shown.hero.sub}</p>}
                </span>
              ) : (
                <p>{shown.body}</p>
              )}
            </div>
            )}
            {shown.setup && (
              <div className={cn("launcher__mheroprog", shown.setup.gone && "is-gone")} data-seq>
                <span className="launcher__mherotrack">
                  <span
                    className="launcher__mherofill"
                    style={{ width: `${(shown.setup.done / Math.max(1, shown.setup.total)) * 100}%` }}
                  />
                </span>
                <span className="launcher__mheropill">
                  {shown.setup.done}/{shown.setup.total}
                </span>
              </div>
            )}
          </>
        ) : (
        <>
          <span className="launcher__mhdricon" data-seq>
            <Icon
              name={
                isPin
                  ? "pin"
                  : isContext
                    ? "brain"
                    : isTeam
                      ? "users"
                      : isMessage
                        ? shown?.icon ?? "sparkles"
                        : "layout-dashboard"
              }
              size={20}
             
            />
          </span>
          <h2 className="launcher__mtitle" data-seq>
            {isPin
              ? "Pin to Dashboard"
              : isContext
                ? "Add Context"
                : isTeam
                  ? "Invite Team Member"
                  : isMessage
                    ? shown?.title ?? "Heads up"
                    : "New Dashboard"}
          </h2>
          {/* the DS close button — the same IconButton the chat-panel header
              wears, so every close-with-an-X in the system is ONE component */}
          {!(isMessage && shown?.closable === false) && (
            <IconButton
              icon="x"
              motion="rotate"
              className="launcher__mclose"
              data-seq
              aria-label="Close"
              onClick={() => apiRef.current?.toDefault()}
            />
          )}
        </>
        )}
        </div>
        <div className="launcher__mbody">
          {isAsk && (
            <>
              {/* the composer, floating in the body (the well it first wore went
                  the same day, Bal): the SAME field and Send the docked composer
                  wears (their classes, so launcher.css sizes them the same),
                  minus the avatar, which is in the header. The field is React's
                  (the engine's own composer stays wired to the docked one);
                  Enter and the Send hand the text to the engine's send(). */}
              <div className="launcher__composer launcher__askcomposer" data-seq>
                <div className="launcher__field">
                  <div className="launcher__field-control">
                    <textarea
                      ref={askRef}
                      className="launcher__input-field launcher__ask-field"
                      rows={1}
                      placeholder={ask?.placeholder ?? placeholder ?? "Ask me anything…"}
                      value={askText}
                      onChange={(e) => setAskText(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && !e.shiftKey) {
                          e.preventDefault()
                          sendAsk(askText)
                        }
                      }}
                    />
                  </div>
                </div>
                <Button
                  type="button"
                  variant="secondary"
                  revealLabel="Send"
                  revealIconSide={SEND_ICON_SIDE}
                  aria-label="Send"
                  className="launcher__send launcher__ask-send bp-ico-host"
                  disabled={!askText.trim()}
                  onClick={() => sendAsk(askText)}
                >
                  <Icon name="send" size={20} loop="fly" />
                </Button>
              </div>
              {/* the common questions, as buttons: one click feeds and sends */}
              {ask?.prompts && ask.prompts.length > 0 && (
                <div className="launcher__askprompts" data-seq>
                  {ask.prompts.map((p) => (
                    <Button key={p.label} type="button" variant="secondary" className="launcher__askprompt" revealIcon={p.icon} onClick={() => (p.onClick ? p.onClick() : feedPrompt(p))}>
                      {p.label}
                    </Button>
                  ))}
                </div>
              )}
            </>
          )}
          {/* the celebration band's doodle, at the top of the content, centred
              (hero.center): the band gave it up for the avatar */}
          {heroCenter && shown?.hero?.lottie && (
            <div className="launcher__mfield launcher__mlottie-seat" data-seq>
              <DoodleLottie name={shown.hero.lottie} className={shown.hero.small ? "launcher__mlottie launcher__mlottie--small" : "launcher__mlottie"} />
            </div>
          )}
          {isMessage && shown?.Content ? (
            /* the host's own body (option cards, a stepper): it owns its CTAs,
               closes via `close`, and asks for a re-measure via `relayout`
               when its content changes size */
            <div className="launcher__mfield launcher__mcustom" data-seq>
              <shown.Content
                close={() => apiRef.current?.toDefault()}
                relayout={() => apiRef.current?.relayout({ animate: true })}
              />
            </div>
          ) : isMessage && ((celebrate && !shown?.hero) || shown?.setup || shown?.body) ? (
            <div className="launcher__mfield" data-seq>
              {celebrate && !shown?.setup && !shown?.hero && <div ref={lottieSlot} className="launcher__mlottie" aria-hidden="true" />}
              {shown?.setup ? (
                /* the finished checklist: every task checked AND struck, the
                   same done treatment the setup checklist itself wears */
                <div className="launcher__mtasks">
                  {shown.setup.tasks.map((t) => (
                    <span key={t} className="launcher__mtask">
                      <Checkmark filled size={18} />
                      {t}
                    </span>
                  ))}
                </div>
              ) : shown?.body ? (
                <p className="text-base leading-relaxed text-muted-foreground">{shown.body}</p>
              ) : null}
            </div>
          ) : isMessage || isAsk ? null : isPin ? (
            <div className="launcher__mfield" data-seq>
              {/* the dashboard picker: multi-select of the LIVE dashboards, with a
                  "New Dashboard" row that jumps to the create modal in place */}
              <Dropdown>
                <DropdownTrigger className="group/trigger bp-chev-host flex h-[34px] w-full items-center gap-2 rounded-[var(--ctl-radius)] [corner-shape:superellipse(1.5)] border border-[var(--ctl-line)] bg-[linear-gradient(180deg,var(--ctl-face),var(--ctl-face-2))] px-3.5 text-base font-medium text-[var(--ctl-ink)] shadow-[0_1px_2px_rgba(10,13,18,0.05)] outline-none transition-colors hover:border-[var(--ctl-line-hover)] data-[popup-open]:border-primary data-[popup-open]:shadow-[0_0_0_3px_var(--accent-tint)]">
                  <span className={cn("min-w-0 flex-1 truncate text-left", pinTargets.length === 0 && "text-muted-foreground")}>
                    {pinTargets.length === 0
                      ? "Choose a dashboard"
                      : pinTargets.length === 1
                        ? pinTargets[0]
                        : `${pinTargets.length} dashboards`}
                  </span>
                  <Icon name="chevron-down" size={18} className="bp-chev shrink-0 text-muted-foreground transition-transform duration-200 group-data-[popup-open]/trigger:rotate-180" />
                </DropdownTrigger>
                <DropdownContent align="start" positionerClassName="z-[130]" className="min-w-[var(--anchor-width)]">
                  <DropdownItem icon="plus" onClick={() => onSwitchToCreate?.()}>
                    New Dashboard
                  </DropdownItem>
                  {dashboards.map((d) => (
                    <DropdownCheckItem
                      key={d.id}
                      checked={pinTargets.includes(d.name)}
                      onCheckedChange={() => togglePin(d.name)}
                    >
                      {d.name}
                    </DropdownCheckItem>
                  ))}
                </DropdownContent>
              </Dropdown>
            </div>
          ) : isContext ? (
            <>
              <div className="launcher__mfield" data-seq>
                <span className="launcher__mlabel">Name</span>
                <Input value={ctxName} onChange={(e) => setCtxName(e.target.value)} placeholder="Document name" autoComplete="off" />
              </div>
              <div className="launcher__mfield" data-seq>
                <span className="launcher__mlabel">Description</span>
                <Textarea value={ctxDesc} onChange={(e) => setCtxDesc(e.target.value)} placeholder="What is this context, and when should the agent use it?" rows={2} />
              </div>
              <div className="launcher__mfield" data-seq>
                <span className="launcher__mlabel">Type of context</span>
                <Select value={ctxType} onValueChange={(v) => setCtxType(v as string)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Choose a type">
                      {(v) => contextTypes.find((t) => t.value === v)?.label}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent positionerClassName="z-[130]">
                    {contextTypes.map((t) => (
                      <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="launcher__mfield" data-seq>
                <span className="launcher__mlabel">Document</span>
                <FileField value={ctxFile} onChange={setCtxFile} accept=".pdf,.md,.markdown,application/pdf,text/markdown" placeholder="Upload a PDF or .md file" />
              </div>
              {contextClients.length > 0 && (
              <div className="launcher__mfield" data-seq>
                <span className="launcher__mlabel">Apply to clients</span>
                <div className="flex flex-col gap-0.5">
                  {contextClients.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => toggleCtxClient(c)}
                      className="flex items-center gap-2.5 rounded-lg [corner-shape:superellipse(1.5)] px-2 py-1.5 text-sm text-foreground transition-colors hover:bg-[var(--ctl-hover)]"
                    >
                      <Checkbox checked={ctxClients.includes(c)} aria-hidden tabIndex={-1} className="pointer-events-none" />
                      {c}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={pickNoClient}
                    className="flex items-center gap-2.5 rounded-lg [corner-shape:superellipse(1.5)] px-2 py-1.5 text-sm text-foreground transition-colors hover:bg-[var(--ctl-hover)]"
                  >
                    <Checkbox checked={ctxNoClient} aria-hidden tabIndex={-1} className="pointer-events-none" />
                    No specific client
                  </button>
                </div>
              </div>
              )}
            </>
          ) : isTeam ? (
            <>
              <div className="launcher__mfield" data-seq>
                <span className="launcher__mlabel">Email address</span>
                <Input type="email" value={tmEmail} onChange={(e) => setTmEmail(e.target.value)} placeholder="colleague@agency.com" autoComplete="off" />
              </div>
              <div className="launcher__mfield" data-seq>
                <span className="launcher__mlabel">Role</span>
                <Select value={tmRole} onValueChange={(v) => setTmRole(v as string)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Choose a role">
                      {(v) => teamRoles.find((r) => r.value === v)?.label}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent positionerClassName="z-[130]">
                    {teamRoles.map((r) => (
                      <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="launcher__mfield" data-seq>
                <span className="launcher__mlabel">Features accessible <span className="font-normal text-muted-foreground">(leave empty = all)</span></span>
                <Input placeholder="Search features…" autoComplete="off" />
              </div>
            </>
          ) : (
            <>
              <div className="launcher__mfield" data-seq>
                <Input
                  value={dashName}
                  onChange={(e) => setDashName(e.target.value)}
                  placeholder="Dashboard name"
                  autoComplete="off"
                />
              </div>
              <div className="launcher__mfield" data-seq>
                {/* multi-select access: the ONE dropdown (checkbox rows). Drops BELOW the
                    trigger like every other dropdown; stays open while ticking; the trigger
                    shows the comma-joined picks. The launcher is a fixed z-95 layer, so the
                    popup is bumped above it. */}
                <Dropdown>
                  <DropdownTrigger className="group/trigger bp-chev-host flex h-[34px] w-full items-center gap-2 rounded-[var(--ctl-radius)] [corner-shape:superellipse(1.5)] border border-[var(--ctl-line)] bg-[linear-gradient(180deg,var(--ctl-face),var(--ctl-face-2))] px-3.5 text-base font-medium text-[var(--ctl-ink)] shadow-[0_1px_2px_rgba(10,13,18,0.05)] outline-none transition-colors hover:border-[var(--ctl-line-hover)] data-[popup-open]:border-primary data-[popup-open]:shadow-[0_0_0_3px_var(--accent-tint)]">
                    <span className={cn("min-w-0 flex-1 truncate text-left", access.length === 0 && "text-muted-foreground")}>
                      {access.length ? access.join(", ") : "Who has access?"}
                    </span>
                    <Icon name="chevron-down" size={18} className="bp-chev shrink-0 text-muted-foreground transition-transform duration-200 group-data-[popup-open]/trigger:rotate-180" />
                  </DropdownTrigger>
                  <DropdownContent align="start" positionerClassName="z-[130]" className="min-w-[var(--anchor-width)]">
                    {accessOptions.map((o) => (
                      <DropdownCheckItem
                        key={o}
                        checked={access.includes(o)}
                        onCheckedChange={() => setAccess(access.includes(o) ? access.filter((x) => x !== o) : [...access, o])}
                      >
                        {o}
                      </DropdownCheckItem>
                    ))}
                  </DropdownContent>
                </Dropdown>
              </div>
            </>
          )}
          {/* Snapshot vs Live belongs to the BOARD, not to the card going onto
              it: a dashboard is one or the other and everything pinned to it
              inherits that. So the question is asked once, when the board is
              created, and never again when pinning (Bal, 2026-08-27). */}
          {!isContext && !isTeam && !isMessage && !isPin && !isAsk && (
            <div className="launcher__mfield" data-seq>
              <span className="launcher__mlabel">Choose a view</span>
              <Choices options={VIEW_OPTS} value={view} onValueChange={setView} />
            </div>
          )}
          {(isMessage && shown?.Content) || isAsk ? null : (
          <div className="launcher__mcta" data-seq>
            {isMessage ? (
              <Button variant="secondary" className="flex-1 justify-center" onClick={() => apiRef.current?.toDefault()}>
                {shown?.dismissLabel ?? "Dismiss"}
              </Button>
            ) : (
              <>
                <Button variant="secondary" onClick={() => apiRef.current?.toDefault()}>
                  Cancel
                </Button>
                <Button disabled={!saveEnabled} onClick={handleSave}>
                  {isPin ? "Pin" : isTeam ? "Send Invite" : "Save"}
                </Button>
              </>
            )}
          </div>
          )}
          {/* the pager always sits LAST (under the CTA row), so it holds its
              spot when a modal morphs into its next step */}
          {isMessage && shown?.pager && shown.pager.total > 1 && (
            <div className="launcher__mpager" data-seq>
              <PagerDots index={shown.pager.index} total={shown.pager.total} />
            </div>
          )}
        </div>
      </div>

      {/* SAVING: the house <Progress>, driven frame-by-frame by the engine through
          its data-slot handles (it used to be a hand-built twin of the same bar,
          two sizes bigger than the one in the sub-nav). */}
      <div className="launcher__block launcher__saving">
        <Progress className="launcher__progress" label="Saving" value={0} instant seq />
      </div>

      {/* NOTIF: the confirmation toast + a 4s dismiss ring. Positive (green) by
          default; a neutral tone (data-notif-tone, engine-set) is used for a
          reversible action like a delete, which pairs the trash glyph with an
          optional action button (e.g. Undo). */}
      <div className="launcher__block launcher__notif">
        <div className="notif__main">
          <div className="notif__row">
            <span className="notif__check" data-seq>
              <Icon name="circle-check" size={20} className="notif__ico notif__ico--positive" />
              <Icon name="trash" size={20} className="notif__ico notif__ico--neutral" />
              <Icon name="circle-minus" size={20} className="notif__ico notif__ico--warning" />
            </span>
            <span className="notif__title" data-seq>
              New dashboard created
            </span>
            <span className="notif__time" data-seq>
              Just now
            </span>
          </div>
          <div className="notif__desc" data-seq>
            Your dashboard has been saved.
          </div>
        </div>
        {/* optional action (e.g. Undo). Label + visibility are engine-driven (so
            the notif width measures right); the click runs the stored callback. */}
        <button type="button" className="notif__action" data-seq hidden onClick={() => apiRef.current?.runNotifAction()}>
          Undo
        </button>
        <TimerRingButton onClick={() => apiRef.current?.dismiss()} />
      </div>

      {/* COACH: the arrow tooltip that travels to a target over the spotlight, 6s ring.
          A WALKTHROUGH step (CoachCfg.step) swaps the ring for a footer of
          pagination dots + a Next button, both filled by the engine, and holds
          until Next is pressed (no auto-dismiss). */}
      <div className="launcher__block launcher__coach">
        <span className="coach__arrow" aria-hidden="true" />
        <div className="coach__main">
          <div className="coach__title" data-seq>
            Create Dashboards
          </div>
          <div className="coach__desc" data-seq>
            Create dashboards out of pinned data for yourself or to share with others.
          </div>
          <div className="coach__foot" data-seq hidden={!coachStep}>
            {/* dots only for a tour: a single tip has nothing to page (2026-10-12) */}
            {coachStep && coachStep.total > 1 && <PagerDots index={coachStep.index} total={coachStep.total} className="coach__dots" />}
            <span className="coach__btns">
              {/* THE WAY OUT OF A TOUR (2026-10-21): a quiet Skip, first in
                  the row, on every step that offers one; a DO-IT step's
                  only button until its escape shows */}
              {coachStep?.hasSkip && (
                <Button size="sm" variant="tertiary" className="coach__skip" onClick={() => apiRef.current?.coachSkip()}>
                  {coachStep.skipLabel ?? "Skip"}
                </Button>
              )}
              {coachStep?.hasPrev && (
                <Button size="sm" variant="tertiary" revealIcon="arrow-left" className="coach__prev" onClick={() => apiRef.current?.coachPrev()}>
                  {coachStep.prevLabel ?? "Previous"}
                </Button>
              )}
              {/* a DO-IT step has no Next: the spotlit element itself is the
                  button, and the dots alone say "you are in a tour" */}
              {!coachStep?.action && (
                <Button
                  size="sm"
                  className="coach__next"
                  revealIcon={coachStep && coachStep.index >= coachStep.total - 1 ? "circle-check" : "arrow-right"}
                  onClick={() => apiRef.current?.coachNext()}
                >
                  {coachStep?.nextLabel ?? "Next"}
                </Button>
              )}
            </span>
          </div>
        </div>
        <TimerRingButton onClick={() => apiRef.current?.dismiss()} />
      </div>
    </div>
  )
}

export { LauncherPill, LauncherProgress, Launcher }
export type { LauncherProps }

import type * as React from "react"
import type { IconName } from "@/components/base/icon"
import type { AgentDef } from "../skins"
import type { ConversationHandle } from "@/components/product/conversation"
import type { ContextSubmit, DashView, LauncherAction, LauncherFace } from "@/components/product/launcher"
import type { LauncherApi } from "@/components/product/launcher-engine"
import type { CardActionsValue, CardRef } from "./analytics-ui"
import type { Dashboard, DashboardHandlers } from "./analytics-dashboard"
import type { ContextDoc, TeamMember } from "./analytics-data"
import type { Attachment } from "@/components/product/attach-chip"
import type { DoodleName } from "@/components/product/doodle"

// ============================================================================
// DemoPreset — one "type of SaaS" the demo can load (Analytics, Project Mgmt,
// Health, Finance, CRM). A preset is CONTENT only; it never owns behavior, and
// it never owns branding. Branding is a property of the DEPLOY, not the content:
// the visitor's Customize choices skin the public demo, and a client record
// (clients.ts) skins a client build. So loading a preset changes the content,
// never the skin.
//
// The Demo renderer (DemoApp.tsx) owns all app STATE + behavior (chats,
// collection rows, launcher, travelling avatar, every handler) and is identical
// across presets. It reads the content below and paints it into the shared DS
// components. So a component change reaches every preset, and a new preset is
// just a new data file — no renderer fork.
//
// Most of a preset is plain data. Only the two genuinely-JSX pieces (the
// content-header actions and the content body) are render slots; they receive a
// DemoContext to reach the few shared handles they need.
// ============================================================================

/* the launcher's agent-message modal options: `celebrate` plays the confetti
   Lottie in the content area; `setup` swaps the header for the DS setup-hero
   band (title + completed progress) and lists the checked tasks in the body */
export type AgentMessageOpts = {
  icon?: IconName
  /** the plain-body modal's button label (defaults to "Dismiss") */
  dismissLabel?: string
  celebrate?: boolean
  setup?: { title: string; done: number; total: number; tasks: string[] }
  /** swap the standard header for the filled HERO band (no progress/tasks):
   *  `message` rides in the band beside the optional working Lottie, and the
   *  plain body copy keeps the area below (the portal's analysis heads-up) */
  /* mirrors <Launcher>'s own `message.hero` (launcher.tsx). It had drifted
     narrower than the thing it is passed to: `sub` and `art` were missing, so
     every caller that set a hero subline was a type error the build never ran
     (nothing in this repo typechecks in CI). */
  hero?: { message: React.ReactNode; sub?: React.ReactNode; lottie?: DoodleName; art?: React.ReactNode }
  /** a CUSTOM body component in place of the plain body + Dismiss (option
   *  cards, a stepper); receives `close` + `relayout` (see launcher.tsx) */
  Content?: React.ComponentType<{ close: () => void; relayout: () => void }>
  /** pagination dots under the body (a multi-step modal) */
  pager?: { index: number; total: number }
  /** the modal width (default 400) */
  width?: number
  /** false = no close X, and Escape / the backdrop don't dismiss it (a
   *  milestone the visitor must answer with one of its own buttons) */
  closable?: boolean
  /** identity of the modal's FACE: two messages sharing one keep the card still
   *  and the body's state; two different ones reverse-build across. */
  face?: string
}

export type NavBadge = { text: string; variant?: "new" | "default" }
// `locked` renders a quiet gray padlock in the row tail and disables the row (a
// feature the plan hasn't unlocked yet — the portal's nav is all-locked but
// Overview). `lockIcon` keeps the padlock even when the preset has a
// lockedBadge (the portal's Admin rows stay locks while Workspace wears badges).
export type NavItemDef = {
  id: string
  icon: IconName
  label: string
  badge?: NavBadge
  locked?: boolean
  lockIcon?: boolean
}
export type NavSection = { label: string; count?: number; items: NavItemDef[]; /** start rolled up */ defaultCollapsed?: boolean }

// A step in the sub-nav's onboarding checklist ([client]'s "Agent Set Up"). The
// first `open` step is the current one; everything before it reads as done.
// `Action` replaces the default Continue/Skip buttons in the open step (e.g. the
// portal's Begin/Skip pair on the snippet step); it receives the DemoContext so
// a step's CTA can reach the shared handles (start a chat, open a modal).
export type SetupStep = {
  id: string
  label: string
  description?: React.ReactNode
  Action?: React.ComponentType<SlotProps>
}

// A row in the sub-nav's savable collection (analytics: a dashboard). The row's
// display name is either a literal `name`, or, when it should track the deploy's
// client sites, a `siteIndex` the renderer resolves against the DemoIdentity (so
// no client site name is baked into a content file).
export type CollectionSeed = { id: string; name?: string; siteIndex?: number; count: number }
// A seeded conversation in Saved / Recent chats.
export type ChatSeed = { id: string; title: string; firstText: string; saved?: boolean }
// A row in the Context Engine footer group.
export type ContextItem = { icon: IconName; label: string; count: number }

// A coach-mark the launcher can spotlight. `target` names a shared ref the
// renderer owns; the preset supplies only the copy + which side to point from.
export type PresetCoach = {
  target: "collection" | "actions"
  side: "top" | "bottom" | "left" | "right"
  title: string
  desc: string
}

// The shared handles a preset's render slots may reach into. Kept deliberately
// small: a slot styles/composes content, the renderer owns the state.
export type DemoContext = {
  /** the selected primary-nav item id (the content body switches views on it) */
  navSelected: string
  /** select a primary-nav item (closes any open report / dashboard / special
   *  view) — the portal's Upgrade CTAs open its Pricing page this way */
  selectNav: (id: string) => void
  /** a generated report open in the content area (overrides the nav view) */
  activeReport: { id: string; name: string } | null
  /** the dashboard currently open in the content area (overrides nav + report) */
  selectedDash: Dashboard | null
  /** mutations the open dashboard's grid / banners / comments call */
  dashboardHandlers: DashboardHandlers
  /** the dashboard banner composer, opened from the content header's "Create banner" */
  bannerComposerOpen: boolean
  openBannerComposer: () => void
  closeBannerComposer: () => void
  /** open the launcher's save-to-collection modal (the content-header CTA) */
  openSaveModal: () => void
  /** the live collection rows (the portal's Dashboards group reads them to
   *  find the one it just made, and to know whether any exist yet) */
  dashboards: Dashboard[]
  /** create a collection item from a preset's OWN modal (the portal dresses
   *  the create-dashboard modal as a hero-band milestone, so it can't go
   *  through the launcher's built-in save modal). Returns the new id; pass
   *  `open: false` when a walkthrough wants the visitor to click into it. */
  createDashboard: (name: string, opts?: { open?: boolean; pin?: CardRef; view?: DashView }) => string
  /** open a collection item in the content area by id */
  selectDashboard: (id: string) => void
  /** the launcher's imperative API (morph states, relayout) */
  launcher: React.RefObject<LauncherApi | null>
  /** coach-mark target: the content-header actions cluster */
  actionsRef: React.RefObject<HTMLDivElement | null>
  /** the modal/blur region (the content column) */
  regionRef: React.RefObject<HTMLDivElement | null>
  /** where the docked launcher travels up from (content body) */
  dockRef: React.RefObject<HTMLDivElement | null>
  /** pin / attach state + handlers the content cards read (fed into the
   *  CardActionsProvider); the renderer owns the underlying state */
  cardActions: CardActionsValue
  /** true while a content view is loading (drives the skeleton loaders) */
  loading: boolean
  /** a full-content view that overrides nav / report / dashboard, or null */
  specialView: "context" | "settings" | null
  /** the active Settings tab (Personal / Connections / Team / Notifications) */
  settingsTab: string
  onSettingsTab: (t: string) => void
  /** the live Context Engine documents (shown in the Context Engine view) */
  contextDocs: ContextDoc[]
  /** the live team members (shown in Settings › Team) */
  teamMembers: TeamMember[]
  /** open the launcher's Add Context modal (also the Context Engine view's CTA) */
  openAddContext: () => void
  /** open the launcher's Invite Team Member modal (the Team tab's CTA) */
  openAddTeamMember: () => void
  /** rise the launcher into its agent-message modal (title + body + Dismiss) —
   *  the portal's first-rating "you just made me smarter" beat */
  showMessage: (title: string, body: string, opts?: AgentMessageOpts) => void
  /** start a scripted preset chat: leads with `text` as the user turn. With a
   *  `title`, the chat wears it verbatim, and a later call reuses the existing
   *  row (re-running the script fresh) instead of stacking duplicates — the
   *  portal's Snippet Installation CTA. */
  startChat: (text: string, opts?: { title?: string; attachments?: Attachment[] }) => void
  /** a send with the LAUNCHER's semantics (typed text + staged attachments):
   *  joins the active / tied conversation when the preset keeps one thread
   *  (sendToActive), else starts a new chat. A content control that "says"
   *  something into the conversation (feedback typed on a card). */
  send: (text: string, attachments?: Attachment[]) => void
  /** fold the open conversation out of view (it stays mounted and its script
   *  keeps running; any open shows it again): the work it narrates has landed */
  collapseChat: () => void
  /** expand the primary nav (a collapsed rail opens; a tour wants the rows) */
  expandNav: () => void
  /** the primary nav is folded to its rail right now */
  navFolded: boolean
  /** fold or unfold the primary nav WITHOUT pinning it: a page that wants the
   *  width (the portal's Experiments) folds it on the way in and gives it back
   *  on the way out, and the visitor's own toggle still rules in between */
  foldNav: (folded: boolean) => void
  /** open the agent home (column 2) if it is collapsed */
  openAgentHome: () => void
  /** open / close the Context Engine accordion in the agent home */
  setContextOpen: (open: boolean) => void
}

export type SlotProps = { ctx: DemoContext }

// The props an intake screen receives from the renderer: the resolved agent +
// brand (client record or Customize choice), and the handoff back to the demo.
export type IntakeScreenProps = {
  agent: AgentDef
  agentSrc: string
  brandName: string
  brandLogo?: string
  /** the logo asset is a full wordmark (render alone, no name text) */
  brandWordmark?: boolean
  onDone: () => void
}

export type DemoPreset = {
  // ---- picker + identity ----
  id: string // url slug, e.g. "analytics"
  label: string // picker label, e.g. "Analytics"
  tagline: string // picker one-liner
  pickerIcon: IconName
  status?: "ready" | "soon" // "soon" = a scaffolded stub

  // ---- column 1: primary nav ----
  brand: { mark: string; name: string; sub?: string }
  nav: NavSection[]
  /** the badge a locked nav row wears in place of the padlock (the portal's
   *  "Snippet required"); omit to keep the quiet gray lock icon */
  lockedBadge?: string
  /** a hook returning the LIVE locked-row badge (wins over lockedBadge) — the
   *  portal flips "Snippet required" to "Gathering Data" once the snippet is
   *  verified. Called unconditionally per mount, so hook order stays stable. */
  useLockedBadge?: () => string
  /** a hook returning LIVE per-row locks by nav id (wins over `locked` for the
   *  ids it names) — an onboarding nav that UNLOCKS section by section as the
   *  visitor advances. Same stable-per-mount rule. */
  useNavLocks?: () => Record<string, boolean>
  /** a hook returning LIVE per-row DONE marks by nav id: a completed onboarding
   *  section wears a green circle-check in its row tail (the Business report
   *  once approved). Same stable-per-mount rule. */
  useNavDone?: () => Record<string, boolean>
  /** a hook returning LIVE per-row HIDDEN flags by nav id: rows (and the
   *  sections they empty) leave the nav (an onboarding group that goes away
   *  once the onboarding is over). Same stable-per-mount rule. */
  useNavHidden?: () => Record<string, boolean>
  /** a hook returning LIVE per-row COUNTS by nav id: a neutral count chip in
   *  the row tail (Audience 1, Campaigns 1), or `{ n, tone: "success" }` for a
   *  green one (a live campaign). Locks / done marks / badges win. */
  useNavCounts?: () => Record<string, number | { n: number; tone?: "success" }>
  /** LIVE status pills in a nav row's tail, keyed by row id — the portal's
   *  Tracking row wearing "No Snippet" (warning, plug glyph) until the snippet
   *  is in and "Active" (success) after. A tag WINS over the plug / padlock /
   *  count, because a row that has something to say about its own state should
   *  say it rather than show generic chrome. On the collapsed rail the tag
   *  becomes a tinted dot on the icon. */
  useNavTags?: () => Record<string, { text: string; tone: "success" | "warning" | "info" | "destructive" | "neutral"; icon?: IconName } | undefined>
  /** LIVE tone for a rolled-up SECTION's count pill, keyed by section label:
   *  the count turns orange while something inside needs attention (the
   *  portal's Integrations group with no snippet installed). */
  useNavSectionTones?: () => Record<string, "success" | "warning" | undefined>
  /** a hook returning LIVE per-row CONNECT gates by nav id: the row is not
   *  locked but not open either; it wears a plug in its tail and a click runs
   *  `onNavConnect` (open the integrations modal) instead of selecting it. A
   *  lock wins over a gate. Same stable-per-mount rule. */
  useNavConnect?: () => Record<string, boolean>
  onNavConnect?: (id: string, ctx: DemoContext) => void
  /** what a LOCKED row does when it is clicked. Without this a padlocked row is
   *  inert (the default: a lock means "not for you"). With it the lock is still
   *  a lock — the row never opens — but the click can say WHY, which is what the
   *  portal's Admin rows do: they open the same seven-days modal the gated rows
   *  do, and stay locked afterwards (Bal, 2026-08-27). */
  onNavLocked?: (id: string, ctx: DemoContext) => void
  /** a hook that flips true ONCE to open every nav section still in the nav
   *  (the sections that started closed open when the onboarding is over) */
  useNavSectionsAutoOpen?: () => boolean
  /** the launcher's resting pill content, live: a progress bar (LauncherProgress)
   *  while the agent works on something long; undefined = the usual "Ask <agent>" */
  useLauncherLabel?: () => {
    label: React.ReactNode
    kbd?: string
    busy?: boolean
    /** what sits where the ⌘K hint does. The hint says how to OPEN the card,
     *  which is the right thing to say when it is a command palette; a launcher
     *  that is a way through to people has something truer to put there
     *  ([client] V3's green "Online"). Hand in a real <StatusBadge>. */
    badge?: React.ReactNode
  } | null | undefined
  /** the glyph every attach affordance wears (composer chips, drag ghost, chat
   *  attachment chips): the paperclip by default; a preset that frames attaching
   *  as editing-through-chat ([client]) passes "pencil" */
  attachIcon?: "paperclip" | "pencil"
  /** a hook describing how this workspace's launcher COMPOSER presents itself
   *  when it is open: the placeholder (what this agent can be asked about) and
   *  the quick actions above the field (what it expects to be asked for). The
   *  resting pill is `useLauncherLabel`; this is the card once it has morphed.
   *  Same stable-per-mount rule as the other live hooks.
   *
   *  `agentName` / `avatarSrc` override WHO the launcher is, for a workspace
   *  where the launcher's agent is not the preset's own: [client] V3 has no agent
   *  column, so the launcher is its entire agent surface and it wears the face
   *  the sign-up page introduced rather than the one the V4 intake does. Both
   *  fall back to the deploy's agent when omitted. */
  useLauncherComposer?: () => {
    placeholder?: string
    actions?: LauncherAction[]
    note?: React.ReactNode
    agentName?: string
    avatarSrc?: string
    /** THE AGENT IS A TEAM: a row of real people in the one avatar's seat,
     *  each with a presence dot. Wins over `avatarSrc` in the resting pill and
     *  the composer (see <LauncherFaces> in launcher.tsx). */
    team?: LauncherFace[]
  } | null
  /** WHAT THE CONVERSATION PANEL IS, when it is not the deploy's own agent
   *  under the standard chrome.
   *
   *  `agent` — [client] V3's launcher hands you to a PERSON off a desk of five
   *  (see [client]), so the panel wears that person's face, name and
   *  role rather than the preset agent's. Read once per mount: the conversation
   *  engine captures the name and role when it builds, so a preset answering
   *  this must settle the identity before the panel opens, not during.
   *
   *  `options: false` drops the Options menu (Save / Rename / Archive). It is
   *  chat MANAGEMENT, and a workspace with nowhere to manage chats — V3 has no
   *  saved-conversation rail — is offering three doors that open onto nothing. */
  useChatPanel?: () => { agent?: { name: string; role?: string; avatar: string }; options?: boolean } | null | undefined
  /** a hook flipping the AGENT COLUMN (column 2) off entirely: no sub-nav, no
   *  agent header, no travelling avatar in the content header and no compact
   *  drawer button, because with the column gone there is nowhere for them to
   *  travel to. This is not "collapsed" (a collapsed column is a column you can
   *  reopen); it is a workspace that never had one. The agent still lives in
   *  the launcher. Same stable-per-mount rule as the other live hooks. */
  useAgentHomeHidden?: () => boolean
  /** a hook that turns OFF dragging a content card into the conversation. A
   *  workspace whose cards are not things to discuss (the portal's V3 store)
   *  should not offer the affordance at all. */
  useDragDisabled?: () => boolean
  /** a component rendered in the primary nav BELOW the nav sections (an
   *  Integrations section with its own row behavior); `collapsed` on the rail */
  NavExtra?: React.ComponentType<SlotProps & { collapsed?: boolean }>
  /** the pinned FOOTER of the agent column (column 2), under a divider: the
   *  portal's AI credit meter + upgrade CTA. Rendered below the scrolling body,
   *  so it stays in view however far the checklist and chats run. */
  AgentFooter?: React.ComponentType<SlotProps>

  // ---- column 2: agent home / sub-nav ----
  // (the agent identity is resolved by the deploy: the visitor's Customize choice
  //  in the public demo, or a client record in a client build)
  collection: {
    label: string // group label, e.g. "Dashboards"
    itemIcon: IconName // row icon, e.g. "layout-dashboard"
    seed: CollectionSeed[]
    // fully-formed starting dashboards (analytics: one populated board). When
    // present it wins over `seed`; other presets fall back to empty-tile seeds.
    seedDashboards?: () => Dashboard[]
    saveVerb: string // content-header CTA + launcher modal, e.g. "Save as Dashboard"
    saveNoun: string // notification noun, e.g. "Dashboard"
    /** hide the sub-nav's New Dashboard button (the portal's onboarding, for now) */
    hideNewButton?: boolean
    /** render the collection group in the PRIMARY nav (column 1) instead of the
     *  agent sub-nav. An onboarding preset's sub-nav is taken by the setup
     *  checklist, so its saved dashboards live with the other destinations —
     *  the portal. Same rows, same kebab, same Organize action. */
    inPrimaryNav?: boolean
    /** seat the primary-nav group directly AFTER the named section instead of
     *  at the end of the nav — the saved boards are where the visitor works, so
     *  they belong near the top (the portal: Onboarding, then Dashboards, then
     *  Workspace). Unknown label = the default bottom seat. */
    primaryNavAfter?: string
    /** the group only appears once it has rows (it arrives as a milestone) */
    hideWhenEmpty?: boolean
  }
  // The onboarding checklist that leads the sub-nav ([client]'s "Agent Set Up").
  // When present, it REPLACES the collection + Saved Chats groups: an onboarding
  // workspace hasn't earned saved dashboards or chats yet.
  setup?: {
    label: string // group label, e.g. "Get set up"
    steps: SetupStep[]
    /** index of the current step; everything before it renders as done */
    activeIndex?: number
    /** a hook returning the LIVE current step (wins over activeIndex) — the
     *  portal advances to "Install the snippet" when the analysis completes.
     *  Called unconditionally per mount, so hook order stays stable. */
    useActiveIndex?: () => number
    /** how many steps read as DONE (defaults to the active index): lets the
     *  last step show completed (struck) while the checklist is still up,
     *  e.g. under the onboarding-complete coach */
    useDoneCount?: () => number
  }
  seedSavedChats: ChatSeed[]
  seedRecentChats: ChatSeed[]
  // The Context Engine sub-nav group. `items` is the static fallback (non-analytics
  // presets). When `seedDocs` is present the renderer runs the LIVE Context Engine:
  // the sub-nav counts derive from the documents, the "Organize" action opens the
  // full management view, and "Add Context" opens the launcher modal.
  contextEngine: {
    label: string
    items: ContextItem[]
    seedDocs?: () => ContextDoc[]
    /** the clients a document can be scoped to in the Add Context modal */
    clients?: string[]
    /** the "type of context" options in the Add Context modal */
    contextTypes?: { value: string; label: string }[]
    /** a hook returning LIVE rows that replace `items` (the portal's context builds
     *  up during the analysis). Presence also hides the Add Context button — the
     *  agent is filling the engine itself. Called unconditionally per mount (the
     *  workspace remounts per preset), so hook order stays stable. */
    useItems?: () => ContextItem[]
    /** a hook that flips true ONCE to auto-collapse the accordion (the portal,
     *  when the analysis rows are all in and the finding stream begins); rows
     *  keep updating behind the collapsed count. Same stable-per-mount rule. */
    useAutoCollapsed?: () => boolean
    /** where an Add Context save lands when the preset streams live rows (wins
     *  over the renderer's document store, which such a preset never shows) */
    onSaveDoc?: (v: ContextSubmit) => void
    /** rendered inside the agent header ABOVE the Context Engine group (the
     *  portal's Site Understanding meter) */
    HeaderTop?: React.ComponentType<SlotProps>
    /** rendered INSIDE the Context Engine accordion, after the rows — only
     *  visible while the dropdown is open (the portal's Add context button) */
    SectionExtra?: React.ComponentType<SlotProps>
    /** start with the Context Engine accordion open */
    defaultOpen?: boolean
    /** make the live rows clickable (a row jumps to its card in the content) */
    onItemClick?: (label: string, ctx: DemoContext) => void
  }
  // Settings (Personal / Connections / Team / Notifications). Present it to enable
  // the Settings view + the Team tab's live members and Invite modal.
  settings?: {
    teamSeed: () => TeamMember[]
    teamRoles: { value: string; label: string }[]
  }

  // ---- column 1 extras (optional render slots) ----
  /** rendered at the top of the primary nav's body, above the sections (the
   *  portal's store-switcher dropdown). ★ IT FOLDS WITH THE NAV (2026-10-15):
   *  on the 64px rail it is rendered again with `collapsed`, over the icon
   *  rows, so a switcher that matters can keep a seat there (a glyph that
   *  opens the same menu); a top that has no folded form returns null for it */
  NavTop?: React.ComponentType<SlotProps & { collapsed?: boolean }>
  /** rendered INSIDE a nav section, above its rows. The seat for a control that
   *  belongs to one GROUP rather than to the rail as a whole — the portal's
   *  store switcher lives under "Workspace (Sample Store)", because the store it
   *  names is what that whole group is about (Bal, 2026-09-17). `section` is the
   *  group's label, so one component serves every group and answers for itself. */
  NavSectionTop?: React.ComponentType<SlotProps & { section: string }>
  /** replaces the default nav-footer block (trial card + Settings row) — the
   *  portal's redesigned footer. The collapsed rail falls back to NavRail, or
   *  a plain Settings icon row. */
  NavFooter?: React.ComponentType<SlotProps>
  /** the COLLAPSED icon rail's footer (the portal's Education icon + the
   *  Settings icon wearing the No Snippet warning dot) */
  NavRail?: React.ComponentType<SlotProps>

  // ---- column 3: content ----
  content: {
    title: string
    icon: IconName
    /** optional override for the content header while a plain nav view shows:
     *  the header can differ from the nav row that opened it (the portal's
     *  "store.com · First Analysis" while the nav row keeps its short label).
     *  Receives the selected nav id so per-view titles stay possible (the
     *  portal's Pricing page). A hook so it can read live stores; called
     *  unconditionally per mount, so hook order stays stable. */
    useHeader?: (navSelected: string) => { title: React.ReactNode; icon: IconName }
    /** right-hand controls in the content header (filters, date range, CTA) */
    HeaderActions?: React.ComponentType<SlotProps>
    /** the content-area body — where the Card system + real content lives */
    Body?: React.ComponentType<SlotProps>
  }

  // ---- launcher ----
  accessOptions: string[] // "Who has access?" options in the save modal
  coaches: PresetCoach[]
  /** a one-time timed coach-mark on the travelling agent avatar the FIRST time
   *  the visitor collapses the agent home (column 2): where the agent went */
  collapseCoach?: { title: string; desc: string }

  // ---- intake (optional) ----
  // An agent-led screen the renderer shows BEFORE the workspace mounts (the
  // customer portal's URL + industry ask). The screen collects its answers into
  // its own store and calls onDone; the workspace then mounts fresh (skeleton
  // first), with the preset's content reading those answers.
  intake?: { Screen: React.ComponentType<IntakeScreenProps> }

  // ---- boot (optional) ----
  // How the workspace opens, plus a one-shot script run after it mounts. The
  // portal boots with the primary nav contracted and the intake conversation
  // already open in col 4, then `run` drives the live analysis (chat turns,
  // context rows, insight reveals) until its cleanup fires.
  boot?: {
    navCollapsed?: boolean
    /** what the primary nav starts on. Pass "" when the landing surface is not
     *  a nav row at all (the portal opens on its analysis), so no row reads as
     *  current; omit to start on the first row. */
    navSelected?: string
    /** open this seeded chat's panel immediately, without auto-replying */
    openChatId?: string
    /** runs once, ~a beat after mount; return a cleanup for unmount */
    run?: (api: BootApi) => (() => void) | void
  }

  // ---- the agent conversation ----
  // Scripts only the AGENT's reply to a user message (thinks, offers choices,
  // acknowledges the pick, may build a report). The renderer emits the user turn
  // (with any dropped card attachments) BEFORE calling this, so respond must NOT
  // clear or echo the user. `actions` gives host hooks (e.g. open a report in the
  // content area). Return value is ignored.
  conversation: {
    /** a LAUNCHER send the preset takes somewhere other than the conversation
     *  panel. Return true to consume it: no chat is created and the panel does
     *  not open ([client] V3 hands the question to its Intercom messenger).
     *  Read at send time; false or absent = the usual new chat. */
    launcherSend?: (text: string, attachments?: Attachment[]) => boolean
    respond: (api: ConversationHandle, text: string, actions?: ConversationActions) => void
    /** script the agent's reply to a FOLLOW-UP typed into the OPEN chat panel
     *  (the renderer has already emitted the user turn with any staged card
     *  attachments). Return true when handled; otherwise the renderer's generic
     *  acknowledgement plays. */
    followUp?: (api: ConversationHandle, text: string, attachments: Attachment[], actions?: ConversationActions) => boolean | void
    /** when true, a send from the LAUNCHER (typed or with a dropped card) joins
     *  the active conversation as a follow-up instead of opening a new chat —
     *  an onboarding that keeps ONE thread. Read at send time. */
    sendToActive?: () => boolean
    /** the conversation TIED to a primary-nav section (by chat title): visiting
     *  the section opens it (switching away from any other open chat), and a
     *  launcher send while on that section joins it (with sendToActive). An
     *  onboarding where each page carries its own conversation. */
    navChat?: (navId: string) => string | undefined
  }
}

// Host hooks a preset's conversation can call (e.g. from a report CTA).
export type ConversationActions = {
  openReport?: (id: string, name: string) => void
  /** rise the launcher into its agent-message modal (title + body + Dismiss) —
   *  the portal's "snippet installed" celebration */
  showMessage?: (title: string, body: string, opts?: AgentMessageOpts) => void
  /** start a scripted preset chat (same contract as DemoContext.startChat) —
   *  the portal's Install Snippet button inside a canned answer */
  startChat?: (text: string, opts?: { title?: string; attachments?: Attachment[] }) => void
  /** the attachments (dropped cards / rows) the user turn that opened this
   *  conversation carried, so a preset can script to them (a playbook card) */
  attachments?: Attachment[]
}

// What a preset's boot script gets to drive: the live conversation handle, the
// launcher engine, and the launcher's message modal (title + body + Dismiss).
export type BootApi = {
  chat: React.RefObject<ConversationHandle | null>
  launcher: React.RefObject<LauncherApi | null>
  message: (title: string, body: string, opts?: AgentMessageOpts) => void
  /** close the message modal if it's still up (a no-op for any other state) */
  dismissMessage: () => void
}

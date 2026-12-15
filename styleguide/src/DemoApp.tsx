import * as React from "react"
import { flushSync } from "react-dom"

import { cn } from "@/lib/utils"
import { registerIconSet, Icon, type IconName } from "@/components/base/icon"
import { Checkmark } from "@/components/base/checkmark"
import { IconButton } from "@/components/base/icon-button"
import { Button } from "@/components/base/button"
import { WorkspaceShell } from "@/components/product/workspace-shell"
import {
  LayoutColumn,
  ColumnHeader,
  ColumnTitle,
  ColumnBody,
  ColumnFooter,
  NavList,
} from "@/components/product/layout-column"
import { BrandMark } from "@/components/product/brand-mark"
import { AgentHomeHeader } from "@/components/product/agent-home-header"
import { TravellingAgentAvatar, type TravellingAvatarHandle } from "@/components/product/travelling-avatar"
import { HamburgerButton, AgentDrawerButton } from "@/components/product/compact-bar"
import { NavItem } from "@/components/product/nav-item"
import { CollapsibleSection } from "@/components/product/section"
import { AccountCard } from "@/components/product/account-card"
import { TrialCard } from "@/components/product/trial-card"
import { ChecklistItem } from "@/components/product/checklist-item"
import { Chip, StatusBadge } from "@/components/product/chip"
import {
  Dropdown,
  DropdownTrigger,
  DropdownContent,
  DropdownItem,
} from "@/components/product/dropdown"
import { Launcher, DASH_VIEW_ICON, type CoachTarget, type DashView } from "@/components/product/launcher"
import { ChatPanel, type ChatPanelOption } from "@/components/product/chat-panel"
import { Kebab, EditRow } from "@/components/product/row-menu"
import type { LauncherApi } from "@/components/product/launcher-engine"
import type { ConversationHandle } from "@/components/product/conversation"
import { applyTheme, applyFont, applyNeutralTint, complementaryNeutralTint, FONTS, THEMES, AGENTS } from "./skins"
import { PRESETS, DEFAULT_PRESET_ID, resolvePresetId } from "./presets"
import { resolveClient } from "./clients"
import { DemoIdentityProvider, DEFAULT_SITES, withSites, type DemoIdentity } from "./identity"
import { useSkinState, CustomizePanel, NEUTRAL_SKIN, type SkinChoice, type SkinState } from "./customize"
import type { DemoPreset, DemoContext, AgentMessageOpts, NavItemDef } from "./presets/types"
import { DragProvider, flyCardToLauncher, type DragCallbacks } from "./drag"
import type { Attachment } from "@/components/product/attach-chip"
import type { CardRef, CardActionsValue } from "./presets/analytics-ui"
import {
  makeTileFromCard,
  makeDashboardVersion,
  nextId,
  type Dashboard,
  type DashTile,
  type DashboardHandlers,
} from "./presets/analytics-dashboard"
import type { TileDescriptor } from "./presets/analytics-tiles"
import {
  CONTEXT_CATEGORIES,
  makeMember,
  type ContextDoc,
  type ContextCategoryKey,
  type TeamMember,
} from "./presets/analytics-data"
import type { ContextSubmit, MemberSubmit } from "@/components/product/launcher"

// ============================================================
// DEMO — the system's components + the agent in action (the full-viewport workspace).
// This is where we SEE the system: assembled ENTIRELY from the real DS
// components, so editing a component (here or in components/) propagates
// to both — no drift.
//
// The demo is a SINGLE renderer (<DemoWorkspace>) that loads any "type of SaaS"
// from a DemoPreset (presets/*): Analytics, Project Mgmt, Health, Finance, CRM.
// The renderer owns all app STATE + behavior (chats, collection rows, launcher,
// travelling avatar); the preset supplies only CONTENT.
//
// BRANDING is a property of the DEPLOY, not the content (see the boot resolution
// in Demo). The PUBLIC demo boots neutral and lets the visitor drive it via the
// Customize accordion (customize.tsx), surviving SaaS switches; switching presets
// changes content only, never the skin. A CLIENT build (a pinned host, or the
// ?client= dev escape hatch; both resolve in clients.ts) boots that client's
// brand + logo + agent + real site names, locks the picker, and hides Customize.
// A deploy can also just hide the picker with ?saas=&lock=1 (still public).
// ============================================================

// strip only polite / imperative openers; keep question words (they read fine as titles)
const LEADIN =
  /^(can you|could you|would you|please|i want to|i'd like to|i would like to|i need to|tell me about|help me|give me|show me|let's|lets)\s+/i
function summarize(text: string) {
  const t = text.trim().replace(/\s+/g, " ").replace(LEADIN, "")
  let s = t.split(" ").filter(Boolean).slice(0, 7).join(" ").replace(/[\s.,;:!?]+$/, "")
  if (!s) s = text.trim().split(" ").slice(0, 7).join(" ")
  return s.charAt(0).toUpperCase() + s.slice(1)
}

type Chat = { id: string; title: string; firstText: string; history: string; saved?: boolean }

// a dashboard's weekly version history: each older week rotates the card order and
// dials the numbers back a touch (see makeDashboardVersion). Newest → oldest.
const DASH_VERSIONS = [
  { rotate: 1, scale: 0.94 },
  { rotate: 2, scale: 0.88 },
  { rotate: 3, scale: 0.82 },
]
// a label for the week `n` weeks ago, e.g. "Jul 21" (dates are the version titles)
function weekLabel(weeksAgo: number) {
  const d = new Date()
  d.setDate(d.getDate() - weeksAgo * 7)
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" })
}

// a tile captured when it's unpinned, so an Undo can restore it to the same board + spot
type RemovedTile = { dashId: string; index: number; tile: Dashboard["tiles"][number] }

// re-insert unpinned tiles at their original board positions (for the Undo action).
// Inserts per board in ascending index so earlier splices don't shift later targets;
// skips any tile that got re-pinned in the meantime (dedupe by tile id).
function reinsertTiles(dashboards: Dashboard[], removed: RemovedTile[]): Dashboard[] {
  const byDash = new Map<string, RemovedTile[]>()
  for (const r of removed) byDash.set(r.dashId, [...(byDash.get(r.dashId) ?? []), r])
  return dashboards.map((d) => {
    const adds = byDash.get(d.id)
    if (!adds) return d
    const tiles = d.tiles.slice()
    for (const { index, tile } of [...adds].sort((a, b) => a.index - b.index)) {
      if (tiles.some((t) => t.id === tile.id)) continue
      tiles.splice(Math.min(index, tiles.length), 0, tile)
    }
    return { ...d, tiles }
  })
}

/* the row kebab and the inline-rename row are the house ones since 2026-10-08
   (components/product/row-menu.tsx); the dashboard kebab adds `st-dash-kebab`
   for its width collapse (demo.css) */

const navIconSlot = (icon: IconName) => (
  <span className="flex size-[18px] shrink-0 place-items-center text-[var(--ctl-icon)]">
    <Icon name={icon} size={18} />
  </span>
)

/* ---------------------------------------------------------------------------
   BOOT — resolve the deploy once: a client build (a pinned host, or the ?client=
   escape hatch) vs the public demo, plus the starting preset, the picker lock,
   and (public only) the visitor's saved skin. Branding is decided HERE, above the
   workspace, so a SaaS switch below can't touch it.
   --------------------------------------------------------------------------- */
const SKIN_KEY = "ol-demo-skin"

// Restore a saved public-mode skin choice, sanitized against the current lists (a
// key saved before a list changed falls back to the neutral default).
function readSavedSkin(): SkinChoice | null {
  try {
    const raw = window.localStorage.getItem(SKIN_KEY)
    if (!raw) return null
    const p = JSON.parse(raw) as Partial<SkinChoice>
    return {
      theme: typeof p.theme === "string" && p.theme in THEMES ? p.theme : NEUTRAL_SKIN.theme,
      font: typeof p.font === "string" && FONTS[p.font] ? p.font : NEUTRAL_SKIN.font,
      hex: typeof p.hex === "string" ? p.hex : "",
      dark: typeof p.dark === "boolean" ? p.dark : false,
      agentKey: typeof p.agentKey === "string" && AGENTS[p.agentKey] ? p.agentKey : NEUTRAL_SKIN.agentKey,
      customName: typeof p.customName === "string" ? p.customName : "",
      customRole: typeof p.customRole === "string" ? p.customRole : "",
      logoSrc: typeof p.logoSrc === "string" ? p.logoSrc : null,
    }
  } catch {
    return null
  }
}

const truthyParam = (v: string | null) => v != null && v !== "0" && v !== "false"

function resolveBoot() {
  const params = new URLSearchParams(window.location.search)
  // a client build forces its preset, locks the picker, and carries its own brand
  const client = resolveClient(window.location.hostname, params.get("client"))
  // the client's icons are part of its brand, but unlike the hue and the font
  // they must be in place BEFORE the first paint (an <Icon> resolves its drawing
  // as it renders), so they are registered here, in the one resolve, not in the
  // brand effect below
  registerIconSet(client?.icons ?? null)
  if (client) return { client, presetId: client.presetId, locked: true, initialSkin: NEUTRAL_SKIN, embedded: false }

  // public: ?saas= picks the preset, ?lock= just hides the picker (still public).
  // ?embed=1 wraps the demo in the marketing site's /demo page: the Customize
  // accordion is lifted OUT into a top toolbar (customize.tsx controls, driven
  // over postMessage), so the in-demo panel is hidden and the visitor's skin is
  // NOT persisted here — the host page is the source of truth. The SaaS picker
  // stays, so an embedded visitor can still switch SaaS types.
  const embedded = truthyParam(params.get("embed"))
  return {
    client: null as null,
    presetId: resolvePresetId(params.get("saas")),
    locked: truthyParam(params.get("lock")),
    initialSkin: embedded ? NEUTRAL_SKIN : readSavedSkin() ?? NEUTRAL_SKIN,
    embedded,
  }
}

export function Demo() {
  const boot = React.useMemo(resolveBoot, [])
  const isClient = boot.client != null

  // The skin lives HERE, above the preset remount, so switching SaaS never wipes
  // it. Public: interactive + persisted. Client: inert (the hook writes nothing);
  // the fixed brand is applied by the effect below instead. Embedded (/demo page):
  // interactive so the top toolbar can re-skin it live, but NOT persisted — the
  // host page owns the choice, this frame just applies what it's told.
  const skin = useSkinState(boot.initialSkin, {
    persistKey: isClient || boot.embedded ? undefined : SKIN_KEY,
    enabled: !isClient,
  })

  // client build: apply the fixed brand once (raw hex, its own tint + font, light)
  React.useEffect(() => {
    const c = boot.client
    if (!c) return
    applyTheme("", c.primary)
    applyFont(c.font)
    applyNeutralTint(c.neutralTint ?? complementaryNeutralTint(c.primary))
    // a green-branded deploy confirms in ITS green (see --notif-positive in
    // theme.css); every other demo keeps the semantic success green
    document.documentElement.style.setProperty(
      "--notif-positive",
      c.positiveTone === "brand" ? "var(--primary)" : "var(--bp-success)"
    )
    document.documentElement.classList.remove("dark")
  }, [boot])

  const [activeId, setActiveId] = React.useState(boot.presetId)
  const preset = PRESETS[activeId] ?? PRESETS[DEFAULT_PRESET_ID]

  // Intake gate (the customer portal's URL + industry ask): a preset that ships
  // an intake screen holds the workspace back until it completes. Re-arms on a
  // SaaS switch, so entering an intake preset always leads with its intake.
  const [intakeDone, setIntakeDone] = React.useState(false)
  React.useEffect(() => setIntakeDone(false), [activeId])

  // Embedded on the marketing /demo page: apply the skin + SaaS the host toolbar
  // posts down (both are lifted out of the demo into that toolbar), and announce
  // readiness on mount so the host re-pushes the current state. Uses only stable
  // setters, so it installs once. Accepts any origin (the frame only mutates its
  // own view; nothing sensitive is exposed).
  const { setTheme, setHex, setFont, setDark, setAgentKey } = skin
  React.useEffect(() => {
    if (!boot.embedded) return
    const onMsg = (e: MessageEvent) => {
      const d = e.data as { source?: string; type?: string; skin?: Partial<SkinChoice>; saas?: string } | null
      if (!d || d.source !== "ol-demo-host") return
      if (d.type === "skin" && d.skin) {
        const s = d.skin
        if (typeof s.theme === "string") setTheme(s.theme)
        if (typeof s.hex === "string") setHex(s.hex)
        if (typeof s.font === "string") setFont(s.font)
        if (typeof s.dark === "boolean") setDark(s.dark)
        if (typeof s.agentKey === "string") setAgentKey(s.agentKey)
      } else if (d.type === "saas" && typeof d.saas === "string") {
        setActiveId(resolvePresetId(d.saas))
      }
    }
    window.addEventListener("message", onMsg)
    window.parent?.postMessage({ source: "ol-demo", type: "ready" }, "*")
    return () => window.removeEventListener("message", onMsg)
  }, [boot.embedded, setTheme, setHex, setFont, setDark, setAgentKey])

  // the resolved agent + avatar + logo, per mode. In public mode these track the
  // visitor's live Customize choices; in client mode they are the client record's.
  // A client record may carry ALTERNATE avatar art (agentAltSrc, one or more):
  // tapping the seated agent-home avatar cycles every slot (header, chat,
  // launcher) through the record's own art and the alternates in order, so the
  // client can compare them live. Default = the record's own.
  const [agentAlt, setAgentAlt] = React.useState(0)
  const altSrcs = React.useMemo(() => {
    const a = isClient ? boot.client!.agentAltSrc : undefined
    return a == null ? [] : Array.isArray(a) ? a : [a]
  }, [isClient, boot.client])
  const altSrc = agentAlt > 0 ? altSrcs[agentAlt - 1] : undefined
  const useAlt = !!altSrc
  const agent = isClient ? (useAlt ? { ...boot.client!.agent, src: altSrc! } : boot.client!.agent) : skin.agent
  const agentSrc = isClient ? (useAlt ? altSrc! : boot.client!.agent.src) : skin.agentSrc
  const onAvatarTap = altSrcs.length ? () => setAgentAlt((v) => (v + 1) % (altSrcs.length + 1)) : undefined
  const brandLogo = isClient ? boot.client!.logo : undefined
  const brandWordmark = isClient ? boot.client!.logoWordmark ?? false : false
  const brandName = isClient ? boot.client!.name : preset.brand.name
  // the content identity the analytics files read (generic sites in public, the
  // client's real portfolio in a client build; the agent tracks the resolved one)
  const identity: DemoIdentity = { sites: boot.client?.sites ?? DEFAULT_SITES, agent }

  // the intake screen renders INSTEAD of the workspace until it hands over; the
  // workspace then mounts fresh and opens on its usual skeleton beat
  const IntakeScreen = preset.intake?.Screen
  if (IntakeScreen && !intakeDone) {
    return (
      <IntakeScreen
        agent={agent}
        agentSrc={agentSrc}
        brandName={brandName}
        brandLogo={brandLogo}
        brandWordmark={brandWordmark}
        onDone={() => setIntakeDone(true)}
      />
    )
  }

  // key on the preset id → each SaaS mounts fresh (its own seeds, refs). The skin
  // state + identity live ABOVE this key, so they survive the remount.
  return (
    <DemoWorkspace
      key={preset.id}
      preset={preset}
      identity={identity}
      agentSrc={agentSrc}
      onAvatarTap={onAvatarTap}
      brandLogo={brandLogo}
      brandWordmark={brandWordmark}
      brandName={brandName}
      skin={skin}
      showCustomize={!isClient && !boot.embedded}
      showAccount={!isClient}
    />
  )
}

/* ---------------------------------------------------------------------------
   DEMO WORKSPACE — the 4-column agent workspace, painted from a DemoPreset. The
   skin/identity/agent are resolved above (in Demo) and passed in; this component
   owns only per-SaaS content state, so remounting it on a switch keeps the skin.
   --------------------------------------------------------------------------- */
function DemoWorkspace({
  preset,
  identity,
  agentSrc,
  onAvatarTap,
  brandLogo,
  brandWordmark,
  brandName,
  skin,
  showCustomize,
  showAccount,
}: {
  preset: DemoPreset
  identity: DemoIdentity
  agentSrc: string
  /** tap on the seated agent-home avatar (a client build's avatar-art swap) */
  onAvatarTap?: () => void
  brandLogo?: string
  brandWordmark?: boolean
  brandName: string
  skin: SkinState
  showCustomize: boolean
  showAccount: boolean
}) {
  const AGENT = identity.agent
  const AV = agentSrc
  // only presets that render a dashboard view (analytics) make their collection
  // rows open-able; other presets keep the old behavior (a row is drag-target only)
  const supportsDashboards = preset.collection.seedDashboards != null

  const navItemsFlat = React.useMemo(() => preset.nav.flatMap((s) => s.items), [preset])

  // boot config: how the workspace opens (the portal boots nav-contracted with
  // its intake conversation already open in col 4)
  const [navCollapsed, setNavCollapsed] = React.useState(preset.boot?.navCollapsed ?? false)
  // A WORKSPACE WITH NO AGENT COLUMN. Not a collapsed one (that is a column you
  // can reopen, and its avatar sits in the content header saying so) but a
  // workspace that never had one: the portal's V3 store, where the agent lives
  // only in the launcher. Everything downstream keys on this: the column, the
  // travelling avatar, the compact drawer button, and the collapse coach.
  // eslint-disable-next-line react-hooks/rules-of-hooks
  const agentHomeHidden = preset.useAgentHomeHidden?.() ?? false
  const [subCollapsed, setSubCollapsed] = React.useState(false)
  // the first time the agent home collapses, a timed coach-mark points at the
  // travelling avatar in the content header: the agent is still right there
  const collapseCoachShown = React.useRef(false)
  React.useEffect(() => {
    const cfg = preset.collapseCoach
    if (agentHomeHidden || !subCollapsed || !cfg || collapseCoachShown.current) return
    collapseCoachShown.current = true
    const t = window.setTimeout(() => {
      const el = document.querySelector<HTMLElement>("[data-slot='travelling-avatar']")
      const L = launcherApi.current
      if (!el || !L || L.state !== "default") return
      L.showCoach({ el, side: "top", title: cfg.title, desc: cfg.desc })
    }, 900)
    return () => window.clearTimeout(t)
  }, [subCollapsed, agentHomeHidden, preset.collapseCoach])
  const [workOpen, setWorkOpen] = React.useState(!!preset.boot?.openChatId)
  // the open conversation COLLAPSED out of view (the panel stays mounted, the
  // script keeps running, nothing is lost): a preset folds it away when the
  // work it narrates has landed in the content area; any open re-shows it
  const [chatHidden, setChatHidden] = React.useState(false)
  const chatVisible = workOpen && !chatHidden
  // a preset whose landing surface is NOT a nav row (the portal opens on its
  // analysis, which the nav doesn't list) starts with nothing current
  const [navSelected, setNavSelected] = React.useState(
    preset.boot?.navSelected ?? navItemsFlat[0]?.id ?? ""
  )
  const [contextOpen, setContextOpen] = React.useState(preset.contextEngine.defaultOpen ?? false) // Context Engine section
  // a preset can auto-collapse the Context Engine once its live fill completes
  // (the portal, when the analysis rows are all in); same stable-per-mount hook
  // pattern as useItems
  // eslint-disable-next-line react-hooks/rules-of-hooks
  const ctxAutoCollapsed = preset.contextEngine.useAutoCollapsed?.() ?? false
  React.useEffect(() => {
    if (ctxAutoCollapsed) setContextOpen(false)
  }, [ctxAutoCollapsed])
  const [renamingId, setRenamingId] = React.useState<string | null>(null)

  // compact (<1024px) off-canvas drawers
  const [navOpen, setNavOpen] = React.useState(false)
  const [agentOpen, setAgentOpen] = React.useState(false)

  // data model (seeded from the preset). Analytics ships one fully-formed,
  // populated dashboard (seedDashboards); other presets fall back to their
  // name/count seeds mapped to empty-tile dashboards (name is a literal or a
  // client site resolved from the identity, so no site name is baked in).
  const [dashboards, setDashboards] = React.useState<Dashboard[]>(() =>
    preset.collection.seedDashboards
      ? preset.collection.seedDashboards()
      : preset.collection.seed.map((d) => ({
          id: d.id,
          name: d.name ?? identity.sites[d.siteIndex ?? 0]?.name ?? "",
          tiles: [],
          banners: [],
        }))
  )
  // the dashboard open in the content area (null = a nav / report view)
  const [selectedDashId, setSelectedDashId] = React.useState<string | null>(null)
  // the dashboard banner composer (opened from the content header); auto-closes
  // whenever the open dashboard changes
  const [bannerComposerOpen, setBannerComposerOpen] = React.useState(false)
  React.useEffect(() => setBannerComposerOpen(false), [selectedDashId])
  const [chats, setChats] = React.useState<Chat[]>(
    preset.seedRecentChats.map((c) => ({ ...c, history: "" }))
  )
  const [savedChats, setSavedChats] = React.useState<Chat[]>(
    preset.seedSavedChats.map((c) => ({ ...c, history: "", saved: true }))
  )
  const [activeId, setActiveId] = React.useState<string | null>(preset.boot?.openChatId ?? null)
  // the live active id, readable from the mount-only boot effect's chat guard
  const activeIdRef = React.useRef(activeId)
  activeIdRef.current = activeId

  // staged card attachments in each composer (a dropped card waits for the user's send)
  const [launcherAtt, setLauncherAtt] = React.useState<Attachment[]>([])
  const [chatAtt, setChatAtt] = React.useState<Attachment[]>([])
  // a generated report open in the content area (from a chat's report CTA)
  const [activeReport, setActiveReport] = React.useState<{ id: string; name: string } | null>(null)

  // ---- content loading skeleton: shown for a beat on every content-view swap
  //      (Overview / a report / a dashboard / Context Engine / Settings) ----
  const LOAD_MS = 1400
  const [loading, setLoading] = React.useState(false)
  const loadTok = React.useRef(0)
  const beginLoad = React.useCallback(() => {
    const tok = ++loadTok.current
    setLoading(true)
    window.setTimeout(() => {
      if (tok === loadTok.current) setLoading(false)
    }, LOAD_MS)
  }, [])
  // skeleton the very first paint too (and on a SaaS switch, which remounts this)
  React.useEffect(() => beginLoad(), [beginLoad])

  // ---- special full-content views (override nav / report / dashboard) ----
  const [showContextEngine, setShowContextEngine] = React.useState(false)
  const [settingsTab, setSettingsTab] = React.useState<string | null>(null) // null = not in Settings

  // ---- live Context Engine documents + team members (seeded from the preset) ----
  const liveContext = preset.contextEngine.seedDocs != null
  // live ROWS a preset can stream into the Context Engine group (the portal's
  // analysis filling it up). The call looks conditional but is stable: the
  // workspace remounts per preset (key=preset.id), so hook order never changes.
  // eslint-disable-next-line react-hooks/rules-of-hooks
  const liveCtxItems = preset.contextEngine.useItems?.() ?? null
  const ctxItems = liveCtxItems ?? preset.contextEngine.items
  // the setup checklist's live current step (the portal advances it when the
  // analysis completes); same stable-per-mount hook pattern as useItems
  // eslint-disable-next-line react-hooks/rules-of-hooks
  const setupActive = preset.setup?.useActiveIndex?.() ?? preset.setup?.activeIndex ?? 0
  // steps that read as DONE (struck) — can run ahead of the active index so the
  // last step shows completed while the checklist is still on stage
  // eslint-disable-next-line react-hooks/rules-of-hooks
  const setupDone = preset.setup?.useDoneCount?.() ?? setupActive
  // the launcher's resting pill content, live (a progress bar while the agent
  // works on something long); same stable-per-mount hook pattern
  // eslint-disable-next-line react-hooks/rules-of-hooks
  const launcherLabel = preset.useLauncherLabel?.() ?? null
  // eslint-disable-next-line react-hooks/rules-of-hooks
  const dragDisabled = preset.useDragDisabled?.() ?? false
  // how the OPEN composer presents itself (the resting pill is launcherLabel)
  // eslint-disable-next-line react-hooks/rules-of-hooks
  const launcherComposer = preset.useLauncherComposer?.() ?? null
  /* WHAT THE CONVERSATION PANEL IS. A preset whose launcher hands you to a real
     person ([client] V3's desk of CRO experts) answers this; everyone else falls
     back to the deploy's own agent under the standard chrome. */
  const chatPanel = preset.useChatPanel?.() ?? null
  // the glyph every attach affordance wears (chips, drag ghost, chat chips):
  // paperclip by default; [client] frames attach-as-edit and passes "pencil"
  const attachIcon = preset.attachIcon ?? "paperclip"
  // a FINISHED checklist leaves the stage entirely: the sub-nav graduates to
  // its normal collection + chats groups (the portal after snippet verification)
  const showSetup = preset.setup != null && setupActive < preset.setup.steps.length
  // a checklist that FINISHES leaves with the same success beat a nav section
  // does: every row lights up done (phase 1), the rows fold into a "<label>
  // complete" card (phase 2), the card fades (phase 3), then it is gone
  const [setupLeaving, setSetupLeaving] = React.useState<0 | 1 | 2 | 3>(0)
  const prevShowSetup = React.useRef(showSetup)
  React.useEffect(() => {
    const was = prevShowSetup.current
    prevShowSetup.current = showSetup
    if (!was || showSetup || !preset.setup) return
    setSetupLeaving(1)
    // (the timers outlive this effect on purpose: a re-run must not cut the sequence)
    window.setTimeout(() => setSetupLeaving(2), 900)
    window.setTimeout(() => setSetupLeaving(3), 900 + 1700)
    window.setTimeout(() => setSetupLeaving(0), 900 + 1700 + 520)
  }, [showSetup, preset.setup])
  // seeded copy names the generic sites; a client build wears its own (withSites)
  const [contextDocs, setContextDocs] = React.useState<ContextDoc[]>(() =>
    (preset.contextEngine.seedDocs?.() ?? []).map((d) => ({
      ...d,
      title: withSites(d.title, identity.sites),
      description: withSites(d.description, identity.sites),
      client: d.client ? withSites(d.client, identity.sites) : d.client,
    }))
  )
  const [teamMembers, setTeamMembers] = React.useState<TeamMember[]>(() => preset.settings?.teamSeed() ?? [])
  const contextCounts = React.useMemo(() => {
    const m: Record<string, number> = {}
    for (const d of contextDocs) m[d.category] = (m[d.category] ?? 0) + 1
    return m
  }, [contextDocs])

  // ---- dashboard versions (a weekly history under a dashboard's kebab) ----
  const [versionsOpenFor, setVersionsOpenFor] = React.useState<string | null>(null)
  // which weekly version is currently loaded per dashboard (highlights the row)
  const [activeVersion, setActiveVersion] = React.useState<Record<string, number>>({})
  const versionBase = React.useRef<Map<string, DashTile[]>>(new Map())

  // pin membership is DERIVED from the dashboards' tiles (a card is pinned iff a
  // dashboard holds a tile from it) — no separate pins map to keep in sync.
  const pinnedSourceIds = React.useMemo(
    () => new Set(dashboards.flatMap((d) => d.tiles.map((t) => t.sourceId))),
    [dashboards]
  )
  // which card the pin modal is acting on, and which modal the launcher renders
  const [pinSource, setPinSource] = React.useState<CardRef | null>(null)
  const [modalMode, setModalMode] = React.useState<"create" | "pin" | "context" | "team" | "message">("create")
  // the launcher's message modal content (a boot script's heads-up + Dismiss)
  const [agentMessage, setAgentMessage] = React.useState<
    | ({ title: string; body: string } & AgentMessageOpts)
    | null
  >(null)

  // cards attached anywhere (launcher or open chat) -> reflected as a filled paperclip
  const attachedIds = React.useMemo(
    () => new Set([...launcherAtt, ...chatAtt].map((a) => a.sourceId).filter(Boolean) as string[]),
    [launcherAtt, chatAtt]
  )

  // hide any full-content special view (Context Engine / Settings)
  const resetSpecial = () => {
    setShowContextEngine(false)
    setSettingsTab(null)
  }

  // select a primary-nav item (also closes any open report / dashboard / special view)
  const selectNav = (id: string) => {
    setNavSelected(id)
    setActiveReport(null)
    setSelectedDashId(null)
    resetSpecial()
    beginLoad()
    // a section TIED to a conversation (an onboarding preset): visiting the
    // section opens its conversation, switching away from whatever was open
    const tied = navChatFor(id)
    if (tied) window.setTimeout(() => openChatRef.current?.(tied.id), 60)
  }
  // the chat a nav section is tied to (by title), if the preset names one and it exists
  const navChatFor = (navId: string) => {
    const title = preset.conversation.navChat?.(navId)
    if (!title) return null
    return chats.find((c) => c.title === title) ?? savedChats.find((c) => c.title === title) ?? null
  }
  const openChatRef = React.useRef<((id: string) => void) | null>(null)

  // open the full-content Context Engine management view (from the sub-nav's Organize)
  const openContextEngine = () => {
    setShowContextEngine(true)
    setSettingsTab(null)
    setSelectedDashId(null)
    setActiveReport(null)
    setAgentOpen(false)
    beginLoad()
  }

  // open Settings (from the primary-nav footer), on a given tab
  const openSettings = (tab = "personal") => {
    setSettingsTab(tab)
    setShowContextEngine(false)
    setSelectedDashId(null)
    setActiveReport(null)
    setNavOpen(false)
    beginLoad()
  }

  // open the launcher's Add Context / Invite Team Member modals (flip mode first,
  // like the pin flow, so the engine measures the right modal body before morphing)
  const openAddContext = () => {
    flushSync(() => setModalMode("context"))
    launcherApi.current?.openModal()
  }
  const openAddTeamMember = () => {
    flushSync(() => setModalMode("team"))
    launcherApi.current?.openModal()
  }

  // a boot script's heads-up: set the copy + flip mode BEFORE the morph (so the
  // engine measures the message body), then rise the launcher into its modal
  const showAgentMessage = React.useCallback((title: string, body: string, opts?: AgentMessageOpts) => {
    flushSync(() => {
      setAgentMessage({ title, body, ...opts })
      setModalMode("message")
    })
    launcherApi.current?.openModal()
  }, [])

  // auto-dismiss for the message modal only — never a user-opened modal flow
  const modalModeRef = React.useRef(modalMode)
  modalModeRef.current = modalMode
  const dismissAgentMessage = React.useCallback(() => {
    if (modalModeRef.current === "message" && launcherApi.current?.state === "modal") {
      launcherApi.current.toDefault()
    }
  }, [])

  // DEV ONLY: a Vite hot update (an edit while a demo runs) re-runs effects and
  // may hand this component a fresh preset object; the running boot script must
  // NOT restart. `hmrWindow` marks the moment around an update: the effect's
  // cleanup keeps the script alive through it, and the re-run is skipped.
  const hmrWindow = React.useRef(false)
  const bootAlive = React.useRef<{ cleanup?: () => void } | null>(null)
  React.useEffect(() => {
    const hot = import.meta.hot
    if (!hot) return
    let t = 0
    const on = () => {
      hmrWindow.current = true
      window.clearTimeout(t)
      t = window.setTimeout(() => (hmrWindow.current = false), 1200)
    }
    hot.on("vite:beforeUpdate", on)
    return () => {
      window.clearTimeout(t)
      hot.off?.("vite:beforeUpdate", on)
    }
  }, [])

  // run the preset's boot script once, a beat after mount so the chat panel and
  // the launcher engine are live (the portal's analysis timeline). Short: the
  // panel must land already holding the continued conversation.
  React.useEffect(() => {
    const run = preset.boot?.run
    if (!run) return
    // a hot update re-ran this effect while the script is alive: leave it be
    if (bootAlive.current) return
    // The script writes only into ITS OWN chat: the panel is shared, so if the
    // visitor opens another conversation mid-run (the snippet install), the
    // analysis beats must not land in the wrong thread. Chat writes gate on the
    // active id; the launcher / live-store beats keep running regardless.
    const bootChatId = preset.boot?.openChatId
    const guardedChat: React.RefObject<ConversationHandle | null> = {
      get current() {
        if (bootChatId && activeIdRef.current !== bootChatId) return null
        return chatApi.current
      },
      set current(_v) {}, // read-only seam; the real ref is chatApi
    }
    const alive: { cleanup?: () => void } = {}
    bootAlive.current = alive
    const t = window.setTimeout(() => {
      alive.cleanup =
        run({
          chat: guardedChat,
          launcher: launcherApi,
          message: showAgentMessage,
          dismissMessage: dismissAgentMessage,
        }) || undefined
    }, 120)
    return () => {
      // a hot update: keep the script running (the effect re-run above skips)
      if (hmrWindow.current) return
      window.clearTimeout(t)
      alive.cleanup?.()
      if (bootAlive.current === alive) bootAlive.current = null
    }
  }, [preset, showAgentMessage, dismissAgentMessage])

  // The boot build-out classes must COME OFF once the entrance has played:
  // their animations fill `both`, and a forwards-filled `transform: none` pins
  // the columns visible forever — on compact widths that overrides the drawer
  // transforms, leaving the agent drawer / chat sheet stuck open with no scrim.
  const [booted, setBooted] = React.useState(false)
  React.useEffect(() => {
    if (!preset.boot) return
    const t = window.setTimeout(() => setBooted(true), 1200)
    return () => window.clearTimeout(t)
  }, [preset])
  const bootCls = (cls: string) => (preset.boot && !booted ? cls : undefined)

  // save flows from those modals (append to the live state → sub-nav counts + views update)
  const handleSaveContext = (v: ContextSubmit) => {
    // a live-rows preset (the portal) lands the save in its own store — the
    // document store below is never shown there
    if (preset.contextEngine.onSaveDoc) {
      preset.contextEngine.onSaveDoc(v)
      return
    }
    const ext = v.fileName ? v.fileName.split(".").pop()?.toLowerCase() : undefined
    const doc: ContextDoc = {
      id: nextId("doc"),
      category: v.type as ContextCategoryKey,
      title: v.name,
      description: v.description || "Added via the Context Engine.",
      version: "v1.0",
      status: "Active",
      tags: ext ? [ext] : ["manual"],
      client: v.clients[0] ?? null,
    }
    setContextDocs((prev) => [doc, ...prev])
  }
  const handleInviteMember = (v: MemberSubmit) => {
    setTeamMembers((prev) => [...prev, makeMember(v.email, v.role as TeamMember["role"])])
  }

  // dashboard versions: toggle the weekly tree, or reload an older week
  const toggleVersions = (id: string) => setVersionsOpenFor((cur) => (cur === id ? null : id))
  const applyDashboardVersion = (dashId: string, index: number, rotate: number, scale: number) => {
    if (!versionBase.current.has(dashId)) {
      versionBase.current.set(dashId, dashboards.find((d) => d.id === dashId)?.tiles ?? [])
    }
    const tiles = makeDashboardVersion(versionBase.current.get(dashId) ?? [], rotate, scale)
    setDashboards((prev) => prev.map((d) => (d.id === dashId ? { ...d, tiles } : d)))
    setActiveVersion((prev) => ({ ...prev, [dashId]: index }))
    setSelectedDashId(dashId)
    setActiveReport(null)
    resetSpecial()
    beginLoad()
  }

  // refs
  const dockRef = React.useRef<HTMLDivElement>(null) // launcher docks to the content body
  const regionRef = React.useRef<HTMLDivElement>(null) // modal/blur region = the content column
  const dashGrpRef = React.useRef<HTMLDivElement>(null) // coach target: the collection group
  const actionsRef = React.useRef<HTMLDivElement>(null) // coach target: content actions
  const subSlotRef = React.useRef<HTMLSpanElement>(null) // travelling-avatar slot (agent-home header)
  const contentSlotRef = React.useRef<HTMLSpanElement>(null) // travelling-avatar landing slot (content header)
  const avRef = React.useRef<TravellingAvatarHandle | null>(null) // the shared travelling avatar's handle
  const launcherApi = React.useRef<LauncherApi | null>(null)
  const chatApi = React.useRef<ConversationHandle | null>(null)
  const seq = React.useRef(1)

  const findChat = (id: string | null) =>
    id ? chats.find((c) => c.id === id) || savedChats.find((c) => c.id === id) || null : null
  const activeChat = findChat(activeId)

  // stage a dropped / attached card as a composer attachment (dedupe by source; max 2)
  const stage = (prev: Attachment[], p: Attachment) =>
    prev.length >= 2 || prev.some((a) => (p.sourceId ? a.sourceId === p.sourceId : a.title === p.title))
      ? prev
      : [...prev, p]

  /* ---- PIN / ATTACH: the card-footer actions. Pin opens the launcher's pin modal
     (a dashboard picker); confirming drops a TILE built from the card onto each
     chosen dashboard (so the board fills with the real card). Attach stages the
     card onto the launcher for a NEW chat. Both are toggles: a filled pin un-pins
     (removes the card's tiles everywhere), a filled paperclip un-attaches. ---- */
  const openCreateModal = () => {
    flushSync(() => setModalMode("create"))
    launcherApi.current?.openModal()
  }
  const openPinModal = (card: CardRef) => {
    // flip to pin mode + remember the source BEFORE the morph, so the engine measures
    // the pin body's height (the modal content is React-rendered)
    flushSync(() => {
      setPinSource(card)
      setModalMode("pin")
    })
    launcherApi.current?.openModal()
  }
  const applyPin = (card: CardRef, names: string[]) =>
    setDashboards((prev) =>
      prev.map((d) =>
        // add a tile only to chosen dashboards that don't already hold this card
        names.includes(d.name) && !d.tiles.some((t) => t.sourceId === card.id)
          ? { ...d, tiles: [...d.tiles, makeTileFromCard(card)] }
          : d
      )
    )
  const pinConfirm = (names: string[]) => {
    if (pinSource) applyPin(pinSource, names)
    setPinSource(null)
  }
  // the "pin deleted" toast (neutral tone) with an Undo that restores the removed
  // tiles to their boards, if clicked before the 4s notif dismisses
  const notifyPinDeleted = (desc: string, restore: () => void) =>
    launcherApi.current?.showNotification("Pin deleted", desc, {
      tone: "neutral",
      actionLabel: "Undo",
      onAction: restore,
    })

  // un-pin a card from EVERY dashboard (its filled pin in any content view). Capture
  // what's removed (per board, with position) first, so Undo can put it all back.
  const unpinCard = (id: string) => {
    const removed: RemovedTile[] = []
    dashboards.forEach((d) => d.tiles.forEach((t, i) => t.sourceId === id && removed.push({ dashId: d.id, index: i, tile: t })))
    if (!removed.length) return
    setDashboards((prev) => prev.map((d) => ({ ...d, tiles: d.tiles.filter((t) => t.sourceId !== id) })))
    const boards = new Set(removed.map((r) => r.dashId))
    const name = dashboards.find((d) => d.id === removed[0].dashId)?.name
    const desc = boards.size === 1 ? `Removed from the ${name} dashboard` : `Removed from ${boards.size} dashboards`
    notifyPinDeleted(desc, () => setDashboards((prev) => reinsertTiles(prev, removed)))
  }
  const toggleAttach = (card: CardRef, fromEl?: HTMLElement | null) => {
    if (launcherAtt.some((a) => a.sourceId === card.id)) {
      setLauncherAtt((prev) => prev.filter((a) => a.sourceId !== card.id))
      return
    }
    if (chatAtt.some((a) => a.sourceId === card.id)) {
      setChatAtt((prev) => prev.filter((a) => a.sourceId !== card.id))
      return
    }
    const payload = { title: card.title, accent: card.accent, sourceId: card.id }
    const land = () => {
      setLauncherAtt((prev) => stage(prev, payload))
      launcherApi.current?.openInput()
    }
    // the click performs the DRAG's journey: the card flies into the launcher and
    // the launcher opens around it. Without an origin element (or with reduced
    // motion) flyCardToLauncher lands immediately.
    if (fromEl) flyCardToLauncher(fromEl, payload, land, attachIcon)
    else land()
  }
  // the pin-picker's "New Dashboard" row: swap the open modal to create mode in place
  const switchToCreate = () => {
    flushSync(() => setModalMode("create"))
    launcherApi.current?.relayout()
  }

  const cardActions: CardActionsValue = {
    // while the agent is working, the launcher is not a target: no drags (see
    // DragProvider below) and no card actions
    busy: launcherLabel?.busy ?? false,
    isPinned: (id) => pinnedSourceIds.has(id),
    isAttached: (id) => attachedIds.has(id),
    onPin: openPinModal,
    onUnpin: unpinCard,
    onToggleAttach: toggleAttach,
  }

  /* ---- DASHBOARDS: select one to open it in the content area; its grid /
     banners / comments mutate through these handlers (all scoped to the open
     dashboard). ---- */
  const selectedDash = React.useMemo(() => dashboards.find((d) => d.id === selectedDashId) ?? null, [dashboards, selectedDashId])
  const selectDashboard = (id: string) => {
    if (!supportsDashboards) return
    setSelectedDashId(id)
    setActiveReport(null)
    resetSpecial()
    beginLoad()
  }
  const patchDash = (id: string, fn: (d: Dashboard) => Dashboard) =>
    setDashboards((prev) => prev.map((d) => (d.id === id ? fn(d) : d)))
  const patchTile = (dashId: string, tileId: string, fn: (t: Dashboard["tiles"][number]) => Dashboard["tiles"][number]) =>
    patchDash(dashId, (d) => ({ ...d, tiles: d.tiles.map((t) => (t.id === tileId ? fn(t) : t)) }))
  const dashboardHandlers: DashboardHandlers = {
    onReorder: (tiles) => selectedDashId && patchDash(selectedDashId, (d) => ({ ...d, tiles })),
    onResize: (tileId, size) => selectedDashId && patchTile(selectedDashId, tileId, (t) => ({ ...t, size })),
    onUnpinTile: (tileId) => {
      if (!selectedDashId) return
      const dash = dashboards.find((d) => d.id === selectedDashId)
      const index = dash ? dash.tiles.findIndex((t) => t.id === tileId) : -1
      if (!dash || index < 0) return
      const removed: RemovedTile[] = [{ dashId: dash.id, index, tile: dash.tiles[index] }]
      patchDash(selectedDashId, (d) => ({ ...d, tiles: d.tiles.filter((t) => t.id !== tileId) }))
      notifyPinDeleted(`Removed from ${dash.name}`, () => setDashboards((prev) => reinsertTiles(prev, removed)))
    },
    onAddComment: (tileId, text) =>
      selectedDashId &&
      patchTile(selectedDashId, tileId, (t) => ({
        ...t,
        comments: [...t.comments, { id: nextId("c"), author: "Bal Sieber", me: true, text, time: "now" }],
        unread: false,
      })),
    onMarkRead: (tileId) => selectedDashId && patchTile(selectedDashId, tileId, (t) => ({ ...t, unread: false })),
    onAddBanner: (b) => selectedDashId && patchDash(selectedDashId, (d) => ({ ...d, banners: [...d.banners, { id: nextId("banner"), ...b }] })),
    onRemoveBanner: (bid) => selectedDashId && patchDash(selectedDashId, (d) => ({ ...d, banners: d.banners.filter((x) => x.id !== bid) })),
  }

  // the shared handles a preset's render slots may reach into (rebuilt per render
  // so navSelected stays live for the content body's view switching)
  const ctx: DemoContext = {
    navSelected,
    selectNav,
    activeReport,
    selectedDash,
    dashboardHandlers,
    bannerComposerOpen,
    openBannerComposer: () => setBannerComposerOpen(true),
    closeBannerComposer: () => setBannerComposerOpen(false),
    openSaveModal: openCreateModal,
    dashboards,
    // deferred through an arrow for the same reason startChat is: ctx is built
    // above this handler's const binding
    createDashboard: (name, opts) => createDashboard(name, opts),
    selectDashboard,
    launcher: launcherApi,
    actionsRef,
    regionRef,
    dockRef,
    cardActions,
    loading,
    specialView: showContextEngine ? "context" : settingsTab != null ? "settings" : null,
    settingsTab: settingsTab ?? "personal",
    onSettingsTab: (t) => setSettingsTab(t),
    contextDocs,
    teamMembers,
    openAddContext,
    openAddTeamMember,
    showMessage: showAgentMessage,
    // deferred through an arrow: ctx is built above the chat handlers' const
    // bindings, but startChat only fires from user events, well after init
    startChat: (text, opts) => startPresetChat(text, opts),
    send: (text, attachments) => handleNewChat(text, attachments),
    collapseChat: () => setChatHidden(true),
    expandNav: () => {
      navPinnedOpen.current = true
      setNavCollapsed(false)
    },
    navFolded: navCollapsed,
    foldNav: (folded) => setNavCollapsed(folded),
    openAgentHome: () => setSubCollapsed(false),
    setContextOpen: (open) => setContextOpen(open),
  }


  /* ---- the saved-collection group (Dashboards): the SAME rows, kebab and
     Organize action wherever it renders. An onboarding preset's sub-nav is
     taken by the setup checklist, so it can ask for the group in the PRIMARY
     nav instead (collection.inPrimaryNav) — the portal's Dashboards section,
     which arrives as a milestone once the first board exists. ---- */
  const collectionGroup = (
                <div className="st-sub__grp" ref={dashGrpRef} data-collection-group>
                  <CollapsibleSection
                    label={preset.collection.label}
                    count={dashboards.length}
                    organize={dashboards.length ? () => selectDashboard(dashboards[0].id) : undefined}
                  >
                    <NavList>
                      {dashboards.map((d) =>
                        renamingId === d.id ? (
                          <EditRow
                            key={d.id}
                            initial={d.name}
                            leading={navIconSlot(preset.collection.itemIcon)}
                            onCommit={(v) => renameDashboard(d.id, v)}
                            onCancel={() => setRenamingId(null)}
                          />
                        ) : (
                          <React.Fragment key={d.id}>
                            <NavItem
                              icon={preset.collection.itemIcon}
                              data-drop="dashboard"
                              data-dash-id={d.id}
                              data-dash-name={d.name}
                              current={selectedDashId === d.id}
                              onClick={supportsDashboards ? () => selectDashboard(d.id) : undefined}
                              tail={
                                <span className="st-row-tail">
                                  {/* what KIND of board this is, before the count:
                                      a frozen snapshot or a live one. On an empty
                                      board it is the only thing in the tail, which
                                      is the point — the kind is true from the
                                      moment it exists (Bal, 2026-08-27). */}
                                  <Icon
                                    name={DASH_VIEW_ICON[d.view ?? "snapshot"]}
                                    size={16}
                                   
                                    className="text-[var(--ctl-icon)]"
                                    aria-label={d.view === "live" ? "Live dashboard" : "Snapshot dashboard"}
                                  />
                                  {d.tiles.length > 0 && <Chip variant="new">{d.tiles.length}</Chip>}
                                  <Kebab
                                    className="st-dash-kebab"
                                    items={[
                                      { key: "edit", icon: "pencil", label: "Rename", onSelect: () => setRenamingId(d.id) },
                                      { key: "versions", icon: "copy", label: "Versions", onSelect: () => toggleVersions(d.id) },
                                      { key: "archive", icon: "archive", label: "Archive", danger: true, onSelect: () => archiveDashboard(d.id) },
                                    ]}
                                  />
                                </span>
                              }
                            >
                              {d.name}
                            </NavItem>
                            {versionsOpenFor === d.id && (
                              <div className="dz-versions">
                                {d.tiles.length === 0 ? (
                                  <span className="dz-version__empty">No previous versions yet</span>
                                ) : (
                                  DASH_VERSIONS.map((v, i) => (
                                    <button
                                      key={i}
                                      type="button"
                                      className={cn("dz-version", activeVersion[d.id] === i && "is-active")}
                                      aria-current={activeVersion[d.id] === i || undefined}
                                      onClick={() => applyDashboardVersion(d.id, i, v.rotate, v.scale)}
                                    >
                                      <Icon name="history" size={16} className="dz-version__ic" />
                                      <span>Week of {weekLabel(i + 1)}</span>
                                      {activeVersion[d.id] === i && <Checkmark filled size={18} className="dz-version__check" />}
                                    </button>
                                  ))
                                )}
                              </div>
                            )}
                          </React.Fragment>
                        )
                      )}
                    </NavList>
                  </CollapsibleSection>
                </div>
  )

  /* the collection group in its PRIMARY-nav seat: it ARRIVES with its first row,
     so it wears the attention beat the moment it appears. A preset seats it
     either ABOVE the product sections (collection.primaryNavTop — the portal's
     Dashboards, straight under Onboarding) or below them. */
  // did a named section claim the collection group? (else it falls to the foot)
  const collectionSeated =
    !!preset.collection.primaryNavAfter &&
    preset.nav.some((sec) => sec.label === preset.collection.primaryNavAfter)

  const collectionSlot =
    !preset.collection.hideWhenEmpty || dashboards.length > 0 ? (
      <div className="mt-2 st-nav-arrive" key={dashboards.length > 0 ? "has" : "none"}>
        {collectionGroup}
      </div>
    ) : null

  /* ---- the travelling agent avatar rides to the new active slot on collapse
     itself; the Demo only asks it to FOLLOW the moving slot on the OTHER layout
     shifts (nav collapse / chat open) ---- */
  const firstShift = React.useRef(true)
  React.useEffect(() => {
    if (firstShift.current) {
      firstShift.current = false
      return
    }
    avRef.current?.follow(440)
  }, [navCollapsed, chatVisible])

  /* a boot preset's columns BUILD IN (pv-boot-sub translates the sub column)
     right as the avatar takes its one-shot first position, so it would seat on
     a mid-animation slot rect and sit off to the left until the next layout
     shift. Track the slot through the whole build so it lands true. */
  React.useEffect(() => {
    if (preset.boot) avRef.current?.follow(1000)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  /* ---- the live conversation (host-driven): the renderer emits the user turn
     (with any dropped-card attachments), then the preset scripts the reply ---- */
  const startConversation = (text: string, attachments?: Attachment[]) => {
    const api = chatApi.current
    if (!api) return
    api.clear()
    api.user(text, attachments)
    preset.conversation.respond(api, text, {
      attachments,
      // a report replaces the content: save + close the conversation so the report
      // is visible, clear any open dashboard, and skeleton-load it in
      openReport: (id, name) => {
        saveActive()
        setActiveId(null)
        setSelectedDashId(null)
        setActiveReport({ id, name })
        resetSpecial()
        setWorkOpen(false)
        setChatAtt([])
        beginLoad()
      },
      showMessage: showAgentMessage,
      startChat: (text, opts) => startPresetChat(text, opts),
    })
  }

  const saveActive = () => {
    const api = chatApi.current
    if (!activeId || !api) return
    const html = api.snapshot()
    const patch = (c: Chat) => (c.id === activeId ? { ...c, history: html } : c)
    setChats((prev) => prev.map(patch))
    setSavedChats((prev) => prev.map(patch))
  }

  // opening a chat contracts the nav to make room, UNLESS the visitor opened the
  // nav themselves (the expand toggle): an explicit open stays open across
  // page switches and their tied chats
  const navPinnedOpen = React.useRef(false)
  const openChatSurface = () => {
    if (!navPinnedOpen.current) setNavCollapsed(true)
    setNavOpen(false)
    setAgentOpen(false)
    setChatHidden(false)
  }

  // a follow-up in the OPEN chat: the renderer emits the user turn (with any
  // staged card attachments), then the preset may script the reply; otherwise
  // the generic acknowledgement plays
  const sendFollowUp = (text: string, attachments: Attachment[]) => {
    const api = chatApi.current
    if (!api) return
    api.user(text, attachments)
    setChatAtt([])
    const handled = preset.conversation.followUp?.(api, text, attachments, {
      showMessage: showAgentMessage,
      startChat: (t, o) => startPresetChat(t, o),
    })
    if (!handled) api.think("Got it, let me pull that together for you.", { loops: 1 })
  }

  const handleNewChat = (text: string, attachments?: Attachment[], opts?: { title?: string }) => {
    // an onboarding that keeps ONE thread: a launcher send joins the active
    // conversation as a follow-up (re-opening it if the panel was closed)
    if (!opts?.title && preset.conversation.sendToActive?.()) {
      // the section's tied conversation wins over whatever happens to be active
      const target = navChatFor(navSelected)?.id ?? activeId ?? preset.boot?.openChatId ?? null
      if (target) {
        setLauncherAtt([])
        const wasOpen = chatVisible && activeId === target
        if (!wasOpen) openChat(target)
        const send = () => sendFollowUp(text, attachments ?? [])
        if (wasOpen) send()
        else window.setTimeout(send, 700)
        return
      }
    }
    saveActive()
    const title =
      opts?.title ?? (text.trim() ? summarize(text) : attachments?.[0]?.title ? summarize(attachments[0].title) : "New chat")
    const c: Chat = { id: "chat-" + seq.current++, title, firstText: text, history: "" }
    setChats((prev) => [c, ...prev])
    setActiveId(c.id)
    const wasClosed = !workOpen
    openChatSurface()
    setWorkOpen(true)
    setLauncherAtt([]) // these are being consumed by this send
    const build = () => startConversation(text, attachments)
    if (wasClosed) window.setTimeout(build, 460)
    else build()
  }

  // a preset CTA's scripted chat (ctx.startChat): with a `title`, reuse the chat
  // already wearing it — re-running the script fresh — instead of stacking a
  // duplicate row per click (the portal's Install Snippet / Begin buttons)
  const startPresetChat = (text: string, opts?: { title?: string; attachments?: Attachment[] }) => {
    const existing = opts?.title
      ? chats.find((c) => c.title === opts.title) ?? savedChats.find((c) => c.title === opts.title)
      : undefined
    if (!existing) {
      handleNewChat(text, opts?.attachments, opts)
      return
    }
    if (existing.id !== activeId) saveActive()
    setActiveId(existing.id)
    const wasClosed = !workOpen
    openChatSurface()
    setWorkOpen(true)
    const build = () => startConversation(text, opts?.attachments)
    if (wasClosed) window.setTimeout(build, 460)
    else build()
  }

  const openChat = (id: string) => {
    const c = findChat(id)
    if (!c) return
    if (id === activeId && workOpen) {
      // the same conversation, folded away: just show it again
      if (chatHidden) openChatSurface()
      return
    }
    if (id !== activeId) saveActive()
    setActiveId(id)
    const wasClosed = !workOpen
    openChatSurface()
    setWorkOpen(true)
    const load = () => {
      const api = chatApi.current
      if (!api) return
      if (c.history) api.restore(c.history)
      else startConversation(c.firstText || c.title)
    }
    if (wasClosed) window.setTimeout(load, 460)
    else load()
  }

  openChatRef.current = openChat

  const closeChat = () => {
    saveActive()
    setWorkOpen(false)
    setChatHidden(false)
    setActiveId(null)
    setChatAtt([])
  }

  // a report chip in ANY thread re-opens the report content in the content area.
  // Delegated off data-report-open (not a mounted handler) so the chip still
  // works after a chat is restored from its frozen history snapshot.
  const onChatClick = (e: React.MouseEvent) => {
    if (!(e.target as HTMLElement).closest?.("[data-report-open]")) return
    setSelectedDashId(null)
    setActiveReport(null)
    resetSpecial()
    beginLoad()
    if (window.innerWidth < 1024) setWorkOpen(false) // the compact chat sheet covers the content
  }

  // save / un-save / rename / archive operate on a specific id (a kebab can't rely on
  // activeId — it would be set in the same tick and read stale)
  const saveChat = (id: string) => {
    const c = findChat(id)
    if (!c || c.saved) return
    setChats((prev) => prev.filter((x) => x.id !== id))
    setSavedChats((prev) => [{ ...c, saved: true }, ...prev])
  }
  const unsaveChat = (id: string) => {
    const c = findChat(id)
    if (!c || !c.saved) return
    setSavedChats((prev) => prev.filter((x) => x.id !== id))
    setChats((prev) => [{ ...c, saved: false }, ...prev])
  }
  const renameChat = (id: string, title: string) => {
    const t = title.trim()
    setRenamingId(null)
    if (!t) return
    const patch = (c: Chat) => (c.id === id ? { ...c, title: t } : c)
    setChats((prev) => prev.map(patch))
    setSavedChats((prev) => prev.map(patch))
  }
  const archiveChat = (id: string) => {
    setChats((prev) => prev.filter((x) => x.id !== id))
    setSavedChats((prev) => prev.filter((x) => x.id !== id))
    if (activeId === id) {
      setWorkOpen(false)
      setActiveId(null)
    }
  }
  const renameDashboard = (id: string, name: string) => {
    const t = name.trim()
    setRenamingId(null)
    if (!t) return
    setDashboards((prev) => prev.map((d) => (d.id === id ? { ...d, name: t } : d)))
  }
  const archiveDashboard = (id: string) => {
    setDashboards((prev) => prev.filter((d) => d.id !== id))
    if (selectedDashId === id) setSelectedDashId(null)
  }

  const handleOption = (act: ChatPanelOption) => {
    if (!activeId) return
    if (act === "save") saveChat(activeId)
    else if (act === "unsave") unsaveChat(activeId)
    else if (act === "rename") setRenamingId(activeId)
    else if (act === "archive") archiveChat(activeId)
  }

  /* ---- Save-to-collection: the launcher modal -> saving -> green notif -> row.
     A brand-new dashboard starts empty (no chip) until cards are pinned; we open
     it straight away so the user lands on the empty board ready to fill. ---- */
  const createDashboard = (name: string, opts?: { open?: boolean; pin?: CardRef; view?: DashView }) => {
    const id = nextId("dash")
    // a board created FROM a card arrives holding it (the pin walkthrough:
    // there is no dashboard to pick yet, so creating one is the pin)
    const tiles = opts?.pin ? [makeTileFromCard(opts.pin)] : []
    // the Snapshot / Live choice made at creation is the BOARD's, kept for good
    setDashboards((prev) => [{ id, name, tiles, banners: [], view: opts?.view ?? "snapshot" }, ...prev])
    // a walkthrough that wants the visitor to CLICK into the new row passes
    // open:false, so the board doesn't steal the beat
    if (supportsDashboards && opts?.open !== false) {
      setActiveReport(null)
      setSelectedDashId(id)
    }
    return id
  }
  const handleSaveDashboard = (name: string, view: DashView) => {
    createDashboard(name, { view })
  }

  /* ---- drag-to-launcher: a dropped card STAGES as an attachment in the launcher
     composer (new chat) or the open chat (follow-up), or pins to a collection row.
     The user then writes their message and sends — the drop never auto-sends. ---- */
  const dragCb: DragCallbacks = {
    onDropLauncher: (p) => {
      setLauncherAtt((prev) => stage(prev, p))
      launcherApi.current?.openInput()
    },
    onDropDashboard: (_id, name, p) => {
      // dropping a card on a dashboard row IS a pin (fills the card's pin + drops
      // the real tile onto that board, carried in the drag payload)
      if (p.sourceId) applyPin({ id: p.sourceId, title: p.title, accent: p.accent, tile: p.tile as TileDescriptor | undefined }, [name])
      launcherApi.current?.showNotification("New pin created", `Pinned to the ${name || "dashboard"} dashboard`)
    },
    onDropChat: (p) => setChatAtt((prev) => stage(prev, p)),
    launcher: launcherApi,
  }

  // map the preset's coach copy onto the shared refs it points at
  const coachRefs: Record<string, React.RefObject<HTMLDivElement | null>> = {
    collection: dashGrpRef,
    actions: actionsRef,
  }
  const coaches: CoachTarget[] = preset.coaches.map((c) => ({
    ref: coachRefs[c.target],
    side: c.side,
    title: c.title,
    desc: c.desc,
  }))

  const chatKebab = (c: Chat) => (
    <Kebab
      items={
        c.saved
          ? [
              { key: "unsave", icon: "bookmark", label: "Un-save Chat", filled: true, onSelect: () => unsaveChat(c.id) },
              { key: "rename", icon: "pencil", label: "Rename", onSelect: () => setRenamingId(c.id) },
              { key: "archive", icon: "archive", label: "Archive", danger: true, onSelect: () => archiveChat(c.id) },
            ]
          : [
              { key: "save", icon: "bookmark", label: "Save Chat", onSelect: () => saveChat(c.id) },
              { key: "rename", icon: "pencil", label: "Rename", onSelect: () => setRenamingId(c.id) },
              { key: "archive", icon: "archive", label: "Archive", danger: true, onSelect: () => archiveChat(c.id) },
            ]
      }
    />
  )

  const chatRow = (c: Chat) =>
    renamingId === c.id ? (
      <EditRow
        key={c.id}
        initial={c.title}
        leading={<span className="st-chat-dot" />}
        onCommit={(v) => renameChat(c.id, v)}
        onCancel={() => setRenamingId(null)}
      />
    ) : (
      <NavItem
        key={c.id}
        leading={<span className="st-chat-dot" />}
        current={activeId === c.id}
        onClick={() => openChat(c.id)}
        tail={chatKebab(c)}
      >
        {c.title}
      </NavItem>
    )

  const HeaderActions = preset.content.HeaderActions
  const ContentBody = preset.content.Body
  const currentNav = navItemsFlat.find((i) => i.id === navSelected) // drives the content-header title + icon
  // a preset can restyle the content header independently of the nav row that
  // opened it (the portal's report name + document icon); same stable-per-mount
  // hook pattern as useItems
  // eslint-disable-next-line react-hooks/rules-of-hooks
  const headerOverride = preset.content.useHeader?.(navSelected) ?? null
  // the locked-row badge, live (the portal flips "Snippet required" to
  // "Gathering Data" once the snippet is in); same stable-per-mount hook pattern
  // eslint-disable-next-line react-hooks/rules-of-hooks
  const lockedBadge = preset.useLockedBadge?.() ?? preset.lockedBadge
  // live per-row locks (an onboarding nav unlocking as the visitor advances);
  // same stable-per-mount hook pattern
  // eslint-disable-next-line react-hooks/rules-of-hooks
  const navLocks = preset.useNavLocks?.() ?? null
  const isLocked = (it: { id: string; locked?: boolean }) => navLocks?.[it.id] ?? it.locked ?? false
  // live per-row DONE marks (a completed onboarding section); same pattern
  // eslint-disable-next-line react-hooks/rules-of-hooks
  const navDone = preset.useNavDone?.() ?? null
  const navHidden = preset.useNavHidden?.() ?? null
  const navCounts = preset.useNavCounts?.() ?? null
  // eslint-disable-next-line react-hooks/rules-of-hooks
  const navTags = preset.useNavTags?.() ?? null
  // eslint-disable-next-line react-hooks/rules-of-hooks
  const navSectionTones = preset.useNavSectionTones?.() ?? null
  const navConnect = preset.useNavConnect?.() ?? null
  // the nav sections' open / closed state (a section may start closed); when
  // the preset's auto-open flips true every section still in the nav opens
  const [navSecCollapsed, setNavSecCollapsed] = React.useState<Record<string, boolean>>(() =>
    Object.fromEntries(preset.nav.map((s) => [s.label, !!s.defaultCollapsed]))
  )
  const navAutoOpen = preset.useNavSectionsAutoOpen?.() ?? false
  React.useEffect(() => {
    if (navAutoOpen) setNavSecCollapsed({})
  }, [navAutoOpen])
  const isGated = (it: { id: string; locked?: boolean }) => !isLocked(it) && !!navConnect?.[it.id]
  // the live nav: hidden rows drop out, and a section with no rows left goes too
  // (memoized on the hidden SET, not the hook's fresh object, so it is stable
  // across renders and the leave sequence below runs once per departure)
  const hiddenKey = navHidden ? Object.keys(navHidden).filter((k) => navHidden[k]).sort().join("|") : ""
  const navSections = React.useMemo(
    () =>
      hiddenKey
        ? preset.nav
            .map((s) => {
              const items = s.items.filter((it) => !navHidden?.[it.id])
              // the rolled-up pill counts what is actually in there now
              return { ...s, items, count: s.count == null ? s.count : items.length }
            })
            .filter((s) => s.items.length > 0)
        : preset.nav,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [preset.nav, hiddenKey]
  )
  const navItemsLive = React.useMemo(() => navSections.flatMap((s) => s.items), [navSections])
  // a section that LEAVES the nav (its rows all hidden) animates out instead of
  // vanishing: its rows light up done (phase 1), fold into a "<label> complete"
  // card (phase 2), and the card fades away (phase 3)
  const [leavingSections, setLeavingSections] = React.useState<{ label: string; items: NavItemDef[]; phase: 1 | 2 | 3 }[]>([])
  const prevSectionsRef = React.useRef(navSections)
  React.useEffect(() => {
    const prev = prevSectionsRef.current
    prevSectionsRef.current = navSections
    const gone = prev.filter((s) => !navSections.some((n) => n.label === s.label))
    if (gone.length === 0) return
    gone.forEach((s) => {
      setLeavingSections((l) => [...l.filter((x) => x.label !== s.label), { label: s.label, items: s.items, phase: 1 }])
      const setPhase = (phase: 2 | 3) => setLeavingSections((l) => l.map((x) => (x.label === s.label ? { ...x, phase } : x)))
      // (the timers outlive this effect on purpose: a re-run must not cut the sequence)
      window.setTimeout(() => setPhase(2), 900)
      window.setTimeout(() => setPhase(3), 900 + 1700)
      window.setTimeout(() => setLeavingSections((l) => l.filter((x) => x.label !== s.label)), 900 + 1700 + 520)
    })
  }, [navSections])
  // the Context Engine / Settings views, then an open dashboard or report, override
  // the nav view for the header title + icon
  const headerIcon: IconName = showContextEngine
    ? "brain"
    : settingsTab != null
      ? "settings"
      : selectedDash
        ? "layout-dashboard"
        : activeReport
          ? "file-text"
          : headerOverride?.icon ?? currentNav?.icon ?? preset.content.icon
  const headerTitle = showContextEngine
    ? "Context Engine"
    : settingsTab != null
      ? "Settings"
      : selectedDash
        ? selectedDash.name
        : activeReport
          ? activeReport.name
          : headerOverride?.title ?? currentNav?.label ?? preset.content.title
  // a dashboard / report / special view is a DIFFERENT view than any nav item, so no
  // primary-nav row is "current" while one is open
  const navActive = !selectedDash && !activeReport && !showContextEngine && settingsTab == null

  return (
    <DemoIdentityProvider value={identity}>
    <DragProvider cb={dragCb} ghostIcon={attachIcon} disabled={dragDisabled || (launcherLabel?.busy ?? false)}>
      <WorkspaceShell
        navCollapsed={navCollapsed}
        subCollapsed={subCollapsed || agentHomeHidden}
        workOpen={chatVisible}
        navOpen={navOpen}
        agentOpen={agentOpen}
        onNavOpenChange={setNavOpen}
        onAgentOpenChange={setAgentOpen}
        onResize={() => {
          launcherApi.current?.relayout()
          avRef.current?.travel(0)
        }}
        /* ===================== COLUMN 1: primary nav ===================== */
        primaryNav={
          <LayoutColumn as="aside" variant="card" className={bootCls("pv-boot-nav")}>
            <ColumnHeader className={cn("gap-2.5", navCollapsed ? "justify-center" : "pr-3 pl-5")}>
              {!navCollapsed && (
                <BrandMark mark={preset.brand.mark} logo={brandLogo} wordmark={brandWordmark}>
                  {brandName}
                </BrandMark>
              )}
              <IconButton
                icon={navCollapsed ? "chevrons-right" : "chevrons-left"}
                motion={navCollapsed ? "arrow-right" : "arrow-left"}
                className={cn(!navCollapsed && "ml-auto")}
                aria-label={navCollapsed ? "Expand navigation" : "Collapse navigation"}
                onClick={() => {
                  navPinnedOpen.current = navCollapsed // expanding pins it open; collapsing unpins
                  setNavCollapsed((c) => !c)
                }}
              />
            </ColumnHeader>

            <ColumnBody>
              {navCollapsed ? (
                <div className="flex flex-col items-center gap-0.5">
                  {/* the nav's top slot, folded (types.ts NavTop) */}
                  {preset.NavTop && <preset.NavTop ctx={ctx} collapsed />}
                  {navItemsLive.map((it) => (
                    <NavItem
                      key={it.id}
                      icon={it.icon}
                      collapsed
                      title={it.label}
                      current={navActive && navSelected === it.id}
                      onClick={
                        isLocked(it)
                          ? preset.onNavLocked
                            ? () => preset.onNavLocked?.(it.id, ctx)
                            : undefined
                          : isGated(it)
                            ? () => preset.onNavConnect?.(it.id, ctx)
                            : () => selectNav(it.id)
                      }
                      aria-disabled={(isLocked(it) && !preset.onNavLocked) || undefined}
                      // a completed onboarding section: the green check rides the icon;
                      // a connect-gated one: the plug
                      mark={
                        navDone?.[it.id] ? (
                          <Checkmark filled size={12} className="bg-success" />
                        ) : navTags?.[it.id] && navTags[it.id]!.tone !== "neutral" ? (
                          // the rail has no room for the pill, so the tag's TONE
                          // rides the icon as a dot (orange = needs attention).
                          // A NEUTRAL tag is a fact about the row ("Start here",
                          // "Free"), not a state, and a fact has no dot: as a
                          // white disc on the Welcome row it read as a defect
                          // (Bal, 2026-10-07).
                          <span
                            title={navTags[it.id]!.text}
                            className="block size-2.5 rounded-full [corner-shape:round] ring-2 ring-[var(--card)]"
                            style={{ background: `var(--${navTags[it.id]!.tone})` }}
                          />
                        ) : isLocked(it) || isGated(it) ? (
                          // a locked feature: the padlock; a connect-gated one: the plug
                          <span className="grid size-3.5 place-items-center rounded-full [corner-shape:round] bg-fill text-[var(--ctl-icon)]">
                            <Icon name={isLocked(it) ? "lock" : "plug"} size={12} />
                          </span>
                        ) : undefined
                      }
                    >
                      {it.label}
                    </NavItem>
                  ))}
                  {preset.NavExtra && <preset.NavExtra ctx={ctx} collapsed />}
                </div>
              ) : (
                <>
                  {preset.NavTop && <preset.NavTop ctx={ctx} />}
                  {preset.nav.map((sec, i) => {
                    const section = navSections.find((n) => n.label === sec.label)
                    const leaving = leavingSections.find((l) => l.label === sec.label)
                    if (!section && leaving)
                      return (
                        <div key={sec.label} className={cn("st-nav-leave", `is-p${leaving.phase}`, i > 0 && "mt-2")} data-nav-leaving={leaving.phase}>
                          <div className="st-nav-leave__in">
                          <div className="st-nav-leave__rows">
                            <CollapsibleSection label={sec.label} count={leaving.items.length}>
                              <NavList>
                                {leaving.items.map((it) => (
                                  <NavItem key={it.id} icon={it.icon} tail={<Checkmark filled size={16} className="bg-success" />}>
                                    {it.label}
                                  </NavItem>
                                ))}
                              </NavList>
                            </CollapsibleSection>
                          </div>
                          <div className="st-nav-leave__card">
                            <Checkmark filled size={18} className="bg-success" />
                            <span>{sec.label} complete</span>
                          </div>
                          </div>
                        </div>
                      )
                    if (!section) return null
                    return (
                    <React.Fragment key={section.label}>
                    <CollapsibleSection
                      label={section.label}
                      count={
                        navSectionTones?.[section.label] ? (
                          <StatusBadge
                            tone={navSectionTones[section.label]!}
                            dot={false}
                            className="h-[20px] min-w-[20px] justify-center px-1.5 text-[11px] tabular-nums"
                          >
                            {section.items.length}
                          </StatusBadge>
                        ) : (
                          section.items.length
                        )
                      }
                      collapsed={!!navSecCollapsed[section.label]}
                      onCollapsedChange={(c) => setNavSecCollapsed((m) => ({ ...m, [section.label]: c }))}
                      className={i > 0 ? "mt-2" : undefined}
                    >
                      {preset.NavSectionTop && <preset.NavSectionTop ctx={ctx} section={section.label} />}
                      <NavList>
                        {section.items.map((it) => (
                          <NavItem
                            key={it.id}
                            icon={it.icon}
                            current={navActive && navSelected === it.id}
                            // a LOCKED row can still answer for itself when the
                            // preset says how (onNavLocked); it just never opens
                            onClick={
                              isLocked(it)
                                ? preset.onNavLocked
                                  ? () => preset.onNavLocked?.(it.id, ctx)
                                  : undefined
                                : it.badge?.variant === "default"
                                  ? undefined
                                  : isGated(it)
                                    ? () => preset.onNavConnect?.(it.id, ctx)
                                    : () => selectNav(it.id)
                            }
                            aria-disabled={
                              (isLocked(it) && !preset.onNavLocked) || it.badge?.variant === "default" || undefined
                            }
                            tail={
                              navTags?.[it.id] ? (
                                // a row with something to say about its own state
                                // says it, in place of the generic gate glyph.
                                // "neutral" is the quiet half of that: a fact
                                // about the row (Sample, Free) rather than a
                                // state that wants attention, so it wears the
                                // house Chip instead of a toned status badge;
                                // and, unlike badge:"default", the row stays
                                // live, because a fact is not a closed door.
                                navTags[it.id]!.tone === "neutral" ? (
                                  <Chip>{navTags[it.id]!.text}</Chip>
                                ) : (
                                  /* ★ THE CHIP'S OWN BOX, AND NO DOT (Bal, 2026-09-17). One row's
                                     tail flips between a neutral fact ("Start here", "Sample",
                                     "Free") and a toned state ("Inactive", "Active"), and the two
                                     were different heights — the rail visibly re-flowed on a state
                                     change. Same pill, same 18px, tone in the fill; the dot went
                                     with the extra height, because in a 4px-wide tail beside a
                                     label it reads as a bullet rather than as a status mark. */
                                  <StatusBadge
                                    size="sm"
                                    dot={false}
                                    tone={navTags[it.id]!.tone as "success" | "warning" | "info" | "destructive"}
                                    icon={navTags[it.id]!.icon}
                                  >
                                    {navTags[it.id]!.text}
                                  </StatusBadge>
                                )
                              ) : isGated(it) ? (
                                // a connect-gated feature: the plug (a click opens the integrations)
                                <Icon name="plug" size={16} className="text-[var(--ctl-icon)]" />
                              ) : isLocked(it) ? (
                                // a locked feature: the preset's (live) badge copy — the
                                // portal's "Snippet required" / "Gathering Data" — or the
                                // quiet gray padlock, which a row can insist on (lockIcon)
                                lockedBadge && !it.lockIcon ? (
                                  <Chip>{lockedBadge}</Chip>
                                ) : (
                                  <Icon name="lock" size={16} className="text-[var(--ctl-icon)]" />
                                )
                              ) : navDone?.[it.id] ? (
                                // a completed onboarding section: the filled green check disc
                                <Checkmark filled size={16} className="bg-success" />
                              ) : it.badge ? (
                                <Chip variant={it.badge.variant === "default" ? "neutral" : "new"}>{it.badge.text}</Chip>
                              ) : navCounts?.[it.id] != null ? (
                                // a live count (one list, one campaign); green when the preset says so
                                typeof navCounts[it.id] === "object" && (navCounts[it.id] as { tone?: string }).tone === "success" ? (
                                  <StatusBadge tone="success" dot={false} className="h-[20px] min-w-[20px] justify-center px-1.5 text-[11px] tabular-nums">
                                    {(navCounts[it.id] as { n: number }).n}
                                  </StatusBadge>
                                ) : (
                                  <Chip>{typeof navCounts[it.id] === "object" ? (navCounts[it.id] as { n: number }).n : (navCounts[it.id] as number)}</Chip>
                                )
                              ) : undefined
                            }
                          >
                            {it.label}
                          </NavItem>
                        ))}
                      </NavList>
                    </CollapsibleSection>
                    {/* the saved collection can sit directly under a named
                        section rather than at the foot of the nav (the portal's
                        Dashboards, under Onboarding) */}
                    {preset.collection.inPrimaryNav &&
                      preset.collection.primaryNavAfter === section.label &&
                      collectionSlot}
                    </React.Fragment>
                    )
                  })}
                  {/* an onboarding preset keeps its saved collection in the
                      PRIMARY nav (its sub-nav is the setup checklist). The group
                      ARRIVES with the first row, so it wears the attention beat
                      the moment it appears. */}
                  {preset.collection.inPrimaryNav && !collectionSeated && collectionSlot}
                  {preset.NavExtra && <preset.NavExtra ctx={ctx} />}
                </>
              )}
            </ColumnBody>

            <ColumnFooter className={cn("flex flex-col gap-0.5 pt-3 pb-4", navCollapsed ? "items-center px-3" : "px-4")}>
              {/* a preset can replace the whole footer block (the portal's trial
                  card + Education + Settings CTA); the collapsed rail renders the
                  preset's NavRail, or falls back to a plain Settings icon */}
              {preset.NavFooter && !navCollapsed ? (
                <preset.NavFooter ctx={ctx} />
              ) : preset.NavRail && navCollapsed ? (
                <preset.NavRail ctx={ctx} />
              ) : preset.NavFooter ? (
                <NavItem icon="settings" collapsed title="Settings">
                  Settings
                </NavItem>
              ) : (
                <>
              {/* trial upsell ([client]'s nav-footer card): hidden on the collapsed
                  icon rail, where there is no room for it */}
              {!navCollapsed && (
                <TrialCard
                  className="mb-2.5"
                  title="Your demo expires in 14 days"
                  progress={18}
                  features={[
                    "Unlimited insights and reports",
                    "One workspace for every client",
                    "Dashboards you can share",
                  ]}
                  countdown="23:59:59"
                  offer="20% off if you upgrade in the next 24 hours"
                />
              )}
              <NavItem
                icon="settings"
                collapsed={navCollapsed}
                title="Settings"
                current={settingsTab != null}
                onClick={preset.settings ? () => openSettings() : undefined}
                tail={
                  <span className="st-badge">
                    <span className="st-badge__dot" />
                    Online
                  </span>
                }
              >
                Settings
              </NavItem>
                </>
              )}
              {showAccount && (
                <AccountCard name="Bal Sieber" email="bal@onboardingloop.ai" online collapsed={navCollapsed} />
              )}
            </ColumnFooter>
          </LayoutColumn>
        }
        /* ===================== COLUMN 2: agent home (sub nav) ===================== */
        agentHome={
          /* the SLOT is always filled (the shell splices its own gutters and
             cannot take a missing column), but a workspace with no agent home
             leaves it EMPTY: `hidden` takes the column out of the grid, and not
             rendering the contents means the checklist, the Context Engine and
             the understanding meter are not mounted at all rather than mounted
             behind display:none. */
          <LayoutColumn as="aside" variant="card" hidden={agentHomeHidden} className={bootCls("pv-boot-sub")}>
            {agentHomeHidden ? null : (
            <>
            <AgentHomeHeader
              name={AGENT.name}
              role={AGENT.role}
              avatarSrc={AV}
              slotRef={subSlotRef}
              onCollapse={() => setSubCollapsed(true)}
            >
              {/* the preset's header lead-in, above the Context Engine group
                  (the portal's Site Understanding meter) */}
              {preset.contextEngine.HeaderTop && <preset.contextEngine.HeaderTop ctx={ctx} />}
              {/* Context Engine lives inside the gray header; opening it grows the header.
                  When the preset ships live docs, the counts derive from them and
                  "Organize" opens the full Context Engine content view. */}
              <CollapsibleSection
                label={preset.contextEngine.label}
                count={liveContext ? contextDocs.length : ctxItems.length}
                collapsed={!contextOpen}
                onCollapsedChange={(c) => setContextOpen(!c)}
                organize={liveContext ? openContextEngine : undefined}
                // rows ring + pulse as deliveries land; the widened clip box
                // keeps their outline whole (the header never scrolls, so the
                // extra box is safe here)
                clipPad
              >
                <NavList>
                  {liveContext
                    ? CONTEXT_CATEGORIES.map((cat) => (
                        <NavItem key={cat.key} icon={cat.icon} onClick={openContextEngine} tail={<Chip>{contextCounts[cat.key] ?? 0}</Chip>}>
                          {cat.label}
                        </NavItem>
                      ))
                    : ctxItems.map((it) => (
                        <NavItem
                          key={it.label}
                          icon={it.icon}
                          data-ctx-label={it.label}
                          onClick={preset.contextEngine.onItemClick ? () => preset.contextEngine.onItemClick!(it.label, ctx) : undefined}
                          className={preset.contextEngine.useItems ? "pv-ctx-row" : undefined}
                          // key the chip by count so a bump remounts it with a pop
                          tail={<Chip key={it.count} className={preset.contextEngine.useItems ? "pv-ctx-pop" : undefined}>{it.count}</Chip>}
                        >
                          {it.label}
                        </NavItem>
                      ))}
                </NavList>
                {/* a preset's extra content INSIDE the accordion, after the rows —
                    only visible while the dropdown is open (the portal's Add context) */}
                {preset.contextEngine.SectionExtra && <preset.contextEngine.SectionExtra ctx={ctx} />}
              </CollapsibleSection>
              {/* no Add Context while a preset streams its own rows (useItems) —
                  there the AGENT is filling the engine, not the user */}
              {contextOpen && !preset.contextEngine.useItems && (
                <Button
                  variant="secondary"
                  className="mt-2.5 w-full justify-center"
                  onClick={liveContext ? openAddContext : undefined}
                >
                  Add Context
                </Button>
              )}
              {/* Customize — the same live re-skin accordion the styleguide wears,
                  a second CollapsibleSection alongside Context Engine. Public only:
                  a client build applies a fixed brand and never renders it. */}
              {showCustomize && <CustomizePanel skin={skin} className="mt-2" />}
            </AgentHomeHeader>

            {/* New Dashboard — opens the create-dashboard modal, just below the header.
                Secondary CTA (matches "Add Context"); the gap below it (to the first
                sub-nav group) equals the gap above it (to the header divider) = 16px.
                A preset can opt out (the portal's onboarding hides it for now). */}
            {!preset.collection.hideNewButton && (
              <div className="flex-none px-4 pt-4">
                <Button variant="secondary" className="w-full justify-center" onClick={openCreateModal}>
                  New Dashboard
                </Button>
              </div>
            )}

            <ColumnBody>
              {/* an onboarding preset leads with the setup checklist and carries no
                  saved collection / chats yet ([client]'s "Agent Set Up") */}
              {preset.setup && (showSetup || setupLeaving > 0) ? (
                <div className={cn("st-sub__grp", setupLeaving > 0 && `st-nav-leave is-p${setupLeaving}`)} data-slot="setup-checklist" data-setup-leaving={setupLeaving || undefined}>
                  <div className={setupLeaving > 0 ? "st-nav-leave__in" : undefined}>
                  <div className={setupLeaving > 0 ? "st-nav-leave__rows" : undefined}>
                  <CollapsibleSection label={preset.setup.label} count={preset.setup.steps.length}>
                    <div className="bp-setup-list">
                      {preset.setup.steps.map((s, i) => {
                        const active = setupLeaving > 0 ? preset.setup!.steps.length : setupActive
                        const done = setupLeaving > 0 ? preset.setup!.steps.length : Math.max(setupDone, setupActive)
                        return (
                          <ChecklistItem
                            key={s.id}
                            state={i < done ? "done" : i === active ? "open" : "todo"}
                            label={s.label}
                            description={s.description}
                            action={
                              setupLeaving > 0 ? undefined : s.Action ? (
                                <s.Action ctx={ctx} />
                              ) : (
                                <span className="flex gap-2">
                                  <Button size="sm">Continue</Button>
                                  <Button size="sm" variant="tertiary">
                                    Skip
                                  </Button>
                                </span>
                              )
                            }
                          />
                        )
                      })}
                    </div>
                  </CollapsibleSection>
                  </div>
                  {setupLeaving > 0 && (
                    <div className="st-nav-leave__card">
                      <Checkmark filled size={18} className="bg-success" />
                      <span>{preset.setup.label} complete</span>
                    </div>
                  )}
                  </div>
                </div>
              ) : preset.collection.inPrimaryNav ||
                (preset.collection.hideNewButton && dashboards.length === 0) ? null : (
                collectionGroup
              )}

              {/* Saved Chats shows only once one exists (an onboarding workspace
                  starts with none; the group appears with the first save) */}
              {savedChats.length > 0 && (
                <div className="st-sub__grp">
                  <CollapsibleSection label="Saved Chats" count={savedChats.length}>
                    <NavList>{savedChats.map(chatRow)}</NavList>
                  </CollapsibleSection>
                </div>
              )}

              <div className="st-sub__grp">
                <CollapsibleSection label="Recent Chats" count={chats.length}>
                  <NavList>{chats.map(chatRow)}</NavList>
                </CollapsibleSection>
              </div>
            </ColumnBody>

            {/* the agent column's pinned footer, under a divider that mirrors the
                header's: a preset's own block (the portal's AI credit meter and
                its upgrade CTA). It never scrolls away. */}
            {preset.AgentFooter && (
              <ColumnFooter divider className="flex flex-col gap-3 px-4 pt-3.5 pb-4">
                <preset.AgentFooter ctx={ctx} />
              </ColumnFooter>
            )}
            </>
            )}
          </LayoutColumn>
        }
        /* ===================== COLUMN 3: content ===================== */
        content={
          <LayoutColumn as="main" variant="canvas" ref={regionRef} className={bootCls("pv-boot-content")}>
            <ColumnHeader className="st-content__hdr">
              {!agentHomeHidden && (
                <>
                  <AgentDrawerButton
                    src={AV}
                    aria-label={`Open ${AGENT.name}`}
                    onClick={() => { setAgentOpen((o) => !o); setNavOpen(false) }}
                  />
                  <span className="ws-agent-slot" ref={contentSlotRef} />
                </>
              )}
              <span className="st-content__hdricon">
                <Icon name={headerIcon} size={20} />
              </span>
              <ColumnTitle>{headerTitle}</ColumnTitle>

              <div className="st-content__actions" ref={actionsRef}>
                {HeaderActions && !showContextEngine && settingsTab == null && <HeaderActions ctx={ctx} />}
              </div>

              <HamburgerButton onClick={() => { setNavOpen((o) => !o); setAgentOpen(false) }} />
            </ColumnHeader>

            {/* the docked launcher travels up from bottom-centre of this body; a
                preset's Body fills it (empty today — the content pass lands here).
                A subtle blur gradient sits over the body's bottom edge so the
                launcher pops off whatever scrolls beneath it. */}
            <div className="st-content__body" ref={dockRef}>
              {ContentBody && <ContentBody ctx={ctx} />}
              <div className="st-content__fade" aria-hidden="true" />
            </div>
          </LayoutColumn>
        }
        /* ===================== COLUMN 4: AI chat ===================== */
        chat={
          <LayoutColumn
            as="aside"
            variant="card"
            data-drop={chatVisible ? "chat" : undefined}
            // the portal's hand-over: the conversation panel slides in from the
            // right, continuing the intake card's ride
            className={preset.boot?.openChatId ? bootCls("pv-boot-work") : undefined}
          >
            {workOpen && (
              <div className="contents" onClick={onChatClick}>
              <ChatPanel
                attachIcon={attachIcon}
                agent={chatPanel?.agent ?? { avatar: AV, name: AGENT.name, role: AGENT.role }}
                title={activeChat?.title ?? "New chat"}
                saved={activeChat?.saved}
                onClose={closeChat}
                onSend={(t) => sendFollowUp(t, chatAtt)}
                attachments={chatAtt}
                onRemoveAttachment={(i) => setChatAtt((prev) => prev.filter((_, idx) => idx !== i))}
                onOption={chatPanel?.options === false ? undefined : handleOption}
                apiRef={chatApi}
              />
              </div>
            )}
          </LayoutColumn>
        }
      />

      {/* the ONE travelling agent avatar (desktop): the shared floating PNG that rides
          between the agent-home header and the content header on collapse */}
      {!agentHomeHidden && (
      <TravellingAgentAvatar
        ref={avRef}
        src={AV}
        alt={`${AGENT.name}, the agent`}
        collapsed={subCollapsed}
        openSlotRef={subSlotRef}
        collapsedSlotRef={contentSlotRef}
        onReopen={() => setSubCollapsed(false)}
        onTap={onAvatarTap}
      />
      )}

      {/* the launcher: one fixed card + floating PNG, six morph states + coach spotlight */}
      <Launcher
        /* the preset may say who the launcher is ([client] V3's launcher wears
           Olaf, the face its sign-up page introduced); otherwise it is the
           deploy's own agent */
        agentName={launcherComposer?.agentName ?? AGENT.name}
        agentRole={AGENT.role}
        avatarSrc={launcherComposer?.avatarSrc ?? AV}
        team={launcherComposer?.team}
        placeholder={launcherComposer?.placeholder}
        actions={launcherComposer?.actions}
        note={launcherComposer?.note}
        label={launcherLabel?.label}
        kbd={launcherLabel ? (launcherLabel.kbd ?? "") : undefined}
        badge={launcherLabel?.badge}
        busy={launcherLabel?.busy ?? false}
        dockRef={dockRef}
        regionRef={regionRef}
        coaches={coaches}
        accessOptions={preset.accessOptions}
        modalMode={modalMode}
        message={agentMessage ?? undefined}
        contextTypes={preset.contextEngine.contextTypes}
        contextClients={preset.contextEngine.clients?.map((c) => withSites(c, identity.sites))}
        onSaveContext={handleSaveContext}
        teamRoles={preset.settings?.teamRoles}
        onInviteMember={handleInviteMember}
        dashboards={dashboards}
        onPinConfirm={pinConfirm}
        onSwitchToCreate={switchToCreate}
        attachments={launcherAtt}
        attachIcon={attachIcon}
        onRemoveAttachment={(i) => setLauncherAtt((prev) => prev.filter((_, idx) => idx !== i))}
        onNewChat={(text, attachments) => {
          // a preset may take the send somewhere other than the panel
          if (preset.conversation.launcherSend?.(text, attachments)) {
            setLauncherAtt([])
            return
          }
          handleNewChat(text, attachments)
        }}
        onSaveDashboard={handleSaveDashboard}
        onReady={(api) => {
          launcherApi.current = api
          // dev-only test seam (headless can't open base-ui select popups)
          if (import.meta.env.DEV) (window as unknown as { __launcher?: LauncherApi | null }).__launcher = api
        }}
      />
    </DragProvider>
    </DemoIdentityProvider>
  )
}

import * as React from "react"

import { Icon } from "@/components/base/icon"
import { Button } from "@/components/base/button"
import { DateRangePicker } from "@/components/product/calendar"
import {
  Dropdown,
  DropdownTrigger,
  DropdownContent,
  DropdownCheckItem,
} from "@/components/product/dropdown"
import { Choices } from "@/components/product/choices"
import { AnalyticsBody } from "./analytics-content"
import { REPORTS, ReportBuild } from "./analytics-reports"
import { makeSeedDashboard } from "./analytics-dashboard"
import { seedContextDocs, CONTEXT_CLIENTS, CONTEXT_TYPES, seedTeamMembers, TEAM_ROLES } from "./analytics-data"
import type { DemoPreset, SlotProps } from "./types"

// ============================================================================
// ANALYTICS — a CRO-analytics portal. This is the flagship preset: the
// money-ranked insight / portfolio / generated-report content on the Card
// system. It is CONTENT only; it carries no brand and no real client data. The
// public demo shows it in the visitor's chosen skin with invented, generic site
// names (identity.ts DEFAULT_SITES); the [client] client build overrides both the
// skin (clients.ts) and the sites, so it reads as the real [client] portal.
// ============================================================================

const CHOICE_OPTS = [
  { value: "a", label: "Pull the full revenue-leak report" },
  { value: "b", label: "Compare it against last quarter" },
  { value: "c", label: "Just summarise the top 3 issues" },
]

// who a saved view / dashboard is shared with — used both by the create-dashboard
// modal (accessOptions below) and the dashboard header's Access dropdown.
const ACCESS_OPTS = ["Only myself", "My team", "Everyone at the agency"]

/* the dashboard header's Access control: the SAME multi-select checklist dropdown
   as the create-dashboard modal (checkbox rows, no search), in the header control
   style so it sits alongside the date-range picker. Display-only in the demo. */
function AccessFilter() {
  const [access, setAccess] = React.useState<string[]>(["Only myself"])
  const toggle = (o: string) => setAccess((v) => (v.includes(o) ? v.filter((x) => x !== o) : [...v, o]))
  return (
    <Dropdown>
      <DropdownTrigger className="group/trigger bp-chev-host flex h-[34px] shrink-0 items-center gap-2 rounded-lg [corner-shape:superellipse(1.5)] border border-[var(--ctl-line)] bg-[linear-gradient(180deg,var(--ctl-face),var(--ctl-face-2))] pr-2.5 pl-3.5 text-base font-medium text-[var(--ctl-ink)] shadow-[0_1px_2px_rgba(10,13,18,0.05)] outline-none transition-[border-color,box-shadow,background] hover:border-[var(--ctl-line-hover)] hover:bg-[linear-gradient(180deg,var(--ctl-face),var(--ctl-face-hover))] data-[popup-open]:border-primary data-[popup-open]:shadow-[0_0_0_3px_var(--accent-tint)]">
        <span className="whitespace-nowrap">Access</span>
        <Icon
          name="chevron-down"
          size={18}
          className="bp-chev text-muted-foreground transition-transform duration-200 group-data-[popup-open]/trigger:rotate-180"
        />
      </DropdownTrigger>
      <DropdownContent align="end" className="min-w-[200px]">
        {ACCESS_OPTS.map((o) => (
          <DropdownCheckItem key={o} checked={access.includes(o)} onCheckedChange={() => toggle(o)}>
            {o}
          </DropdownCheckItem>
        ))}
      </DropdownContent>
    </Dropdown>
  )
}

/* the content-header actions cluster. In a DASHBOARD it is just the date range +
   a "Create Banner" CTA ("Save as Dashboard" doesn't apply to a saved board).
   Everywhere else it's the date range + the primary "Save as Dashboard" CTA (its
   dashboard-grid glyph draws itself on hover). */
function AnalyticsHeaderActions({ ctx }: SlotProps) {
  if (ctx.selectedDash) {
    return (
      <>
        <DateRangePicker placeholder="30 days" className="!w-auto min-w-[120px]" />
        <AccessFilter />
        <Button variant="secondary" onClick={ctx.openBannerComposer}>
          <Icon name="plus" size={16} />
          Create Banner
        </Button>
      </>
    )
  }

  return (
    <>
      <DateRangePicker placeholder="30 days" className="!w-auto min-w-[120px]" />
      <Button variant="primary" className="st-content__save" onClick={ctx.openSaveModal}>
        Save as Dashboard
        <span className="st-save-ic" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">
            <rect className="st-db st-db-a" x="4" y="4" width="6" height="8" rx="1.4" />
            <rect className="st-db st-db-b" x="14" y="4" width="6" height="4" rx="1.4" />
            <rect className="st-db st-db-c" x="14" y="12" width="6" height="8" rx="1.4" />
            <rect className="st-db st-db-d" x="4" y="16" width="6" height="4" rx="1.4" />
          </svg>
        </span>
      </Button>
    </>
  )
}

export const analyticsPreset: DemoPreset = {
  id: "analytics",
  label: "Analytics",
  tagline: "A CRO analytics portal",
  pickerIcon: "chart-bar",
  status: "ready",

  brand: { mark: "C", name: "Company" },
  nav: [
    {
      label: "Workspace",
      count: 1,
      items: [
        { id: "Overview", icon: "sparkles", label: "Overview", badge: { text: "4", variant: "new" } },
      ],
    },
    {
      label: "Admin",
      count: 4,
      items: [
        { id: "Growth", icon: "trending-up", label: "Growth", badge: { text: "Coming Soon", variant: "default" } },
        { id: "Workflows", icon: "activity", label: "Workflows", badge: { text: "Coming Soon", variant: "default" } },
        { id: "Tasks", icon: "checklist", label: "Tasks", badge: { text: "Coming Soon", variant: "default" } },
        { id: "Partners", icon: "users", label: "Partners", badge: { text: "Coming Soon", variant: "default" } },
      ],
    },
  ],

  collection: {
    label: "Dashboards",
    itemIcon: "layout-dashboard",
    // boot with ONE populated dashboard (a store-performance board, two tiles
    // already carrying a comment thread). New dashboards start empty; the user
    // fills them by pinning cards. See makeSeedDashboard.
    seed: [],
    seedDashboards: () => [makeSeedDashboard()],
    saveVerb: "Save as Dashboard",
    saveNoun: "Dashboard",
  },
  // the onboarding checklist that leads the sub-nav (placeholder copy — the real
  // steps land with the onboarding pass). Replaces Dashboards + Saved Chats.
  setup: {
    label: "Get Set Up",
    activeIndex: 1,
    steps: [
      { id: "connect", label: "Connect your analytics" },
      {
        id: "clients",
        label: "Add your first client",
        description: "Point the agent at a site so it has something to read.",
      },
      { id: "report", label: "Generate a report" },
    ],
  },
  seedSavedChats: [{ id: "saved-setup", title: "Workspace Setup", firstText: "Help me set up my workspace", saved: true }],
  seedRecentChats: [{ id: "seed-onb", title: "New User Onboarding", firstText: "Walk me through new user onboarding" }],
  contextEngine: {
    label: "Context Engine",
    // static fallback (unused once seedDocs drives the live counts below)
    items: [
      { icon: "book-2", label: "Agency SOPs", count: 4 },
      { icon: "brain", label: "Client Memory", count: 4 },
      { icon: "chart-bar", label: "Evidence & Benchmarks", count: 4 },
    ],
    seedDocs: seedContextDocs,
    clients: CONTEXT_CLIENTS,
    contextTypes: CONTEXT_TYPES,
  },
  settings: {
    teamSeed: seedTeamMembers,
    teamRoles: TEAM_ROLES,
  },

  content: {
    title: "Overview",
    icon: "sparkles",
    HeaderActions: AnalyticsHeaderActions,
    Body: AnalyticsBody,
  },

  accessOptions: ACCESS_OPTS,
  // Coach-marks temporarily disabled (Bal, 2026-07-21). The spotlight/tooltip
  // machinery is untouched; re-enable by uncommenting the two entries below.
  // (target "collection" = Dashboards sub-nav, arrow left; "actions" =
  // content-header actions, arrow top.)
  coaches: [
    // {
    //   target: "collection",
    //   side: "left",
    //   title: "Create Dashboards",
    //   desc: "Create dashboards out of pinned data for yourself or to share with others.",
    // },
    // {
    //   target: "actions",
    //   side: "top",
    //   title: "Filter, then save your view",
    //   desc: "Filter by client and date range, then save the current view as a dashboard.",
    // },
  ],

  // The agent offers the A/B/C choice, then BUILDS the picked report: a "building"
  // message + progress, then a "ready" CTA that opens the report in the content area.
  conversation: {
    respond: (api, _text, actions) => {
      api
        .think("Great question. Here are a few ways I can dig into that:", { loops: 1 })
        .then(() =>
          api.ask((done) => (
            <Choices options={CHOICE_OPTS} onValueChange={(v) => done(CHOICE_OPTS.find((o) => o.value === v)?.label ?? v)} />
          ))
        )
        .then((echo) => {
          const rep = REPORTS[CHOICE_OPTS.find((o) => o.label === echo)?.value ?? ""]
          if (!rep) return
          // think for a beat, reveal the "building" message, THEN start the progress
          api
            .think(`On it. I'm building out your ${rep.name} now, pulling the numbers across the selected sites.`, { loops: 1 })
            .then(() => api.ask(() => <ReportBuild rep={rep} onOpen={() => actions?.openReport?.(rep.id, rep.name)} />, { echo: false }))
        })
    },
  },
}

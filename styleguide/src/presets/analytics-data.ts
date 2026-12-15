import type { IconName } from "@/components/base/icon"

// ============================================================================
// ANALYTICS · shared data — the Context Engine documents and the Team members.
// Both are lifted into the Demo renderer's state (DemoApp) so the launcher's
// "Add Context" / "Add Team Member" modals can append to them and the sub-nav
// badge counts, the Context Engine content view, and the Settings › Team table
// all read the same live source.
// ============================================================================

/* ---- Context Engine ------------------------------------------------------ */

export type DocStatus = "Active" | "Draft" | "Archived"
export type ContextCategoryKey = "sop" | "memory" | "evidence"

export type ContextDoc = {
  id: string
  category: ContextCategoryKey
  title: string
  description: string
  version: string
  status: DocStatus
  tags: string[]
  /** the client this context is scoped to (null = applies to every client) */
  client?: string | null
}

export type ContextCategory = { key: ContextCategoryKey; label: string; icon: IconName }

// the three categories the sub-nav Context Engine section + the full view group by.
// They line up 1:1 with the "Add Context" modal's type options (below).
export const CONTEXT_CATEGORIES: ContextCategory[] = [
  { key: "sop", label: "Agency SOPs", icon: "book-2" },
  { key: "memory", label: "Client Memory", icon: "brain" },
  { key: "evidence", label: "Evidence & Benchmarks", icon: "chart-bar" },
]

// the "type of context" options in the Add Context modal → the category each maps to
export const CONTEXT_TYPES: { value: ContextCategoryKey; label: string }[] = [
  { value: "sop", label: "Agent SOP" },
  { value: "memory", label: "Client Memory" },
  { value: "evidence", label: "Evidence and Benchmarks" },
]

// the clients a piece of context can be scoped to (plus a "No client" escape hatch).
// The GENERIC sites, by name (identity.tsx DEFAULT_SITES, the first three): a
// client build's real names are put in by position when it renders (withSites).
export const CONTEXT_CLIENTS = ["harborgoods.com", "swiftcart.com", "meadowlane.com"]

let _cid = 0
const cid = () => `doc-${++_cid}`

export function seedContextDocs(): ContextDoc[] {
  return [
    // ---- Agency SOPs ----
    { id: cid(), category: "sop", title: "Mobile-First Prioritization Framework", description: "Quarterly strategic context for agency operations, client prioritization, and where to spend test budget first.", version: "v1.1 · Approved", status: "Active", tags: ["strategy", "quarterly"] },
    { id: cid(), category: "sop", title: "Test Design Standards v3", description: "Internal methodology document for how the agency approaches CRO test design, sample sizing, and calling a result.", version: "v2.0 · 2026 Revision", status: "Active", tags: ["methodology", "internal"] },
    { id: cid(), category: "sop", title: "Report Writing Style Guide", description: "Agency standards for client-facing report tone, structure, and how findings are framed.", version: "v1.0", status: "Active", tags: ["sop", "reporting"] },
    { id: cid(), category: "sop", title: "Evidence Thresholds SOP", description: "Minimum evidence requirements before surfacing an AI recommendation to a client.", version: "v1.0", status: "Active", tags: ["sop", "evidence"] },
    // ---- Client Memory ----
    { id: cid(), category: "memory", title: "harborgoods.com · Business Context", description: "Persistent context document for harborgoods.com: business model, margins, and merchandising priorities.", version: "v2.0 · May 2026 Refresh", status: "Active", tags: ["client-context", "ecommerce"], client: "harborgoods.com" },
    { id: cid(), category: "memory", title: "swiftcart.com · Known Constraints", description: "Persistent client memory: tech stack, merchandising constraints, and no-go areas for testing.", version: "v1.0", status: "Active", tags: ["client-context", "automotive"], client: "swiftcart.com" },
    { id: cid(), category: "memory", title: "meadowlane.com · Past Tests Archive", description: "Archive of completed tests, outcomes, and lessons learned for meadowlane.com.", version: "v1.0", status: "Active", tags: ["client-context", "tests"], client: "meadowlane.com" },
    { id: cid(), category: "memory", title: "Client Preferences Template", description: "Reusable template for capturing client communication and reporting preferences.", version: "v1.0", status: "Active", tags: ["client-context", "template"] },
    // ---- Evidence & Benchmarks ----
    { id: cid(), category: "evidence", title: "Post-Purchase Survey Themes Q1", description: "Post-mortem analysis of leads that did not convert in Q1, capturing objections and drop-off themes.", version: "v1.0", status: "Archived", tags: ["leads", "competitive"] },
    { id: cid(), category: "evidence", title: "Review Language Analysis", description: "Thematic analysis of customer review language for voice-of-customer copy tests.", version: "v1.0", status: "Active", tags: ["reviews", "voice-of-customer"] },
    { id: cid(), category: "evidence", title: "User Research Findings May 2026", description: "Synthesized user research findings from moderated sessions across the portfolio.", version: "v1.0", status: "Active", tags: ["research", "qualitative"] },
    { id: cid(), category: "evidence", title: "Competitor CRO Benchmarks", description: "Competitive CRO notes and observed patterns from peer stores in the category.", version: "v1.0", status: "Active", tags: ["competitive", "research"] },
  ]
}

/* ---- Team ---------------------------------------------------------------- */

export type TeamRole = "Admin" | "Analyst" | "Viewer"
export type TeamMember = { id: string; name: string; email: string; role: TeamRole; status: "Active" | "Invited"; initials: string }

// role options + copy for the invite modal's Role select
export const TEAM_ROLES: { value: TeamRole; label: string }[] = [
  { value: "Admin", label: "Admin: full access" },
  { value: "Analyst", label: "Analyst: read + insight management" },
  { value: "Viewer", label: "Viewer: read only" },
]

const initials = (name: string) =>
  name.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase()

let _mid = 0
const mid = () => `mbr-${++_mid}`

export function seedTeamMembers(): TeamMember[] {
  return [
    { id: mid(), name: "Bal Sieber", email: "bal@onboardingloop.ai", role: "Admin", status: "Active", initials: "BS" },
    { id: mid(), name: "Mara Chen", email: "mara@company.com", role: "Analyst", status: "Active", initials: "MC" },
    { id: mid(), name: "Devin Ross", email: "devin@company.com", role: "Analyst", status: "Active", initials: "DR" },
    { id: mid(), name: "Priya Nair", email: "priya@company.com", role: "Admin", status: "Active", initials: "PN" },
    { id: mid(), name: "Alex Kim", email: "alex@company.com", role: "Viewer", status: "Active", initials: "AK" },
  ]
}

export function makeMember(email: string, role: TeamRole): TeamMember {
  const handle = email.split("@")[0].replace(/[._-]+/g, " ").trim() || email
  const name = handle.replace(/\b\w/g, (c) => c.toUpperCase())
  return { id: mid(), name, email, role, status: "Invited", initials: initials(name) || email.slice(0, 2).toUpperCase() }
}

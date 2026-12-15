import * as React from "react"

import { cn } from "@/lib/utils"
import { Icon, type IconName } from "@/components/base/icon"
import { Button } from "@/components/base/button"
import { Input } from "@/components/base/input"
import { Badge } from "@/components/base/badge"
import { Chip } from "@/components/product/chip"
import { SegmentedControl } from "@/components/base/segmented-control"
import { Switch } from "@/components/base/switch"
import { Card, CardSurface, CardHeader } from "@/components/base/card"
import type { TeamMember } from "./analytics-data"

// ============================================================================
// ANALYTICS · Settings — the tabbed settings surface (Personal / Connections /
// Team / Notifications), opened from the primary-nav "Settings" row. The tab bar
// is the DS SegmentedControl; every screen is built from the real DS components.
// The Team tab's "Invite Member" opens the same launcher modal as elsewhere, and
// its table reads the live team-members state the modal appends to.
// ============================================================================

export const SETTINGS_TABS = [
  { value: "personal", label: "Personal" },
  { value: "connections", label: "Connections" },
  { value: "team", label: "Team" },
  { value: "notifications", label: "Notifications" },
]

/* a labeled field (label over control) */
function Field({ label, hint, children }: { label: React.ReactNode; hint?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-sm font-semibold text-foreground">{label}</span>
      {children}
      {hint && <span className="text-xs text-muted-foreground">{hint}</span>}
    </div>
  )
}

function SectionCard({ title, desc, action, children }: { title: string; desc?: string; action?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <Card>
      <CardSurface className="gap-4 p-5">
        <div className="flex items-start justify-between gap-4">
          <div className="flex min-w-0 flex-col gap-0.5">
            <span className="text-md font-semibold text-foreground">{title}</span>
            {desc && <span className="text-sm text-muted-foreground">{desc}</span>}
          </div>
          {action && <div className="shrink-0">{action}</div>}
        </div>
        {children}
      </CardSurface>
    </Card>
  )
}

/* ---- Personal ------------------------------------------------------------ */

const RECOVERY = [
  { value: "email", label: "Email", icon: "mail" as IconName },
  { value: "sms", label: "SMS", icon: "device-mobile" as IconName },
  { value: "pin", label: "PIN", icon: "lock" as IconName },
]
const RECOVERY_HINT: Record<string, string> = {
  email: "The user will receive a reset link by email.",
  sms: "The user will receive a one-time code by SMS.",
  pin: "The user will enter their PIN to verify identity.",
}

function PersonalSettings() {
  const [recovery, setRecovery] = React.useState("pin")
  const [pinVisible, setPinVisible] = React.useState(false)
  const [active, setActive] = React.useState(true)
  const [device, setDevice] = React.useState("")
  return (
    <div className="flex max-w-3xl flex-col gap-5">
      <Card>
        <CardSurface className="gap-6 p-6">
          {/* profile photo */}
          <div className="flex items-center gap-4">
            <span className="grid size-[72px] shrink-0 place-items-center rounded-full [corner-shape:round] bg-primary text-xl font-bold text-primary-foreground">
              KP
            </span>
            <div className="flex flex-col gap-1.5">
              <span className="text-md font-semibold text-foreground">Profile photo</span>
              <span className="text-sm text-muted-foreground">Shown throughout the dashboard</span>
              <Button variant="secondary" size="sm" className="mt-1 w-fit">
                <Icon name="camera" size={16} />
                Change Avatar
              </Button>
            </div>
          </div>

          {/* names */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="First name">
              <Input defaultValue="Bal" />
            </Field>
            <Field label="Last name">
              <Input defaultValue="Sieber" />
            </Field>
          </div>

          <Field
            label={
              <span>
                Email address <span className="text-destructive">*</span>
              </span>
            }
            hint="Email changes are handled by an administrator."
          >
            <Input defaultValue="bal@onboardingloop.ai" disabled />
          </Field>

          <Field label={<span>Mobile phone <span className="font-normal text-muted-foreground">(optional, E.164 format)</span></span>}>
            <Input defaultValue="+15555550123" />
          </Field>

          {/* recovery method */}
          <Field label="Password recovery method" hint={RECOVERY_HINT[recovery]}>
            <SegmentedControl options={RECOVERY} value={recovery} onValueChange={setRecovery} ariaLabel="Password recovery method" />
          </Field>

          {recovery === "pin" && (
            <div className="flex flex-col gap-3 rounded-2xl [corner-shape:superellipse(1.5)] border border-border bg-canvas p-4">
              <div className="flex flex-col gap-0.5">
                <span className="text-sm font-semibold text-foreground">Recovery PIN</span>
                <span className="text-xs text-muted-foreground">4–8 digits. Stored as a secure hash.</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="relative min-w-0 flex-1">
                  <Input type={pinVisible ? "text" : "password"} placeholder="Enter new PIN" className="pr-14" />
                  <button
                    type="button"
                    aria-label={pinVisible ? "Hide PIN" : "Show PIN"}
                    onClick={() => setPinVisible((v) => !v)}
                    className="absolute top-1/2 right-3 -translate-y-1/2 text-xs font-semibold text-muted-foreground hover:text-foreground"
                  >
                    {pinVisible ? "Hide" : "Show"}
                  </button>
                </div>
                <Button variant="secondary" size="sm">Set PIN</Button>
                <Button variant="ghost" size="sm">Clear</Button>
              </div>
            </div>
          )}

          {/* active + confirmed */}
          <div className="flex items-center gap-3">
            <Switch checked={active} onCheckedChange={setActive} aria-label="Active" />
            <span className="text-sm font-semibold text-foreground">Active</span>
            {active && <Badge variant="success">Confirmed</Badge>}
          </div>
        </CardSurface>
      </Card>

      <SectionCard
        title="Password Recovery Link"
        desc="Generate a 1-hour reset link to share with the user."
        action={
          <Button variant="secondary" size="sm">
            <Icon name="external-link" size={16} />
            Generate
          </Button>
        }
      />

      <SectionCard title="Two-Factor Authentication" action={<Button variant="secondary" size="sm">Require 2FA</Button>}>
        <div className="flex items-center gap-2">
          <Chip>Not set up</Chip>
          <Chip>Optional</Chip>
        </div>
      </SectionCard>

      <SectionCard title="Passkeys" desc="Manage your own passkeys for faster, safer sign-in.">
        <div className="flex flex-col gap-3">
          <div className="flex items-end gap-2">
            <Field label="Device name">
              <Input value={device} onChange={(e) => setDevice(e.target.value)} placeholder="MacBook Touch ID" className="w-56" />
            </Field>
            <Button variant="secondary" size="sm">
              <Icon name="plus" size={16} />
              Add passkey
            </Button>
          </div>
          <div className="rounded-xl [corner-shape:superellipse(1.5)] border border-border bg-canvas px-4 py-3 text-sm text-muted-foreground">
            You do not have a passkey yet.
          </div>
        </div>
      </SectionCard>
    </div>
  )
}

/* ---- Connections --------------------------------------------------------- */

type Integration = { name: string; desc: string; letter: string; tint: string; soon?: boolean }
const INTEGRATIONS: Integration[] = [
  { name: "Jira", desc: "Sync issues, epics and sprints bi-directionally", letter: "J", tint: "#2563eb" },
  { name: "Linear", desc: "Push CRO tasks as Linear issues with cycle tracking", letter: "L", tint: "#6366f1" },
  { name: "Asana", desc: "Map tasks to Asana projects and track progress", letter: "A", tint: "#ef4444" },
  { name: "ClickUp", desc: "Sync workspaces, lists and custom task statuses", letter: "C", tint: "#ec4899" },
  { name: "Notion", desc: "Connect databases and push task context pages", letter: "N", tint: "#111827" },
  { name: "Monday.com", desc: "Sync boards, items and workflow automations", letter: "M", tint: "#f59e0b", soon: true },
  { name: "Trello", desc: "Push tasks to boards and track card progress", letter: "T", tint: "#3b82f6", soon: true },
  { name: "Basecamp", desc: "Connect to-dos and project milestones", letter: "B", tint: "#22c55e", soon: true },
  { name: "Wrike", desc: "Sync folders, tasks and Gantt timelines", letter: "W", tint: "#16a34a", soon: true },
]

function Connections() {
  return (
    <div className="grid gap-4 [grid-template-columns:repeat(auto-fill,minmax(280px,1fr))]">
      {INTEGRATIONS.map((it) => (
        <Card key={it.name}>
          <CardSurface className="gap-3 p-5">
            <div className="flex items-start gap-3">
              <span
                className="grid size-9 shrink-0 place-items-center rounded-xl [corner-shape:superellipse(1.5)] text-sm font-bold text-white"
                style={{ background: it.tint }}
              >
                {it.letter}
              </span>
              <div className="flex min-w-0 flex-col gap-0.5">
                <span className="text-sm font-semibold text-foreground">{it.name}</span>
                <span className="text-xs leading-relaxed text-muted-foreground">{it.desc}</span>
              </div>
            </div>
            {it.soon ? (
              <div className="flex h-9 items-center justify-center gap-1.5 rounded-lg [corner-shape:superellipse(1.5)] bg-fill text-sm font-medium text-muted-foreground">
                <Icon name="help" size={16} />
                Coming Soon
              </div>
            ) : (
              <Button variant="secondary" size="sm" className="w-full justify-center">Connect</Button>
            )}
          </CardSurface>
        </Card>
      ))}
    </div>
  )
}

/* ---- Team ---------------------------------------------------------------- */

const ROLE_VARIANT: Record<string, "success" | "warning" | "neutral"> = { Admin: "success", Analyst: "warning", Viewer: "neutral" }

function TeamSettings({ members, onInvite }: { members: TeamMember[]; onInvite: () => void }) {
  const th = "px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground whitespace-nowrap"
  const td = "px-4 py-3 text-base text-foreground whitespace-nowrap align-middle"
  const active = members.filter((m) => m.status === "Active").length
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-end justify-between gap-4 px-1">
        <div className="flex flex-col gap-0.5">
          <h3 className="text-md font-semibold text-foreground">Team Members</h3>
          <span className="text-sm text-muted-foreground">{active} active members</span>
        </div>
        <Button variant="primary" size="sm" onClick={onInvite}>
          Invite Member
          <Icon name="users" />
        </Button>
      </div>
      <Card>
        <CardSurface padded={false}>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-border">
                  <th className={th}>Member</th>
                  <th className={th}>Role</th>
                  <th className={th}>Email</th>
                  <th className={cn(th, "text-right")}>Status</th>
                </tr>
              </thead>
              <tbody>
                {members.map((m) => (
                  <tr key={m.id} className="border-b border-border transition-colors last:border-0 hover:bg-[var(--ctl-hover)]">
                    <td className={td}>
                      <div className="flex items-center gap-2.5">
                        <span className="grid size-9 shrink-0 place-items-center rounded-full [corner-shape:round] bg-primary text-xs font-semibold text-primary-foreground">
                          {m.initials}
                        </span>
                        <span className="font-medium text-foreground">{m.name}</span>
                      </div>
                    </td>
                    <td className={td}>
                      <Badge variant={ROLE_VARIANT[m.role]}>{m.role}</Badge>
                    </td>
                    <td className={cn(td, "text-muted-foreground")}>{m.email}</td>
                    <td className={cn(td, "text-right")}>
                      <Badge variant={m.status === "Active" ? "success" : "neutral"} className="ml-auto">{m.status}</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardSurface>
      </Card>
    </div>
  )
}

/* ---- Notifications ------------------------------------------------------- */

type NotifRow = { key: string; title: string; desc: string; email: boolean; inapp: boolean; push: boolean }
const NOTIF_SEED: NotifRow[] = [
  { key: "device", title: "New Device Login", desc: "When your account is accessed from an unrecognized device or location", email: true, inapp: true, push: false },
  { key: "pwd", title: "Password Changed", desc: "Confirmation when your account password is changed", email: true, inapp: false, push: false },
  { key: "2fa", title: "2FA Events", desc: "When 2FA is enabled, disabled, or a recovery code is used", email: true, inapp: true, push: false },
  { key: "sync", title: "Integration Sync Error", desc: "When a connected tool (Jira, Linear, etc.) fails to sync", email: true, inapp: true, push: false },
  { key: "billing", title: "Billing & Subscription", desc: "Invoices, payment failures, and subscription plan changes", email: true, inapp: false, push: false },
]

function Notifications() {
  const [rows, setRows] = React.useState(NOTIF_SEED)
  const set = (key: string, ch: "email" | "inapp" | "push", v: boolean) =>
    setRows((prev) => prev.map((r) => (r.key === key ? { ...r, [ch]: v } : r)))
  const col = "w-20 text-center text-xs font-semibold uppercase tracking-wide text-muted-foreground"
  return (
    <div className="flex max-w-4xl flex-col gap-4">
      <div className="flex items-center gap-3 px-4">
        <div className="flex-1" />
        <span className={col}>Email</span>
        <span className={col}>In-app</span>
        <span className={cn(col, "opacity-50")}>Push</span>
      </div>
      {rows.map((r) => (
        <Card key={r.key}>
          <CardSurface className="flex-row items-center gap-3 p-4">
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="text-sm font-semibold text-foreground">{r.title}</span>
              <span className="text-sm leading-relaxed text-muted-foreground">{r.desc}</span>
            </div>
            <div className="flex w-20 justify-center">
              <Switch checked={r.email} onCheckedChange={(v) => set(r.key, "email", v)} aria-label={`${r.title} email`} />
            </div>
            <div className="flex w-20 justify-center">
              <Switch checked={r.inapp} onCheckedChange={(v) => set(r.key, "inapp", v)} aria-label={`${r.title} in-app`} />
            </div>
            <div className="flex w-20 justify-center">
              <Switch checked={r.push} disabled aria-label={`${r.title} push`} />
            </div>
          </CardSurface>
        </Card>
      ))}
      <p className="px-4 text-xs leading-relaxed text-muted-foreground">
        Grayed-out toggles indicate the channel is globally disabled above. Push notifications require browser permission to be granted.
      </p>
    </div>
  )
}

/* ---- the tabbed view ----------------------------------------------------- */

export function SettingsView({
  tab,
  onTab,
  teamMembers,
  onInvite,
}: {
  tab: string
  onTab: (t: string) => void
  teamMembers: TeamMember[]
  onInvite: () => void
}) {
  return (
    <div className="flex flex-col gap-6">
      <div className="overflow-x-auto pb-0.5">
        <SegmentedControl options={SETTINGS_TABS} value={tab} onValueChange={onTab} ariaLabel="Settings sections" />
      </div>
      {tab === "personal" && <PersonalSettings />}
      {tab === "connections" && <Connections />}
      {tab === "team" && <TeamSettings members={teamMembers} onInvite={onInvite} />}
      {tab === "notifications" && <Notifications />}
    </div>
  )
}

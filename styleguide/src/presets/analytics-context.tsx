import * as React from "react"

import { cn } from "@/lib/utils"
import { Icon } from "@/components/base/icon"
import { Button } from "@/components/base/button"
import { Input } from "@/components/base/input"
import { Badge } from "@/components/base/badge"
import { Chip } from "@/components/product/chip"
import { SegmentedControl } from "@/components/base/segmented-control"
import { CollapsibleSection } from "@/components/product/section"
import { Card, CardSurface, CardHeader, CardFooter, CardTitle, CardContent } from "@/components/base/card"
import {
  Dropdown,
  DropdownTrigger,
  DropdownContent,
  DropdownCheckItem,
  DropdownEmpty,
} from "@/components/product/dropdown"
import { CONTEXT_CATEGORIES, type ContextDoc, type DocStatus } from "./analytics-data"

// ============================================================================
// ANALYTICS · Context Engine view — the full content-area management surface,
// opened from the sub-nav Context Engine section's "Organize" action (or the
// content-header path). It shows every governed document grouped by category
// (SOPs / Client Memory / Evidence), with search, status + tag filters, a
// grid / list toggle, and an "Add Document" button that opens the same launcher
// modal as the sub-nav's "Add Context". Built entirely from the real DS
// components so it re-skins with the rest of the demo.
// ============================================================================

const STATUS_VARIANT: Record<DocStatus, "success" | "warning" | "neutral"> = {
  Active: "success",
  Draft: "warning",
  Archived: "neutral",
}

const FILTERS = [
  { value: "all", label: "All" },
  { value: "active", label: "Active" },
  { value: "draft", label: "Draft" },
  { value: "archived", label: "Archived" },
]

function DocCard({ doc, list }: { doc: ContextDoc; list?: boolean }) {
  if (list) {
    return (
      <Card>
        <CardSurface className="flex-row items-center gap-4 p-4">
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <div className="flex items-center gap-2">
              <span className="truncate text-sm font-semibold text-foreground">{doc.title}</span>
              <Badge variant={STATUS_VARIANT[doc.status]}>{doc.status}</Badge>
            </div>
            <span className="truncate text-sm text-muted-foreground">{doc.description}</span>
          </div>
          <span className="hidden shrink-0 text-xs font-medium text-muted-foreground sm:block">{doc.version}</span>
          <div className="hidden shrink-0 items-center gap-1.5 md:flex">
            {doc.tags.map((t) => (
              <Chip key={t}>{t}</Chip>
            ))}
          </div>
        </CardSurface>
      </Card>
    )
  }
  return (
    <Card>
      <CardHeader
        title={<span className="truncate text-sm font-semibold text-foreground">{doc.title}</span>}
        action={<Badge variant={STATUS_VARIANT[doc.status]}>{doc.status}</Badge>}
      />
      <CardSurface className="gap-2.5 p-4">
        <CardContent className="line-clamp-3 text-sm leading-relaxed text-muted-foreground">{doc.description}</CardContent>
      </CardSurface>
      <CardFooter>
        <div className="flex min-w-0 flex-col gap-2">
          <span className="text-xs font-medium text-muted-foreground">{doc.version}</span>
          <div className="flex flex-wrap items-center gap-1.5">
            {doc.tags.map((t) => (
              <Chip key={t}>{t}</Chip>
            ))}
          </div>
        </div>
      </CardFooter>
    </Card>
  )
}

export function ContextEngineView({ docs, onAddDocument }: { docs: ContextDoc[]; onAddDocument: () => void }) {
  const [q, setQ] = React.useState("")
  const [filter, setFilter] = React.useState("all")
  const [view, setView] = React.useState<"grid" | "list">("grid")
  const [tags, setTags] = React.useState<string[]>([])

  const allTags = React.useMemo(() => Array.from(new Set(docs.flatMap((d) => d.tags))).sort(), [docs])

  const matches = (d: ContextDoc) => {
    if (filter !== "all" && d.status.toLowerCase() !== filter) return false
    if (tags.length && !d.tags.some((t) => tags.includes(t))) return false
    if (q.trim()) {
      const hay = `${d.title} ${d.description} ${d.tags.join(" ")}`.toLowerCase()
      if (!hay.includes(q.trim().toLowerCase())) return false
    }
    return true
  }

  const filtered = docs.filter(matches)
  const toggleTag = (t: string) => setTags((v) => (v.includes(t) ? v.filter((x) => x !== t) : [...v, t]))
  const tagsLabel = tags.length === 0 ? "All tags" : tags.length === 1 ? tags[0] : `${tags.length} tags`

  return (
    <div className="flex flex-col gap-6">
      {/* page header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div className="flex flex-col gap-1">
          <h2 className="text-xl font-bold tracking-[-0.01em] text-foreground">Context Engine</h2>
          <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
            Your agency's governed knowledge layer — SOPs, client memory, and evidence that shapes every AI recommendation.
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Button variant="secondary">
            <Icon name="settings" />
            Manage categories
          </Button>
          {/* primary, so the glyph trails (ICON_SIDE in button.tsx) — the two
              buttons in this row used to point their icons the same way */}
          <Button variant="primary" onClick={onAddDocument}>
            Add Document
            <Icon name="plus" />
          </Button>
        </div>
      </div>

      {/* toolbar */}
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative min-w-[200px] flex-1">
          <Icon name="search" size={16} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search documents…" className="pl-9" />
        </div>
        <SegmentedControl options={FILTERS} value={filter} onValueChange={setFilter} ariaLabel="Filter by status" />
        <Dropdown>
          <DropdownTrigger className="group/trigger bp-chev-host flex h-[34px] shrink-0 items-center gap-2 rounded-[var(--ctl-radius)] [corner-shape:superellipse(1.5)] border border-[var(--ctl-line)] bg-[linear-gradient(180deg,var(--ctl-face),var(--ctl-face-2))] pr-2.5 pl-3.5 text-base font-medium text-[var(--ctl-ink)] shadow-[0_1px_2px_rgba(10,13,18,0.05)] outline-none transition-colors hover:border-[var(--ctl-line-hover)] data-[popup-open]:border-primary data-[popup-open]:shadow-[0_0_0_3px_var(--accent-tint)]">
            <span className="whitespace-nowrap">{tagsLabel}</span>
            <Icon name="chevron-down" size={18} className="bp-chev text-muted-foreground transition-transform duration-200 group-data-[popup-open]/trigger:rotate-180" />
          </DropdownTrigger>
          <DropdownContent align="end" className="min-w-[200px]">
            {allTags.length === 0 ? (
              <DropdownEmpty>No tags</DropdownEmpty>
            ) : (
              allTags.map((t) => (
                <DropdownCheckItem key={t} checked={tags.includes(t)} onCheckedChange={() => toggleTag(t)}>
                  {t}
                </DropdownCheckItem>
              ))
            )}
          </DropdownContent>
        </Dropdown>
        <SegmentedControl
          options={[
            { value: "grid", icon: "layout-dashboard", title: "Grid view" },
            { value: "list", icon: "checklist", title: "List view" },
          ]}
          value={view}
          onValueChange={(v) => setView(v as "grid" | "list")}
          ariaLabel="View mode"
        />
      </div>

      {/* categories */}
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-[var(--radius-card)] border border-dashed border-border-strong bg-canvas/40 px-6 py-16 text-center">
          <span className="grid size-11 place-items-center rounded-2xl [corner-shape:superellipse(1.5)] bg-subtle text-muted-foreground">
            <Icon name="search" size={24} />
          </span>
          <p className="text-sm font-semibold text-foreground">No documents match your filters</p>
          <p className="max-w-sm text-sm text-muted-foreground">Try a different search, status, or tag — or add a new document.</p>
        </div>
      ) : (
        CONTEXT_CATEGORIES.map((cat) => {
          const items = filtered.filter((d) => d.category === cat.key)
          if (items.length === 0) return null
          return (
            <CollapsibleSection
              key={cat.key}
              label={
                <span className="flex items-center gap-2 text-sm font-semibold text-foreground">
                  <Icon name={cat.icon} size={16} className="text-primary" />
                  {cat.label}
                  <Chip className="ml-0.5">{items.length}</Chip>
                </span>
              }
            >
              <div
                className={cn(
                  "pt-2",
                  view === "grid"
                    ? "grid gap-4 [grid-template-columns:repeat(auto-fill,minmax(260px,1fr))]"
                    : "flex flex-col gap-3"
                )}
              >
                {items.map((d) => (
                  <DocCard key={d.id} doc={d} list={view === "list"} />
                ))}
              </div>
            </CollapsibleSection>
          )
        })
      )}
    </div>
  )
}

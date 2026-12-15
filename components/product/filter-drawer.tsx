import * as React from "react"

import { cn } from "@/lib/utils"
import { Button } from "../base/button"
import { Checkmark } from "../base/checkmark"
import { Drawer, DrawerBody, DrawerHeader, DrawerPanel } from "../base/drawer"
import { Icon, type IconName } from "../base/icon"
import { IconButton } from "../base/icon-button"
import { Input } from "../base/input"
import { Label } from "../base/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../base/select"
import { Switch } from "../base/switch"
import { BadgeSelect } from "./badge-select"
import { Chip } from "./chip"
import { InfoTip } from "./tooltip"

/* ============================================================================
   FilterDrawer — "show me only the sessions that…", as a side panel.

   Every analytics page qualifies its numbers three ways: the period, the
   device, and the AUDIENCE. The first two are a picker and a switch in the
   content header; the third is this drawer, because an audience is a list of
   conditions and a list needs room. Built 2026-10-14 for the [client] portal
   (its live product opens a panel like this from every Filters button:
   [client]s, recordings, journeys, funnels), as the house's one filter picker.

   It is DATA-DRIVEN: the host hands it the filters it knows (a label, a mark,
   a group, what kind of answer it takes, and two sentences: what it does and
   what to expect), and gets back the list the reader applied. Nothing in here
   knows what a traffic source is.

   TWO COLUMNS, ONE PANEL. The list of filters is the panel at rest. Picking
   one grows the panel to the right (the Drawer's viewport eases its width)
   and the filter's own editor builds in beside the list: its field, the
   sentence saying what it does, the sentence saying what to expect, and
   Cancel / Apply. The list stays where it was, so the reader keeps their
   place and can hop to the next filter without closing anything. One panel
   morphing between two states, never two panels.

   WHAT A FILTER TAKES (`kind`):
     multi    pick any of a list (traffic sources, ads platforms)
     select   pick one of a list (a session tag, an A/B test variant)
     url      an operator and a path (entry page, viewed page)
     range    a minimum and a maximum (pages visited, order value)
     text     a value typed in (an order id)
     toggle   on or off (purchasers, rage clicks)
   ========================================================================== */

export type FilterKind = "multi" | "select" | "url" | "range" | "text" | "toggle"
export type FilterOption = { value: string; label: string; icon?: IconName }

export type FilterDef = {
  id: string
  label: string
  icon: IconName
  /** which section of the list it stands in */
  group: string
  kind: FilterKind
  /** `multi` / `select`: what can be picked */
  options?: FilterOption[]
  /** the field's own label ("Select Source") */
  prompt?: string
  placeholder?: string
  /** `range`: what the two numbers are in ("$", "pages") */
  unit?: string
  /** what the filter does, in a sentence or two */
  description: React.ReactNode
  /** what the page will show once it is on */
  outcome: React.ReactNode
  /** a chip on the tile ("New", "Beta") */
  badge?: React.ReactNode
  /** offered but not available (another plan, not collected yet) */
  disabled?: boolean
  /** why it is disabled, for the pointer */
  disabledReason?: string
}

/** one applied filter: which, and with what */
export type FilterValue = {
  id: string
  values?: string[]
  /** `url`: the operator */
  op?: UrlOp
  text?: string
  min?: string
  max?: string
  on?: boolean
}

export type UrlOp = "is" | "contains" | "not-contains" | "starts" | "ends" | "regex"
export const URL_OPS: { value: UrlOp; label: string }[] = [
  { value: "is", label: "is exactly" },
  { value: "contains", label: "contains" },
  { value: "not-contains", label: "does not contain" },
  { value: "starts", label: "starts with" },
  { value: "ends", label: "ends with" },
  { value: "regex", label: "matches regex" },
]

/** a filter the reader saved under a name of their own */
export type SavedFilter = { id: string; label: string; icon?: IconName; count?: number }

/* ------------------------------------------------------------------ helpers */

/** the applied filter in one line, for a chip or a summary row */
export function filterSummary(def: FilterDef, v: FilterValue): string {
  switch (def.kind) {
    case "multi": {
      const names = (v.values ?? []).map((x) => def.options?.find((o) => o.value === x)?.label ?? x)
      return names.length > 2 ? `${def.label}: ${names.slice(0, 2).join(", ")} +${names.length - 2}` : `${def.label}: ${names.join(", ")}`
    }
    case "select":
      return `${def.label}: ${def.options?.find((o) => o.value === v.values?.[0])?.label ?? v.values?.[0] ?? ""}`
    case "url":
      return `${def.label} ${URL_OPS.find((o) => o.value === (v.op ?? "contains"))?.label} ${v.text ?? ""}`
    case "range": {
      const u = def.unit ?? ""
      const money = u === "$"
      const w = (n?: string) => (n == null || n === "" ? null : money ? `$${n}` : `${n}${u ? ` ${u}` : ""}`)
      const lo = w(v.min)
      const hi = w(v.max)
      return `${def.label}: ${lo && hi ? `${lo} to ${hi}` : lo ? `from ${lo}` : `up to ${hi}`}`
    }
    case "text":
      return `${def.label}: ${v.text ?? ""}`
    case "toggle":
      return def.label
  }
}

/** is there enough in the draft to apply? */
export function filterComplete(def: FilterDef, v: FilterValue): boolean {
  switch (def.kind) {
    case "multi":
    case "select":
      return (v.values?.length ?? 0) > 0
    case "url":
    case "text":
      return !!v.text?.trim()
    case "range":
      return !!(v.min?.trim() || v.max?.trim())
    case "toggle":
      return !!v.on
  }
}

const emptyValue = (def: FilterDef): FilterValue =>
  def.kind === "url" ? { id: def.id, op: "contains", text: "" } : def.kind === "toggle" ? { id: def.id, on: true } : { id: def.id }

/* --------------------------------------------------------------- the tile */

/** one filter in the list: its mark, its name, its chip, and the check that
 *  says it is on. The tile being EDITED wears the selection tint; a tile that
 *  is APPLIED wears the green check in its tail. */
function FilterTile({
  def,
  applied,
  selected,
  onClick,
}: {
  def: FilterDef
  applied: boolean
  selected: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      disabled={def.disabled}
      title={def.disabled ? def.disabledReason : undefined}
      data-filter={def.id}
      data-selected={selected || undefined}
      data-applied={applied || undefined}
      onClick={onClick}
      className={cn(
        "group/ft bp-navicon-host flex h-11 w-full items-center gap-2.5 rounded-[var(--ctl-radius)] [corner-shape:superellipse(1.5)] border px-3 text-left text-base font-medium text-foreground outline-none transition-[background,border-color,box-shadow,color]",
        selected
          ? "border-primary bg-accent-tint shadow-[0_0_0_3px_var(--accent-tint)]"
          : "border-border bg-surface hover:border-[var(--ctl-line-hover)] hover:bg-[var(--ctl-wash)]",
        "focus-visible:shadow-[0_0_0_3px_var(--accent-tint)]",
        "disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:border-border disabled:hover:bg-surface"
      )}
    >
      <Icon name={def.icon} size={18} className="bp-navicon shrink-0 text-[var(--ctl-icon)]" />
      <span className="min-w-0 flex-1 truncate">{def.label}</span>
      {def.badge}
      {applied && <Checkmark filled size={16} className="bg-success shrink-0" />}
    </button>
  )
}

/* -------------------------------------------------------------- the editor */

function FilterEditor({
  def,
  draft,
  onDraft,
}: {
  def: FilterDef
  draft: FilterValue
  onDraft: (v: FilterValue) => void
}) {
  const label = def.prompt ?? (def.kind === "multi" ? `Select ${def.label.toLowerCase()}` : def.label)
  switch (def.kind) {
    case "multi":
      return (
        <div className="flex flex-col gap-2.5">
          <Label>{label}</Label>
          <BadgeSelect
            options={(def.options ?? []).map((o) => ({ value: o.value, label: o.label }))}
            value={draft.values ?? []}
            onValueChange={(values) => onDraft({ ...draft, values })}
          />
        </div>
      )
    case "select":
      return (
        <div className="flex flex-col gap-2.5">
          <Label>{label}</Label>
          <Select value={draft.values?.[0] ?? ""} onValueChange={(v) => onDraft({ ...draft, values: v ? [v] : [] })}>
            <SelectTrigger className="w-full" aria-label={label}>
              <SelectValue placeholder={def.placeholder ?? "Choose one"}>
                {draft.values?.[0] ? (def.options?.find((o) => o.value === draft.values?.[0])?.label ?? draft.values[0]) : null}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              {(def.options ?? []).map((o) => (
                <SelectItem key={o.value} value={o.value}>
                  {o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )
    case "url":
      return (
        <div className="flex flex-col gap-2.5">
          <Label>{label}</Label>
          <div className="flex flex-wrap gap-2">
            <Select value={draft.op ?? "contains"} onValueChange={(v) => onDraft({ ...draft, op: v as UrlOp })}>
              <SelectTrigger className="w-auto min-w-[172px]" aria-label="Condition">
                <SelectValue>{URL_OPS.find((o) => o.value === (draft.op ?? "contains"))?.label}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                {URL_OPS.map((o) => (
                  <SelectItem key={o.value} value={o.value}>
                    {o.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Input
              value={draft.text ?? ""}
              onChange={(e) => onDraft({ ...draft, text: e.target.value })}
              placeholder={def.placeholder ?? "/collections/best-sellers"}
              aria-label={`${def.label} value`}
              spellCheck={false}
              autoComplete="off"
              className="min-w-[200px] flex-1"
            />
          </div>
        </div>
      )
    case "range": {
      const money = def.unit === "$"
      const field = (key: "min" | "max", ph: string) => (
        <label className="flex min-w-0 flex-1 flex-col gap-1.5">
          <span className="text-sm font-medium text-muted-foreground">{key === "min" ? "Minimum" : "Maximum"}</span>
          <span className="relative block">
            {money && <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-base text-muted-foreground">$</span>}
            <Input
              inputMode="decimal"
              value={draft[key] ?? ""}
              onChange={(e) => onDraft({ ...draft, [key]: e.target.value })}
              placeholder={ph}
              aria-label={`${def.label} ${key === "min" ? "minimum" : "maximum"}`}
              className={cn(money && "pl-7")}
            />
            {!money && def.unit && (
              <span className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 text-sm text-muted-foreground">{def.unit}</span>
            )}
          </span>
        </label>
      )
      return (
        <div className="flex flex-col gap-2.5">
          <Label>{label}</Label>
          <div className="flex gap-3">
            {field("min", money ? "0" : "1")}
            {field("max", money ? "500" : "10")}
          </div>
        </div>
      )
    }
    case "text":
      return (
        <div className="flex flex-col gap-2.5">
          <Label>{label}</Label>
          <Input
            value={draft.text ?? ""}
            onChange={(e) => onDraft({ ...draft, text: e.target.value })}
            placeholder={def.placeholder}
            aria-label={def.label}
            spellCheck={false}
            autoComplete="off"
          />
        </div>
      )
    case "toggle":
      return (
        <label className="flex items-center justify-between gap-4 rounded-[var(--ctl-radius)] [corner-shape:superellipse(1.5)] border border-border bg-surface px-4 py-3">
          <span className="text-base font-medium text-foreground">{label}</span>
          <Switch checked={!!draft.on} onCheckedChange={(on) => onDraft({ ...draft, on })} aria-label={label} />
        </label>
      )
  }
}

/* --------------------------------------------------------------- the drawer */

export function FilterDrawer({
  open,
  onOpenChange,
  filters,
  value,
  onChange,
  title = "Filters",
  info = "Narrow every number on this page to the sessions you choose. Filters stack: each one you apply keeps only the sessions that match all of them.",
  headerActions,
  saved = [],
  savedLabel = "Saved Filters",
  onSavedPick,
  onNewSavedFilter,
  onNewCustomEvent,
  size = 720,
  editorSize = 400,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  filters: FilterDef[]
  /** the applied filters */
  value: FilterValue[]
  onChange: (next: FilterValue[]) => void
  title?: string
  info?: string
  /** the header's right-hand cluster (the portal's "View Custom Events") */
  headerActions?: React.ReactNode
  /** filters the reader saved under their own names */
  saved?: SavedFilter[]
  savedLabel?: string
  onSavedPick?: (s: SavedFilter) => void
  /** the two doors at the foot of the saved section; a door that is not
   *  given is not drawn */
  onNewSavedFilter?: () => void
  onNewCustomEvent?: () => void
  /** the list's width; the editor adds its own beside it */
  size?: number
  editorSize?: number
}) {
  const [picked, setPicked] = React.useState<string | null>(null)
  const [draft, setDraft] = React.useState<FilterValue | null>(null)
  const [folded, setFolded] = React.useState<Record<string, boolean>>({})
  const def = picked ? filters.find((f) => f.id === picked) : undefined
  const appliedOf = (id: string) => value.find((v) => v.id === id)

  /* the drawer closing puts the editor away with it, so it opens on the list */
  React.useEffect(() => {
    if (!open) {
      setPicked(null)
      setDraft(null)
    }
  }, [open])

  const pick = (f: FilterDef) => {
    if (f.id === picked) return
    setPicked(f.id)
    setDraft(appliedOf(f.id) ?? emptyValue(f))
  }
  const unpick = () => {
    setPicked(null)
    setDraft(null)
  }
  const apply = () => {
    if (!def || !draft) return
    const rest = value.filter((v) => v.id !== def.id)
    onChange([...rest, draft])
    unpick()
  }
  const remove = (id: string) => {
    onChange(value.filter((v) => v.id !== id))
    if (id === picked) unpick()
  }

  const groups = Array.from(new Set(filters.map((f) => f.group)))
  const complete = def && draft ? filterComplete(def, draft) : false
  const editing = !!def

  return (
    <Drawer open={open} onOpenChange={onOpenChange} side="right">
      <DrawerPanel size={editing ? size + editorSize : size} data-filter-drawer data-editing={editing || undefined} className="@container">
        <div className="relative flex h-full min-w-0">
          {/* THE LIST: the panel at rest */}
          <div className="flex h-full min-w-0 flex-col" style={{ width: size, maxWidth: "100%", flex: "0 0 auto" }}>
            <DrawerHeader
              title={
                <span className="flex min-w-0 items-center gap-2">
                  <Icon name="filter" size={20} className="shrink-0 text-[var(--ctl-icon)]" />
                  <span className="truncate text-md leading-6 font-semibold text-foreground">{title}</span>
                  {info && <InfoTip content={info} />}
                </span>
              }
              actions={headerActions}
            />
            <DrawerBody className="flex flex-col gap-6">
              {value.length > 0 && (
                <div className="flex flex-wrap items-center gap-2" data-filter-applied>
                  <span className="text-sm font-medium text-muted-foreground">On:</span>
                  {value.map((v) => {
                    const d = filters.find((f) => f.id === v.id)
                    if (!d) return null
                    return (
                      <span
                        key={v.id}
                        className="inline-flex h-[26px] items-center gap-1 rounded-full [corner-shape:round] border border-[color-mix(in_srgb,var(--primary)_30%,transparent)] bg-accent-tint pr-1 pl-2.5 text-sm font-medium text-foreground"
                      >
                        <button type="button" className="min-w-0 truncate hover:underline" onClick={() => pick(d)}>
                          {filterSummary(d, v)}
                        </button>
                        <IconButton icon="x" size={20} iconSize={12} aria-label={`Remove ${d.label}`} onClick={() => remove(v.id)} />
                      </span>
                    )
                  })}
                  <Button variant="tertiary" size="xs" className="ml-auto" onClick={() => onChange([])}>
                    Clear All
                  </Button>
                </div>
              )}

              {groups.map((g) => {
                const shut = !!folded[g]
                return (
                  <section key={g} className="flex flex-col gap-3" data-filter-group={g}>
                    <div className="flex items-center gap-2">
                      <h3 className="min-w-0 flex-1 truncate text-md leading-6 font-semibold text-foreground">{g}</h3>
                      <IconButton
                        icon={shut ? "chevrons-down" : "chevrons-up"}
                        motion="rotate"
                        aria-label={shut ? `Show ${g}` : `Hide ${g}`}
                        aria-expanded={!shut}
                        onClick={() => setFolded((m) => ({ ...m, [g]: !shut }))}
                      />
                    </div>
                    <div
                      className="grid transition-[grid-template-rows] duration-[380ms] [transition-timing-function:var(--ease-emphasized)]"
                      style={{ gridTemplateRows: shut ? "0fr" : "1fr" }}
                    >
                      <div className="min-h-0 overflow-hidden">
                        <div className="grid grid-cols-1 gap-2 pb-0.5 @min-[560px]:grid-cols-2">
                          {filters
                            .filter((f) => f.group === g)
                            .map((f) => (
                              <FilterTile key={f.id} def={f} applied={!!appliedOf(f.id)} selected={f.id === picked} onClick={() => pick(f)} />
                            ))}
                        </div>
                      </div>
                    </div>
                  </section>
                )
              })}

              {(saved.length > 0 || onNewSavedFilter || onNewCustomEvent) && (
                <section className="flex flex-col gap-3 border-t border-border pt-6" data-filter-saved>
                  <h3 className="text-md leading-6 font-semibold text-foreground">{savedLabel}</h3>
                  <div className="grid grid-cols-1 gap-4 @min-[560px]:grid-cols-2">
                    <div className="flex flex-col gap-2">
                      <span className="text-sm font-medium text-muted-foreground">Custom filters</span>
                      {saved.map((s) => (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => onSavedPick?.(s)}
                          className="bp-navicon-host flex h-11 w-full items-center gap-2.5 rounded-[var(--ctl-radius)] [corner-shape:superellipse(1.5)] border border-border bg-surface px-3 text-left text-base font-medium text-foreground transition-[background,border-color] hover:border-[var(--ctl-line-hover)] hover:bg-[var(--ctl-wash)]"
                        >
                          <Icon name={s.icon ?? "bookmark"} size={18} className="bp-navicon shrink-0 text-[var(--ctl-icon)]" />
                          <span className="min-w-0 flex-1 truncate">{s.label}</span>
                          {s.count != null && <Chip>{s.count}</Chip>}
                        </button>
                      ))}
                      {onNewSavedFilter && (
                        <Button variant="secondary" revealIcon="plus" className="justify-start" onClick={onNewSavedFilter}>
                          New Custom Filter
                        </Button>
                      )}
                    </div>
                    {onNewCustomEvent && (
                      <div className="flex flex-col gap-2">
                        <span className="text-sm font-medium text-muted-foreground">Custom event</span>
                        <Button variant="secondary" revealIcon="plus" className="justify-start" onClick={onNewCustomEvent}>
                          New Custom Event
                          <Chip className="ml-auto">Beta</Chip>
                        </Button>
                      </div>
                    )}
                  </div>
                </section>
              )}
            </DrawerBody>
          </div>

          {/* THE EDITOR: beside the list once a filter is picked. On a panel too
              narrow for both it lies over the list instead. */}
          {def && draft && (
            <div
              key={def.id}
              data-filter-editor={def.id}
              className="absolute inset-y-0 right-0 flex flex-col border-l border-border bg-surface @max-[900px]:left-0 @max-[900px]:border-l-0"
              style={{ width: editorSize, maxWidth: "100%" }}
            >
              <div className="flex h-[72px] shrink-0 items-center gap-3 border-b border-border px-6">
                <IconButton icon="x" size={34} motion="rotate" aria-label="Close the filter" onClick={unpick} />
                <Icon name={def.icon} size={20} className="bp-anim-rise shrink-0 text-[var(--ctl-icon)]" style={{ animationDelay: "40ms" }} />
                <span className="bp-anim-rise min-w-0 flex-1 truncate text-md leading-6 font-semibold text-foreground" style={{ animationDelay: "80ms" }}>
                  {def.label}
                </span>
                {def.badge}
              </div>
              <div className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto p-6">
                <div className="bp-anim-rise" style={{ animationDelay: "120ms" }}>
                  <FilterEditor def={def} draft={draft} onDraft={setDraft} />
                </div>
                <p className="bp-anim-rise text-base leading-[1.5] text-pretty text-muted-foreground" style={{ animationDelay: "180ms" }}>
                  {def.description}
                </p>
                <div className="bp-anim-rise flex flex-col gap-1.5" style={{ animationDelay: "240ms" }}>
                  <span className="text-base font-semibold text-foreground">Expected outcome</span>
                  <p className="text-base leading-[1.5] text-pretty text-muted-foreground">{def.outcome}</p>
                </div>
              </div>
              <div className="flex h-[72px] shrink-0 items-center gap-2 border-t border-border px-6">
                {appliedOf(def.id) && (
                  <Button variant="tertiary" revealIcon="trash" className="mr-auto" onClick={() => remove(def.id)}>
                    Remove
                  </Button>
                )}
                <Button variant="tertiary" className={cn(!appliedOf(def.id) && "ml-auto")} onClick={unpick}>
                  Cancel
                </Button>
                <Button revealIcon="check" disabled={!complete} onClick={apply} data-filter-apply>
                  Apply
                </Button>
              </div>
            </div>
          )}
        </div>
      </DrawerPanel>
    </Drawer>
  )
}

/** the button that opens it, wearing how many filters are on */
export function FilterButton({
  count = 0,
  label = "Filters",
  className,
  ...props
}: React.ComponentProps<typeof Button> & { count?: number; label?: React.ReactNode }) {
  return (
    <Button variant="secondary" revealIcon="filter" data-filter-count={count || undefined} className={className} {...props}>
      {label}
      {count > 0 && <Chip variant="new">{count}</Chip>}
    </Button>
  )
}

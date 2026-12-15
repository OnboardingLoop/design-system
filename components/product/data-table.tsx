import * as React from "react"

import { cn } from "@/lib/utils"
import { Icon } from "@/components/base/icon"

/* ============================================================================
   DataTable — the house's ONE table.

   It did not exist until 2026-09-08, and that was the problem: five surfaces in
   this repo had hand-rolled a `<table>` of their own (the agency portfolio, the
   agency settings, two in [client], the protocol pages), each with its own
   header size, its own row padding and its own idea of what a numeric column
   looks like. Bal asked for the [client] Analytics table as "a variant of what we
   have" — this is what "what we have" should have been, extracted from the
   closest of those five (analytics-portfolio) and given the two things the
   design needs on top: a SIZE, and a SORT.

   It is deliberately NOT a data grid. No virtualisation, no column resizing, no
   selection model: it renders the rows it is handed, in the order it is handed
   them. Sorting is a CONTROLLED prop, because who owns the order is the page's
   business — a demo sorts an array, a real product asks a server.

   ── the two sizes ──────────────────────────────────────────────────────────
   `md` is the page-level table (the portfolio's): 12px headers, 48px rows.
   `sm` is the one that FITS IN A CARD beside other cards — 11px headers, 40px
   rows, tighter gutters — for a table that is one panel of an analytics page
   rather than the page itself.

   THE ROWS GREW 4px ON 2026-11-03 (Bal): a table whose first column is a
   button (the [client]s and Recordings tables' door into each row, 32px tall)
   had 2px of row above and below it, so the column read as one stack of
   buttons touching. 2px more each side, on both sizes so they keep their
   8px step; the headers stay as they were.

   ── what a column is ───────────────────────────────────────────────────────
   A column owns its header, its alignment and how a row draws its own cell, so
   a consumer never writes a `<td>`. `numeric` is not decoration: it turns on
   tabular figures, which is what keeps a column of counts scannable.
   ========================================================================== */

export type SortDir = "asc" | "desc"
export type SortState = { key: string; dir: SortDir }

export type DataColumn<R> = {
  /** stable id — the sort key, and the React key for the cell */
  key: string
  header: React.ReactNode
  /** how this row draws this cell */
  cell: (row: R, index: number) => React.ReactNode
  align?: "left" | "center" | "right"
  /** tabular figures + right-ish reading; set it on every column of numbers */
  numeric?: boolean
  /** a fixed track for this column, so five tables of the same data line up */
  width?: number | string
  /** the header becomes a control that reports back through `onSortChange` */
  sortable?: boolean
  /** freeze this column against the left edge while the rest scrolls under it.
   *  Only meaningful on the FIRST column, and only when the table can scroll. */
  sticky?: boolean
}

const SIZES = {
  md: {
    head: "h-11 px-3 text-xs",
    cell: "h-12 px-3 text-base",
    chip: "h-7 gap-1 px-2.5 text-xs",
    glyph: 14,
  },
  sm: {
    head: "h-9 px-2.5 text-[11px]",
    cell: "h-10 px-2.5 text-sm",
    chip: "h-[26px] gap-1 px-2 text-[11px]",
    glyph: 13,
  },
} as const

const ALIGN = {
  left: "text-left justify-start",
  center: "text-center justify-center",
  right: "text-right justify-end",
} as const

/* THE SORT CONTROL. In the Figma every header is a chip and the sorted one is
   filled — so the header row reads as a row of controls rather than as labels,
   which is honest: they are all clickable. The active fill is the BRAND tint,
   not a literal green: on [client] that renders as the design's green, and on any
   other skin it is that client's own (see the brand=neutral rule). */
function HeadChip({
  active,
  dir,
  size,
  children,
}: {
  active: boolean
  dir?: SortDir
  size: keyof typeof SIZES
  children: React.ReactNode
}) {
  const s = SIZES[size]
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-lg border font-semibold whitespace-nowrap transition-colors",
        s.chip,
        active
          ? "border-[color-mix(in_srgb,var(--primary)_30%,transparent)] bg-accent-tint text-foreground"
          : "border-border bg-transparent text-muted-foreground group-hover/th:border-border-strong group-hover/th:text-foreground"
      )}
    >
      {children}
      <Icon
        name="arrows-sort"
        size={s.glyph}
       
        className={cn(
          "shrink-0 transition-transform",
          active ? "text-[var(--primary)]" : "text-icon",
          // the mark says which way it went: flipped for descending, so the
          // arrow that matters is the one pointing at the top of the column
          active && dir === "desc" && "-scale-y-100"
        )}
      />
    </span>
  )
}

export function DataTable<R>({
  columns,
  rows,
  size = "md",
  zebra = false,
  sort,
  onSortChange,
  rowKey,
  rowProps,
  empty,
  className,
}: {
  columns: DataColumn<R>[]
  rows: R[]
  size?: keyof typeof SIZES
  /** stripe alternate rows (the Figma's table does; the portfolio's does not) */
  zebra?: boolean
  sort?: SortState
  /** clicking a sortable header: same key flips the direction, a new key starts
   *  descending, which is what "show me the biggest" means on every column here */
  onSortChange?: (next: SortState) => void
  rowKey: (row: R, index: number) => React.Key
  /** per-row escape hatch: the demo hangs its drag handler here */
  rowProps?: (row: R, index: number) => React.ComponentProps<"tr">
  empty?: React.ReactNode
  className?: string
}) {
  const s = SIZES[size]
  const click = (c: DataColumn<R>) => {
    if (!c.sortable || !onSortChange) return
    onSortChange(sort?.key === c.key ? { key: c.key, dir: sort.dir === "asc" ? "desc" : "asc" } : { key: c.key, dir: "desc" })
  }

  return (
    // the scroller is the table's own, so a wide table scrolls INSIDE its card
    // rather than pushing the page sideways
    <div data-slot="data-table" className={cn("min-w-0 overflow-x-auto", className)}>
      {/* DECLARING A WIDTH ENDS THE NEGOTIATION. Auto layout sizes a column to
          its widest cell's min-content, so one long path in the first column
          pushed the last column behind a scrollbar however small a share that
          column had been given. `table-fixed` makes the declared widths the
          answer and lets the cell truncate, which is what a width was FOR. */}
      <table className={cn("w-full border-collapse text-left", columns.some((c) => c.width) && "table-fixed")}>
        <thead>
          <tr className="border-b border-border">
            {columns.map((c) => (
              <th
                key={c.key}
                scope="col"
                aria-sort={sort?.key === c.key ? (sort.dir === "asc" ? "ascending" : "descending") : undefined}
                style={c.width ? { width: c.width } : undefined}
                className={cn(
                  "group/th bg-surface font-semibold whitespace-nowrap text-muted-foreground",
                  s.head,
                  ALIGN[c.align ?? (c.numeric ? "center" : "left")].split(" ")[0],
                  // the frozen column paints its own ground and casts the edge
                  // that tells you the rest is sliding under it
                  c.sticky && "sticky left-0 z-[2] shadow-[1px_0_0_var(--border)]",
                  c.sortable && onSortChange && "cursor-pointer select-none"
                )}
                onClick={() => click(c)}
              >
                {c.sortable ? (
                  <span className={cn("flex items-center", ALIGN[c.align ?? (c.numeric ? "center" : "left")].split(" ")[1])}>
                    <HeadChip active={sort?.key === c.key} dir={sort?.dir} size={size}>
                      {c.header}
                    </HeadChip>
                  </span>
                ) : (
                  c.header
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 && empty && (
            <tr>
              <td colSpan={columns.length} className={cn("text-center text-muted-foreground", s.cell)}>
                {empty}
              </td>
            </tr>
          )}
          {rows.map((row, i) => {
            const extra = rowProps?.(row, i)
            return (
              <tr
                {...extra}
                key={rowKey(row, i)}
                className={cn(
                  "border-b border-border transition-colors last:border-0",
                  zebra && i % 2 === 1 && "bg-canvas",
                  extra?.className
                )}
              >
                {columns.map((c) => (
                  <td
                    key={c.key}
                    className={cn(
                      "align-middle text-foreground",
                      s.cell,
                      ALIGN[c.align ?? (c.numeric ? "center" : "left")].split(" ")[0],
                      c.numeric && "tabular-nums",
                      // the sticky cell has to carry the row's own ground with
                      // it, or the scrolled columns show through underneath
                      c.sticky && "sticky left-0 z-[1] shadow-[1px_0_0_var(--border)]",
                      c.sticky && (zebra && i % 2 === 1 ? "bg-canvas" : "bg-surface")
                    )}
                  >
                    {c.cell(row, i)}
                  </td>
                ))}
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

/** Sort an array by one of its own numeric/string fields, for a table whose
 *  order is the page's to own. Kept beside the component because every consumer
 *  of a sortable <DataTable> needs exactly this and nothing more. */
export function sortRows<R>(rows: R[], sort: SortState | undefined, value: (row: R, key: string) => number | string) {
  if (!sort) return rows
  const dir = sort.dir === "asc" ? 1 : -1
  return [...rows].sort((a, b) => {
    const x = value(a, sort.key)
    const y = value(b, sort.key)
    if (typeof x === "number" && typeof y === "number") return (x - y) * dir
    return String(x).localeCompare(String(y)) * dir
  })
}

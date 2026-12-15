import * as React from "react"

import { cn } from "@/lib/utils"
import { Button } from "../base/button"
import { Icon } from "../base/icon"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../base/select"

/* ============================================================================
   TablePager — the foot of a table that has more rows than it shows.

   Two shapes, because the product has two kinds of table:

     sheets   Prev · 1 2 3 … 12 · Next. A page-level table where the reader
              hops between a handful of sheets (the Analytics boards, the
              [client]s and Recordings tables). Born in the portal's Page
              Performance board ([client]) and promoted here on
              its second use, 2026-10-14.

     range    "Rows per page [100]" on the left, "1–100 of 385" with a pair of
              arrows on the right. A long table the reader scrolls through in
              sheets of their own size (the [client]'s Element Data, the
              account's logs).

   Pages are 0-based here (the first sheet is page 0), as a page's own state
   always was; the figures a reader sees are 1-based.
   ========================================================================== */

/** which sheet numbers to draw: the first, the last, and a window around the
 *  current one, with a gap wherever a run is skipped */
function windowOf(page: number, pages: number): (number | "gap")[] {
  if (pages <= 7) return Array.from({ length: pages }, (_, i) => i)
  const out: (number | "gap")[] = [0]
  const from = Math.max(1, Math.min(page - 1, pages - 5))
  const to = Math.min(pages - 2, Math.max(page + 1, 4))
  if (from > 1) out.push("gap")
  for (let i = from; i <= to; i++) out.push(i)
  if (to < pages - 2) out.push("gap")
  out.push(pages - 1)
  return out
}

export function TablePager({
  page,
  pages,
  onPageChange,
  shape = "sheets",
  total,
  perPage,
  perPageOptions = [25, 50, 100],
  onPerPageChange,
  className,
  ...props
}: Omit<React.ComponentProps<"nav">, "onChange"> & {
  /** the open sheet, 0-based */
  page: number
  pages: number
  onPageChange: (page: number) => void
  shape?: "sheets" | "range"
  /** the `range` shape's figures */
  total?: number
  perPage?: number
  perPageOptions?: number[]
  onPerPageChange?: (perPage: number) => void
}) {
  const at = Math.max(0, Math.min(page, pages - 1))
  if (shape === "range") {
    const size = perPage ?? 1
    const from = total ? at * size + 1 : 0
    const to = total ? Math.min(total, (at + 1) * size) : 0
    return (
      <nav
        data-slot="table-pager"
        data-shape="range"
        aria-label="Pages of the table"
        className={cn("flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-2", className)}
        {...props}
      >
        <span className="flex items-center gap-2 text-sm text-muted-foreground">
          Rows per page
          {onPerPageChange ? (
            <Select value={String(size)} onValueChange={(v) => onPerPageChange(Number(v))}>
              <SelectTrigger size="sm" className="w-auto min-w-[76px]" aria-label="Rows per page">
                <SelectValue>{size}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                {perPageOptions.map((n) => (
                  <SelectItem key={n} value={String(n)}>
                    {n}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : (
            <span className="font-medium text-foreground">{size}</span>
          )}
        </span>
        <span className="flex items-center gap-2">
          <span className="text-sm tabular-nums text-muted-foreground" data-slot="table-pager-range">
            {total ? (
              <>
                <span className="font-medium text-foreground">
                  {from.toLocaleString("en-US")}–{to.toLocaleString("en-US")}
                </span>{" "}
                of {total.toLocaleString("en-US")}
              </>
            ) : (
              "No rows"
            )}
          </span>
          <Button variant="tertiary" size="icon-sm" aria-label="Previous page" disabled={at === 0} onClick={() => onPageChange(at - 1)}>
            <Icon name="chevron-left" size={16} />
          </Button>
          <Button variant="tertiary" size="icon-sm" aria-label="Next page" disabled={at >= pages - 1} onClick={() => onPageChange(at + 1)}>
            <Icon name="chevron-right" size={16} />
          </Button>
        </span>
      </nav>
    )
  }
  return (
    <nav
      data-slot="table-pager"
      data-shape="sheets"
      aria-label="Pages of the table"
      className={cn("flex flex-wrap items-center justify-center gap-1 px-2 py-1", className)}
      {...props}
    >
      <Button variant="tertiary" size="sm" disabled={at === 0} onClick={() => onPageChange(at - 1)}>
        <Icon name="chevron-left" size={16} />
        Prev
      </Button>
      {windowOf(at, pages).map((n, i) =>
        n === "gap" ? (
          <span key={`gap-${i}`} className="px-1 text-sm text-muted-foreground" aria-hidden="true">
            …
          </span>
        ) : (
          <Button
            key={n}
            variant={n === at ? "secondary" : "tertiary"}
            size="sm"
            aria-current={n === at ? "page" : undefined}
            className="min-w-8 px-2 tabular-nums"
            onClick={() => onPageChange(n)}
          >
            {n + 1}
          </Button>
        )
      )}
      <Button variant="tertiary" size="sm" disabled={at >= pages - 1} onClick={() => onPageChange(at + 1)}>
        Next
        <Icon name="chevron-right" size={16} />
      </Button>
    </nav>
  )
}

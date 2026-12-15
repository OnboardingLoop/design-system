import * as React from "react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/base/button"
import { Icon, ICON, type IconName } from "@/components/base/icon"
import { InfoTip } from "@/components/product/tooltip"

/* ============================================================================
   DataPopover — what an element (or a page, or a step) is worth, opened off the
   thing itself.

   Ported 2026-09-13 from the Figma "Tooltip - [client]s" ([client] Design System
   V2.2, node 7233:67631): the card that opens when you click an element on a
   [client]. A heading with the element's rank and name and a close, a white well
   of measures, and one act at the foot ("Add Element Data").

     rows    each is a LABEL (with its definition on the house <InfoTip>), a
             VALUE, and a TONE: the row's own tint says whether this element is
             doing better than the page on that measure (green) or worse
             (orange). The Figma's #ECFDF3 / #FEF6EE are the house success and
             warning tints laid over the white, so the card re-skins with them.
     ★ THE TREND GLYPH (Bal, 2026-09-16), left of every toned row's number:
             Tabler's jagged `trending-up` in the success green for a row doing
             better than the page, `trending-down` in the warning orange for one
             doing worse. The tint already said which way it went; the tint is a
             WASH, and at 46% over white a reader has to compare two rows to
             read it. The glyph says it on the row itself. It renders only where
             a tone was actually declared — an untoned row is not a neutral
             verdict, it is no verdict, and an arrow would invent one.

             ★ AND IT TRACKS THE NUMBER (Bal, 2026-09-16). The value and its
             share share one right-aligned seat, so the seat is as wide as the
             WIDER of the two and the narrower number sits away from the glyph's
             edge. The glyph therefore carries its own offset — the gap between
             the seat and whichever number is showing, measured per row — and
             slides on the same 200ms the number cross-fades on, so it is always
             one gap off the digits, at rest and hovered alike.

     `alt`   ★ THE ROLLOVER (Bal, 2026-09-13: "the rollover effect is that it
             changes to a percentage"). A count means little on its own: 1,480
             clicks is a lot or a little depending on the page. So a row that
             has an `alt` swaps its value for it while the pointer is on the
             row: the element's SHARE of the page ("16.0%"). It is a CSS state,
             so a real pointer gets it in the product, and a scripted one (the
             marketing site's loop) gets it by setting `data-hot` on the row.

   What is OURS rather than the Figma's, because the house already had it: the
   info glyph is <InfoTip> (one question mark everywhere), the close and the
   foot action are the DS <Button> at the house control height (34, not the
   Figma's 40), and the foot's grid glyph is the product's own `table` (the same
   glyph the [client]s page's "Element Data" button wears).
   ========================================================================== */

export type DataPopoverRow = {
  label: string
  /** what the measure counts, on the row's info glyph */
  info?: string
  value: string
  /** shown in place of `value` while the row is hovered: its share of the whole */
  alt?: string
  /** better than the page (good) or worse (warn) on this measure */
  tone?: "good" | "warn"
}

export function DataPopover({
  rank,
  title,
  rows,
  action = "Add Element Data",
  actionIcon = "table",
  onAction,
  onClose,
  hot,
  className,
  style,
  ...props
}: Omit<React.ComponentProps<"div">, "title"> & {
  /** the element's rank on the page; drawn left of the name, behind a rule */
  rank?: React.ReactNode
  title: React.ReactNode
  rows: DataPopoverRow[]
  /** the foot's one act; `false` for none */
  action?: React.ReactNode | false
  /** the glyph the foot's act reveals on hover */
  actionIcon?: IconName
  /** what the foot's act does (2026-10-14: the portal opens its Element Data
   *  table on the element); the marketing loop leaves it unwired */
  onAction?: () => void
  onClose?: () => void
  /** a row held in its hovered state, as if the pointer were on it (a still of
   *  the rollover). A loop can also toggle `data-hot` on a row directly. */
  hot?: number
}) {
  /* the offsets are MEASURED, not authored: the two numbers are text, their
     widths are the font's business, and the difference is what the glyph has to
     travel. Written as custom properties on each row's value cluster, so the
     glyph (a child of it) inherits them and CSS does the moving. */
  const seats = React.useRef<(HTMLSpanElement | null)[]>([])
  React.useLayoutEffect(() => {
    const measure = () => {
      for (const cluster of seats.current) {
        if (!cluster) continue
        const seat = cluster.querySelector<HTMLElement>("[data-value-seat]")
        if (!seat) continue
        const w = seat.getBoundingClientRect().width
        /* IN THE SEAT'S OWN PIXELS. A rect is screen px, and under a scaled
           ancestor (a video's 2x design space, a crop window) that is not the
           px the offset is written in: the glyph landed on the number in the
           launch film (2026-09-30). The seat's layout width says the factor. */
        const k = seat.offsetWidth ? w / seat.offsetWidth : 1
        /* how far the glyph travels right: the empty room left of a number in
           the seat. A row with no share never changes number, so its hovered
           offset is its resting one. */
        const gap = (el: HTMLElement | null) => `${el ? Math.max(0, (w - el.getBoundingClientRect().width) / k) : 0}px`
        const value = seat.querySelector<HTMLElement>("[data-value]")
        const alt = seat.querySelector<HTMLElement>("[data-alt]")
        cluster.style.setProperty("--trend-rest", gap(value))
        cluster.style.setProperty("--trend-hot", gap(alt ?? value))
      }
    }
    measure()
    // the webfont lands after the first paint; a number in the fallback face is
    // a different width, and the glyph would hold that first measurement
    document.fonts?.ready.then(measure).catch(() => {})
  }, [rows])

  return (
    <div
      data-slot="data-popover"
      role="dialog"
      className={cn(
        "flex w-[296px] max-w-full flex-col gap-0.5 rounded-md border border-edge bg-canvas px-2.5 pt-1 pb-2.5 text-foreground",
        "shadow-[0_20px_24px_-4px_rgb(0_0_0/0.08),0_20px_40px_0_rgb(0_0_0/0.05)]",
        className
      )}
      style={style}
      {...props}
    >
      <div className="flex h-[52px] items-center gap-3 py-2 pr-0 pl-4">
        {rank != null && (
          <>
            <span className="shrink-0 text-base leading-4 font-semibold tabular-nums">{rank}</span>
            <span aria-hidden="true" className="h-[29px] w-px shrink-0 bg-edge" />
          </>
        )}
        <span className="min-w-0 flex-1 truncate text-base leading-4 font-semibold">{title}</span>
        <Button
          variant="secondary"
          size="icon"
          aria-label="Close"
          onClick={onClose}
          data-popover-close
          className="shrink-0"
        >
          <Icon name="x" size={ICON.base} />
        </Button>
      </div>

      <div className="flex flex-col gap-1 rounded-[8px] border border-edge bg-surface p-2 shadow-xs">
        {rows.map((r, i) => (
          <div
            key={r.label}
            data-popover-row={i}
            data-hot={hot === i ? "" : undefined}
            className={cn(
              "group/row flex h-8 items-center justify-between gap-3 rounded-[8px] px-2 transition-colors duration-150",
              r.tone === "warn"
                ? "bg-[color-mix(in_srgb,var(--warning-tint)_46%,var(--surface))] data-[hot]:bg-[color-mix(in_srgb,var(--warning-tint)_80%,var(--surface))] hover:bg-[color-mix(in_srgb,var(--warning-tint)_80%,var(--surface))]"
                : "bg-[color-mix(in_srgb,var(--success-tint)_46%,var(--surface))] data-[hot]:bg-[color-mix(in_srgb,var(--success-tint)_80%,var(--surface))] hover:bg-[color-mix(in_srgb,var(--success-tint)_80%,var(--surface))]"
            )}
          >
            <span className="flex min-w-0 items-center gap-1">
              <span className="truncate text-base leading-5">{r.label}</span>
              {r.info && <InfoTip content={r.info} />}
            </span>
            <span ref={(el) => { seats.current[i] = el }} className="flex shrink-0 items-center gap-1.5">
              {r.tone && (
                <Icon
                  name={r.tone === "warn" ? "trending-down" : "trending-up"}
                  size={ICON.base}
                  style={{ color: `var(--${r.tone === "warn" ? "warning" : "success"})` }}
                  aria-hidden="true"
                  className="translate-x-[var(--trend-rest,0px)] transition-transform duration-200 group-hover/row:translate-x-[var(--trend-hot,0px)] group-data-[hot]/row:translate-x-[var(--trend-hot,0px)]"
                />
              )}
            {/* the value and its share share ONE seat, cross-faded, so the row
                never re-lays itself out when the number changes form */}
            <span data-value-seat className="relative grid shrink-0 justify-items-end text-base leading-4 font-semibold tabular-nums">
              <span
                data-value
                className={cn(
                  "col-start-1 row-start-1 text-right transition-[opacity,translate] duration-200",
                  r.alt && "group-hover/row:-translate-y-1 group-hover/row:opacity-0 group-data-[hot]/row:-translate-y-1 group-data-[hot]/row:opacity-0"
                )}
              >
                {r.value}
              </span>
              {r.alt && (
                <span data-alt className="col-start-1 row-start-1 translate-y-1 text-right opacity-0 transition-[opacity,translate] duration-200 group-hover/row:translate-y-0 group-hover/row:opacity-100 group-data-[hot]/row:translate-y-0 group-data-[hot]/row:opacity-100">
                  {r.alt}
                </span>
              )}
            </span>
            </span>
          </div>
        ))}
      </div>

      {action !== false && (
        <div className="pt-1.5 pr-0 pl-0">
          <Button variant="secondary" revealIcon={actionIcon} className="w-full" onClick={onAction} data-popover-action>
            {action}
          </Button>
        </div>
      )}
    </div>
  )
}

import * as React from "react"

import { cn } from "@/lib/utils"
import { compact, full } from "./charts"

/* ============================================================================
   JourneyFlow — where sessions go next, as a Sankey.

   ★★ REBUILT 2026-09-09 (second pass, same day) against the GA4 Path
   Exploration Bal sent: "it's just too complex-looking… really simplify it.
   Throw out what you have there and start over."

   The first pass that day answered the note by taking DECORATION off — the
   gradients, the per-node revenue, the label halos. It was still hard to read,
   because the complexity was never in the ink. It was in the SHAPE: four fat
   entry pages each fanning four ways is sixteen ribbons crossing in one gap,
   and no amount of restraint makes a mesh legible. What the reference actually
   is, and what this now is, is a TREE — one dominant path with the leaks
   branching off it.

   Three rules do all the work, and every one of them is layout, not styling:

     BIGGEST FIRST, LEAVERS LAST. Every column sorts itself: real pages by
                    traffic descending, then Exit, then the hidden tail. The
                    component does it, so a fixture cannot get it wrong. With
                    both ends of a gap ordered the same way, ribbons run roughly
                    parallel instead of braiding, and the grey stops cutting the
                    picture in half from the middle.
     A ROW IS AT LEAST ITS LABEL. A node advances the column by max(bar, 40px),
                    not by its bar — so the small nodes get the airy, mostly
                    white bottom half the reference has, and two labels can
                    never collide. This is why the plot is measured AFTER
                    layout rather than pinned to `height`, which is now a target
                    for the busiest column, not a promise.
     ONE INK, PALE. Brand for traffic, grey for anything you cannot act on (an
                    exit, and the rows a column is not showing — both are the
                    same fact). Bar HEIGHT is the only encoding; shade encodes
                    nothing. Hovering lifts the paths that touch a node and
                    drops the rest, which is how you read one route out of it.

   Deliberately NOT here, and each was a real thing removed: per-column totals
   in the header (the reference has none, and they made you read numbers before
   the picture), the header rules, revenue on the node, and the separate
   "+ N more" render path — the tail is just a node with a kind now, so it lays
   out with everything else instead of hanging off the bottom of the box.
   ========================================================================== */

export type JourneyNode = {
  id: string
  /** which step it belongs to, 0-based */
  col: number
  /** the page path, or the entry label */
  label: string
  sessions: number
  /** not a page you can act on: a session that ended, or the rows this column
   *  is not showing. Both draw grey and sink to the bottom of their column. */
  kind?: "exit" | "more"
}

export type JourneyLink = { from: string; to: string; value: number }

const BAR_W = 12 // the node bar — thin, because the LABEL carries the weight
const COL_GAP = 36 // the space the ribbons cross
const NODE_GAP = 22 // air between two rows of a column
const LABEL_H = 40 // two lines at leading-5: the floor a row needs to be legible
/* ★ MEASURED, NOT CHOSEN: the widest path in the fixture ("/products/miracle-balm")
   wants 156px of text, and a row spends 24px on the bar and its gap plus 8px of
   right padding — so 188 is the true floor and 192 is it with a character of
   headroom. At the old 176 that path truncated at any viewport under ~1340,
   which is the kind of thing that only ever shows up on someone else's laptop. */
const MIN_COL_W = 192 // below this the diagram scrolls rather than clip a path
const EDGE = 8 // right-hand breathing room, so the last column never clips
const MIN_H = 4
const TOP = 6

/** where a node sits in its column: pages by traffic, then the ones you cannot
 *  act on. Sorting HERE and not in the fixture is the point — it is a rule of
 *  the picture, so no caller can forget it. */
const rank = (n: JourneyNode) => (n.kind === "more" ? 2 : n.kind === "exit" ? 1 : 0)

/** the ribbon between two nodes: a band that leaves the source at one thickness
 *  and arrives at the target at another, eased through the gap */
function ribbon(x1: number, y1a: number, y1b: number, x2: number, y2a: number, y2b: number) {
  const mx = (x1 + x2) / 2
  return `M${x1},${y1a} C${mx},${y1a} ${mx},${y2a} ${x2},${y2a} L${x2},${y2b} C${mx},${y2b} ${mx},${y1b} ${x1},${y1b} Z`
}

/** measure the host so the columns can divide it. A Sankey is the one chart
 *  where a fixed column width is a bug: the picture only reads whole. */
function useWidth<T extends HTMLElement>() {
  const ref = React.useRef<T>(null)
  const [w, setW] = React.useState(0)
  React.useEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => setW(e.contentRect.width))
    ro.observe(el)
    setW(el.getBoundingClientRect().width)
    return () => ro.disconnect()
  }, [])
  return [ref, w] as const
}

/* ---- ★ THREE WAYS TO DRIVE IT FROM OUTSIDE (2026-09-13) ----
   [client].com/product plays the journey map as a LOOP (a named hand clicking
   through it, the map building out one click at a time), and its three feature
   cards are CLOSE-UPS of it with one route lit. Neither is a second diagram:
   both are this one, told three things. Omit all three and nothing changes.

     `shown`        the nodes that are ON the map. The LAYOUT is always the whole
                    map, so a node that arrives lands in the seat it will keep and
                    nothing already on the map moves; a ribbon draws in, left to
                    right, once both of its ends are shown. It is how "the next
                    step appears when you click" is the same picture growing
                    rather than a sequence of different pictures.
     `focus`        the lit node, as if the pointer were on it. Overrides the
                    component's own hover while it is set.
     `interactive`  false = a picture of the map: no hover, no focus stops, no
                    tooltips, and no sideways scroller (a close-up is CROPPED by
                    its seat, it does not scroll inside it). */
export function JourneyFlow({
  columns,
  nodes,
  links,
  /** the busiest column's target height — a target, not a promise: a column of
   *  small nodes is taller than its bars, because a row is at least its label */
  height = 440,
  onDragNode,
  shown,
  focus,
  interactive = true,
  ink = "var(--chart-brand)",
  onFocusChange,
  onNodeClick,
  className,
}: {
  columns: string[]
  nodes: JourneyNode[]
  links: JourneyLink[]
  height?: number
  onDragNode?: (node: JourneyNode, e: React.PointerEvent) => void
  shown?: ReadonlySet<string>
  focus?: string | null
  interactive?: boolean
  /** the colour traffic is drawn in. The brand by default; an experiment's two
   *  maps wear their variants' own inks (control grey, variant green), so a map
   *  says whose sessions it is before its header is read (2026-10-21) */
  ink?: string
  /** the lit node changed (the pointer or the focus moved onto one, or off).
   *  A host showing two maps of the same pages hands it to the other map's
   *  `focus`, so one route lights in both (the experiment's Journeys tab) */
  onFocusChange?: (id: string | null) => void
  /** a node was clicked (or Enter on a focused one): the host's way to open
   *  the step after it, usually by adding its targets to `shown` */
  onNodeClick?: (node: JourneyNode) => void
  className?: string
}) {
  const [hostRef, hostW] = useWidth<HTMLDivElement>()
  /** the node the pointer is on — null means "show me everything" */
  const [hover, setHover] = React.useState<string | null>(null)
  const hot = focus !== undefined ? focus : hover
  const setHot = interactive
    ? (id: string | null) => {
        setHover(id)
        onFocusChange?.(id)
      }
    : () => {}
  const isShown = (id: string) => !shown || shown.has(id)

  const L = React.useMemo(() => {
    const n = columns.length
    const avail = Math.max(hostW - EDGE, 0) - COL_GAP * (n - 1)
    const colW = Math.max(MIN_COL_W, avail / Math.max(n, 1))
    const width = colW * n + COL_GAP * (n - 1)

    const byCol = new Map<number, JourneyNode[]>()
    for (const nd of nodes) byCol.set(nd.col, [...(byCol.get(nd.col) ?? []), nd])
    for (const ns of byCol.values()) ns.sort((a, b) => rank(a) - rank(b) || b.sessions - a.sessions)

    // ONE scale across every column, so a bar's height means the same thing
    // wherever it sits — the only reason the picture can be read at all
    const totals = [...byCol.values()].map((ns) => ns.reduce((s, x) => s + x.sessions, 0))
    const maxGaps = Math.max(...[...byCol.values()].map((ns) => NODE_GAP * Math.max(0, ns.length - 1)))
    const scale = (height - maxGaps) / Math.max(...totals, 1)

    const pos = new Map<string, { x: number; y: number; h: number }>()
    let tallest = 0
    for (const [c, ns] of byCol) {
      let y = TOP
      for (const nd of ns) {
        const h = Math.max(nd.sessions * scale, MIN_H)
        pos.set(nd.id, { x: c * (colW + COL_GAP), y, h })
        // ★ advance by the ROW, not the bar: a 16px bar still owns two lines of
        // label, and this is what turns the tail of a column into whitespace
        y += Math.max(h, LABEL_H) + NODE_GAP
      }
      tallest = Math.max(tallest, y - NODE_GAP)
    }

    /* group first, THEN order within the group. A comparator that returns 0 for
       two different sources is not a total order, and Array.sort is free to
       interleave the groups. */
    const yOf = (id: string) => pos.get(id)?.y ?? 0
    const outOrder = [...links].sort((a, b) =>
      a.from === b.from ? yOf(a.to) - yOf(b.to) : yOf(a.from) - yOf(b.from) || a.from.localeCompare(b.from)
    )
    const inOrder = [...links].sort((a, b) =>
      a.to === b.to ? yOf(a.from) - yOf(b.from) : yOf(a.to) - yOf(b.to) || a.to.localeCompare(b.to)
    )

    const outTotal = new Map<string, number>()
    const inTotal = new Map<string, number>()
    for (const l of links) {
      outTotal.set(l.from, (outTotal.get(l.from) ?? 0) + l.value)
      inTotal.set(l.to, (inTotal.get(l.to) ?? 0) + l.value)
    }
    const outOff = new Map<JourneyLink, number>()
    const inOff = new Map<JourneyLink, number>()
    const outAt = new Map<string, number>()
    const inAt = new Map<string, number>()
    for (const l of outOrder) {
      const s = pos.get(l.from)
      if (!s) continue
      outOff.set(l, outAt.get(l.from) ?? 0)
      outAt.set(l.from, (outAt.get(l.from) ?? 0) + (l.value / (outTotal.get(l.from) || 1)) * s.h)
    }
    for (const l of inOrder) {
      const t = pos.get(l.to)
      if (!t) continue
      inOff.set(l, inAt.get(l.to) ?? 0)
      inAt.set(l.to, (inAt.get(l.to) ?? 0) + (l.value / (inTotal.get(l.to) || 1)) * t.h)
    }

    const byId = new Map(nodes.map((x) => [x.id, x]))
    const bands = links
      .map((l) => {
        const s = pos.get(l.from)
        const t = pos.get(l.to)
        if (!s || !t) return null
        // a node's bands are shares of ITS OWN drawn height, so they always add
        // up to the bar exactly — a floored small node can never overflow them
        const sh = (l.value / (outTotal.get(l.from) || 1)) * s.h
        const th = (l.value / (inTotal.get(l.to) || 1)) * t.h
        const so = outOff.get(l) ?? 0
        const to = inOff.get(l) ?? 0
        return {
          from: l.from,
          to: l.to,
          value: l.value,
          fromLabel: byId.get(l.from)?.label ?? l.from,
          toLabel: byId.get(l.to)?.label ?? l.to,
          // traffic you cannot act on arrives grey, whether it left or is simply
          // not being shown — same fact, same ink
          quiet: !!byId.get(l.to)?.kind,
          d: ribbon(s.x + BAR_W, s.y + so, s.y + so + sh, t.x, t.y + to, t.y + to + th),
          thick: Math.max(sh, th),
        }
      })
      .filter(Boolean) as {
      from: string
      to: string
      value: number
      fromLabel: string
      toLabel: string
      quiet: boolean
      d: string
      thick: number
    }[]
    // heaviest first, so the thin paths stay findable on top of the thick ones
    bands.sort((a, b) => b.thick - a.thick)

    return { pos, bands, tallest, width, colW, order: [...byCol.values()].flat() }
  }, [nodes, links, height, columns, hostW])

  const touches = (id: string) =>
    hot === id || L.bands.some((b) => (b.from === hot && b.to === id) || (b.to === hot && b.from === id))

  return (
    <div
      /* the quiet grey, as a var the host can re-point: mid, not ink, because an
         exit has to read as the recessive half of the picture even when it is
         the biggest number in its column */
      className={cn(
        "flex min-w-0 flex-col [--journey-quiet:color-mix(in_srgb,var(--muted-foreground)_58%,var(--surface))]",
        className
      )}
      ref={hostRef}
      data-journey-flow
    >
      <div className={cn("min-w-0 pb-1", interactive ? "overflow-x-auto" : "overflow-visible")}>
        <div className="relative" style={{ width: L.width }}>
          {/* the step headers, and nothing else. No totals and no rules: the
              reference has neither, and both asked you to read numbers before
              you had looked at the picture. */}
          <div className="flex pb-5" style={{ gap: COL_GAP }}>
            {columns.map((c, i) => (
              <div
                key={i}
                className="shrink-0 truncate text-base leading-5 font-medium text-muted-foreground transition-opacity duration-500"
                /* a step's header arrives with its first node */
                style={{ width: L.colW, opacity: !shown || nodes.some((n) => n.col === i && shown.has(n.id)) ? 1 : 0 }}
              >
                {c}
              </div>
            ))}
          </div>

          <div className="relative" style={{ height: L.tallest + TOP }}>
            {/* the traffic itself, behind the nodes */}
            <svg data-journey-svg className="absolute inset-x-0 top-0" width={L.width} height={L.tallest + TOP}>
              {L.bands.map((b, i) => {
                const lit = hot == null || b.from === hot || b.to === hot
                const on = isShown(b.from) && isShown(b.to)
                return (
                  <path
                    key={i}
                    d={b.d}
                    data-journey-link={`${b.from}>${b.to}`}
                    fill={b.quiet ? "var(--journey-quiet)" : ink}
                    /* pale at rest so the labels sitting on top of the ribbons
                       stay readable without a halo behind them; a hovered path
                       lifts, and everything it does not touch nearly vanishes */
                    opacity={hot == null ? (b.quiet ? 0.14 : 0.13) : lit ? 0.3 : 0.03}
                    /* a ribbon that is not on the map yet is wiped off from its
                       far end, so arriving it draws out of its source. Only
                       mapped maps carry the transition: a plain hover keeps its
                       150ms and nothing else. */
                    style={
                      shown
                        ? {
                            clipPath: on ? "inset(0 0 0 0)" : "inset(0 100% 0 0)",
                            transition: "opacity 150ms, clip-path 620ms cubic-bezier(.33,1,.68,1)",
                          }
                        : undefined
                    }
                    className={shown ? undefined : "transition-opacity duration-150"}
                  >
                    {interactive && <title>{`${b.fromLabel} → ${b.toLabel} · ${full(b.value)} sessions`}</title>}
                  </path>
                )
              })}
            </svg>

            {L.order.map((n) => {
              const p = L.pos.get(n.id)!
              const lit = hot == null || touches(n.id)
              const quiet = !!n.kind
              const draggable = onDragNode && !quiet
              const on = isShown(n.id)
              return (
                <div
                  key={n.id}
                  data-journey-node={n.id}
                  data-quiet={quiet ? "" : undefined}
                  data-shown={shown ? (on ? "" : undefined) : undefined}
                  tabIndex={interactive ? 0 : undefined}
                  title={interactive ? `${n.label} · ${full(n.sessions)} sessions` : undefined}
                  onPointerEnter={() => setHot(n.id)}
                  onPointerLeave={() => setHot(null)}
                  onFocus={() => setHot(n.id)}
                  onBlur={() => setHot(null)}
                  onPointerDown={draggable ? (e) => onDragNode(n, e) : undefined}
                  onClick={interactive && onNodeClick && !quiet ? () => onNodeClick(n) : undefined}
                  onKeyDown={
                    interactive && onNodeClick && !quiet
                      ? (e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault()
                            onNodeClick(n)
                          }
                        }
                      : undefined
                  }
                  className={cn(
                    "group/node absolute flex items-start gap-3 rounded-lg outline-none transition-opacity duration-150",
                    !lit && "opacity-25",
                    draggable && "cursor-grab touch-none select-none active:cursor-grabbing",
                    onNodeClick && !quiet && !draggable && "cursor-pointer"
                  )}
                  style={{
                    left: p.x,
                    top: p.y,
                    width: L.colW,
                    minHeight: p.h,
                    /* off the map: gone, a few px back toward its source, and
                       arriving it slides in behind its ribbon's leading edge */
                    ...(shown && {
                      opacity: on ? (lit ? 1 : 0.25) : 0,
                      translate: on ? "0 0" : "-10px 0",
                      transition: "opacity 320ms ease 180ms, translate 420ms cubic-bezier(.33,1,.68,1) 180ms",
                    }),
                  }}
                >
                  <span
                    className="shrink-0 rounded-[3px]"
                    style={{
                      width: BAR_W,
                      height: p.h,
                      background: quiet ? "var(--journey-quiet)" : ink,
                    }}
                  />
                  {/* LABEL OVER VALUE, TOP-ALIGNED TO THE BAR. Two lines and
                      nothing else: the page in quiet ink, the count in bold
                      under it. Top-aligned rather than centred, because a tall
                      bar's label would otherwise float in the middle of its own
                      ribbons instead of sitting where the bar starts. */}
                  <span className="-mt-0.5 flex min-w-0 flex-1 flex-col gap-0.5 pr-2">
                    <span className="truncate text-base leading-5 text-muted-foreground">{n.label}</span>
                    <span className="text-md leading-5 font-semibold text-foreground tabular-nums">
                      {compact(n.sessions)}
                    </span>
                  </span>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}

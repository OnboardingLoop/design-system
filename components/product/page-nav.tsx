import * as React from "react"

import { cn } from "@/lib/utils"
import { Icon, type IconName } from "@/components/base/icon"
import { IconButton } from "@/components/base/icon-button"
import { NavItem } from "./nav-item"
import { NavList } from "./layout-column"

/* ============================================================================
   PageNav — a page's OWN navigation, standing beside its content.

   The primary nav says which product you are in; this rail says where inside
   ONE page you are. It exists because the [client] portal's Analytics is not a
   page but a family of them (a dashboard, seven Page Performance views, two
   funnels), and the real product seats that family in a panel between the
   sidebar and the content. Built 2026-09-30 for that page; it is the house's
   one sub-nav from here on, so the next product page with a family of views
   reaches for this rather than drawing a column of its own.

   What it is made of, and nothing else: the house NavItem for every row (the
   same row the sidebar uses, so a sub-row and a main row are one object), a
   group header that is a NavItem with a chevron in its tail, and the house
   IconButton to fold the rail to its icons. Rows inside a group indent by the
   width of an icon and its gap, so a group's labels line up under its name.

   FOLDED, the rail is 56px of icons: a plain row keeps its own, and a group
   folds to ITS icon, which unfolds the rail again on click, because the row
   you want is inside it. The fold is the caller's state when it wants to keep
   it across mounts (`collapsed` / `onCollapsedChange`); left alone it is the
   rail's own.

   TWO SLOTS AROUND THE ROWS (2026-10-14, for the portal's Funnels and
   Settings rails, which the live product draws this way): `top` sits under
   the header and over the rows (the Funnels rail's Build New Funnel), and
   `footer` is pinned under them (the Settings rail's help line, its status
   strip and Logout). Each takes a node, or a function of `collapsed` for a
   slot that has a folded form of its own; a plain node is simply not drawn
   while the rail is folded. A row's `tail` is the chip the sidebar's rows
   wear ("New", "Important").
   ========================================================================== */

export type PageNavItem = {
  id: string
  label: string
  icon?: IconName
  /** what rides the row's tail: a chip ("New", "Important", "Active") */
  tail?: React.ReactNode
  disabled?: boolean
}
export type PageNavGroup = {
  label: string
  icon: IconName
  items: PageNavItem[]
  /** start rolled up */
  defaultCollapsed?: boolean
}
export type PageNavEntry = PageNavItem | PageNavGroup

const isGroup = (e: PageNavEntry): e is PageNavGroup => "items" in e

/** the rail's two widths, so a host that lays out beside it can reserve them */
export const PAGE_NAV_W = 236
export const PAGE_NAV_RAIL_W = 56

export function PageNav({
  title,
  icon,
  entries,
  value,
  onValueChange,
  collapsed: collapsedProp,
  defaultCollapsed = false,
  onCollapsedChange,
  top,
  footer,
  className,
  ...props
}: Omit<React.ComponentProps<"nav">, "title" | "onChange"> & {
  /** the page this rail belongs to, in its header */
  title: string
  icon: IconName
  entries: PageNavEntry[]
  /** the selected row's id */
  value: string
  onValueChange: (id: string) => void
  collapsed?: boolean
  defaultCollapsed?: boolean
  onCollapsedChange?: (collapsed: boolean) => void
  /** under the header, over the rows (see the note above) */
  top?: React.ReactNode | ((collapsed: boolean) => React.ReactNode)
  /** pinned under the rows */
  footer?: React.ReactNode | ((collapsed: boolean) => React.ReactNode)
}) {
  const [own, setOwn] = React.useState(defaultCollapsed)
  const collapsed = collapsedProp ?? own
  const setCollapsed = (next: boolean) => {
    if (collapsedProp === undefined) setOwn(next)
    onCollapsedChange?.(next)
  }
  /* which groups are rolled up. A group that holds the selected row never
     starts rolled up: a rail that hides where you are is no rail. */
  const [closed, setClosed] = React.useState<Record<string, boolean>>(() =>
    Object.fromEntries(
      entries
        .filter(isGroup)
        .map((g) => [g.label, !!g.defaultCollapsed && !g.items.some((it) => it.id === value)])
    )
  )

  return (
    <nav
      data-slot="page-nav"
      data-collapsed={collapsed || undefined}
      aria-label={`${title} pages`}
      className={cn(
        /* no fill of its own (Bal, 2026-10-21): the rail wears the content
           area's background, whatever it is, so a page and its menu read as
           one surface with a hairline between them */
        "flex h-full shrink-0 flex-col border-r border-border bg-transparent transition-[width] duration-300 [transition-timing-function:var(--ease-emphasized)]",
        className
      )}
      style={{ width: collapsed ? PAGE_NAV_RAIL_W : PAGE_NAV_W }}
      {...props}
    >
      {/* the header: the page's glyph and name, and the fold. Folded, only the
          fold is left, centred, because the glyph would be a second icon
          saying the same thing the rows under it say. */}
      <div
        className={cn(
          "flex h-[56px] shrink-0 items-center gap-2 border-b border-border",
          collapsed ? "justify-center px-2" : "pr-2 pl-4"
        )}
      >
        {!collapsed && (
          <>
            <Icon name={icon} size={20} className="shrink-0 text-[var(--ctl-icon)]" />
            <span className="min-w-0 flex-1 truncate text-md leading-6 font-semibold text-foreground">{title}</span>
          </>
        )}
        <IconButton
          icon={collapsed ? "chevrons-right" : "chevrons-left"}
          motion={collapsed ? "arrow-right" : "arrow-left"}
          size={32}
          iconSize={18}
          aria-label={collapsed ? `Expand the ${title} navigation` : `Collapse the ${title} navigation`}
          aria-expanded={!collapsed}
          onClick={() => setCollapsed(!collapsed)}
        />
      </div>

      {slot(top, collapsed) && (
        <div data-slot="page-nav-top" className={cn("shrink-0", collapsed ? "px-2 pt-2" : "px-3 pt-3")}>
          {slot(top, collapsed)}
        </div>
      )}
      <div className={cn("min-h-0 flex-1 overflow-y-auto", collapsed ? "p-2" : "p-3")}>
        <NavList className={cn(collapsed && "items-center")}>
          {entries.map((e) => {
            if (!isGroup(e))
              return (
                <NavItem
                  key={e.id}
                  icon={e.icon ?? "layout-dashboard"}
                  collapsed={collapsed}
                  title={collapsed ? e.label : undefined}
                  current={value === e.id}
                  disabled={e.disabled}
                  tail={collapsed ? undefined : e.tail}
                  onClick={() => onValueChange(e.id)}
                >
                  {e.label}
                </NavItem>
              )
            const active = e.items.some((it) => it.id === value)
            if (collapsed)
              return (
                <NavItem
                  key={e.label}
                  icon={e.icon}
                  collapsed
                  title={e.label}
                  current={active}
                  onClick={() => setCollapsed(false)}
                >
                  {e.label}
                </NavItem>
              )
            const isClosed = !!closed[e.label]
            return (
              <div key={e.label} data-slot="page-nav-group" data-active={active || undefined}>
                {/* the group's name is a row like any other, in the ink of the
                    brand while one of its rows is the current one, so a rolled
                    up group still says "you are in here" */}
                <NavItem
                  icon={e.icon}
                  aria-expanded={!isClosed}
                  className={cn("font-semibold", active && "text-[var(--primary)] [&_.bp-navicon]:text-[var(--primary)]")}
                  onClick={() => setClosed((m) => ({ ...m, [e.label]: !isClosed }))}
                  tail={
                    <Icon
                      name="chevrons-down"
                      size={16}
                      className={cn(
                        "text-[var(--ctl-icon)] transition-transform duration-300 [transition-timing-function:var(--ease-emphasized)]",
                        isClosed && "-rotate-90"
                      )}
                    />
                  }
                >
                  {e.label}
                </NavItem>
                <div
                  className="grid transition-[grid-template-rows] duration-[380ms] [transition-timing-function:var(--ease-emphasized)]"
                  style={{ gridTemplateRows: isClosed ? "0fr" : "1fr" }}
                >
                  <div className="min-h-0 overflow-hidden">
                    {/* indented by the icon (18) and its gap (8): the labels
                        stand under the group's name, not under its glyph */}
                    <NavList className="pt-0.5 pb-1 pl-[26px]">
                      {e.items.map((it) => (
                        <NavItem
                          key={it.id}
                          icon={it.icon}
                          current={value === it.id}
                          disabled={it.disabled}
                          tail={it.tail}
                          onClick={() => onValueChange(it.id)}
                        >
                          {it.label}
                        </NavItem>
                      ))}
                    </NavList>
                  </div>
                </div>
              </div>
            )
          })}
        </NavList>
      </div>
      {slot(footer, collapsed) && (
        <div data-slot="page-nav-footer" className={cn("shrink-0 border-t border-border", collapsed ? "p-2" : "p-3")}>
          {slot(footer, collapsed)}
        </div>
      )}
    </nav>
  )
}

/** a slot's content for this fold: a function answers for itself, a plain
 *  node is drawn only while the rail is open */
function slot(s: React.ReactNode | ((collapsed: boolean) => React.ReactNode) | undefined, collapsed: boolean) {
  if (typeof s === "function") return s(collapsed)
  return collapsed ? null : s
}

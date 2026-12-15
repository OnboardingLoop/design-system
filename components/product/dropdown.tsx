"use client"

import * as React from "react"
import { Popover } from "@base-ui/react/popover"

import { cn } from "@/lib/utils"
import { Icon, type IconName } from "../base/icon"
import { buttonVariants } from "../base/button"
import { Checkbox } from "../base/checkbox"

// ============================================================
// THE ONE dropdown. A single Popover-based menu used everywhere a dropdown
// appears (kebabs, the clients filter, the modal access picker, chat Options).
// It always drops BELOW its trigger (align configurable), on ONE surface, with
// ONE row type whose slots vary by use:
//   • leading icon        (action rows — Rename / Archive …)
//   • leading checkbox     (multi-select rows — stay open on click)
//   • label + trailing      (a count, an icon, a kebab)
//   • an optional search field header (same radius as the rows)
// Every part shares the control-family globals via --ctl-* (radius 16, the light
// neutral hover, the light icon colour). Change a token once -> all dropdowns move.
// ============================================================

const DropdownCtx = React.createContext<{ close: () => void }>({ close: () => {} })

/** close the dropdown you are inside. A row that opens something ELSE has to
 *  shut this first: the popup is anchored to a trigger, and a trigger that goes
 *  away (a launcher morphing into a modal) leaves the panel floating with
 *  nothing to hold on to. */
export function useDropdownClose() {
  return React.useContext(DropdownCtx).close
}

/* Uncontrolled by default, CONTROLLED when the caller passes `open`. The launcher
   needs the controlled form (it has to shut a drop-up the moment its composer
   morphs away, or the panel is left anchored to a trigger that no longer exists),
   and the two forms have to share one `close`: routing the context's close through
   the internal setState only would make `useDropdownClose()` silently do nothing
   for a controlled caller — and that hook is how a row that OPENS something else
   gets the panel out of the way first. */
function Dropdown({ children, open: openProp, onOpenChange, ...props }: Popover.Root.Props) {
  const [internal, setInternal] = React.useState(false)
  const controlled = openProp !== undefined
  const open = controlled ? openProp : internal
  const setOpen = React.useCallback(
    (v: boolean, ...rest: unknown[]) => {
      if (!controlled) setInternal(v)
      ;(onOpenChange as ((o: boolean, ...r: unknown[]) => void) | undefined)?.(v, ...rest)
    },
    [controlled, onOpenChange]
  )
  return (
    <Popover.Root open={open} onOpenChange={setOpen as Popover.Root.Props["onOpenChange"]} {...props}>
      <DropdownCtx.Provider value={{ close: () => setOpen(false) }}>{children}</DropdownCtx.Provider>
    </Popover.Root>
  )
}

const DropdownTrigger = Popover.Trigger

function DropdownContent({
  className,
  children,
  search,
  align = "end",
  side = "bottom",
  sideOffset = 6,
  alignOffset,
  anchor,
  positionerClassName,
  ...props
}: Popover.Popup.Props &
  Pick<Popover.Positioner.Props, "align" | "side" | "sideOffset" | "alignOffset" | "anchor"> & {
    /** an optional search field rendered above the rows (e.g. DropdownSearch) */
    search?: React.ReactNode
    /** extra classes for the Positioner (e.g. a higher z when inside another fixed layer) */
    positionerClassName?: string
  }) {
  return (
    <Popover.Portal>
      <Popover.Positioner
        side={side}
        align={align}
        sideOffset={sideOffset}
        alignOffset={alignOffset}
        /* HANG IT OFF SOMETHING OTHER THAN THE TRIGGER. Default is the trigger,
           which is right for a kebab; the launcher's drop-up wants the CARD, or
           a panel opening "above" a button that sits 13px inside the card ends
           up overlapping the card's own top edge. Anchoring to the thing the
           panel belongs to needs no magic offsets and survives a padding change. */
        anchor={anchor}
        className={cn("z-[60] outline-none", positionerClassName)}
      >
        <Popover.Popup
          data-slot="dropdown-content"
          className={cn(
            // scroll-none: rows must fill the popup edge-to-edge — the global 8px
            // scrollbar gutter otherwise reads as extra right padding
            "scroll-none flex max-h-[360px] min-w-[200px] origin-[var(--transform-origin)] flex-col gap-0.5 overflow-y-auto rounded-[var(--ctl-radius)] [corner-shape:superellipse(1.5)] border border-border-strong bp-glass-menu p-1.5 text-popover-foreground shadow-card outline-none",
            "transition-[transform,opacity] data-[starting-style]:scale-[0.98] data-[starting-style]:opacity-0 data-[ending-style]:scale-[0.98] data-[ending-style]:opacity-0",
            className
          )}
          {...props}
        >
          {search}
          {children}
        </Popover.Popup>
      </Popover.Positioner>
    </Popover.Portal>
  )
}

// the ONE row: control-family metrics (16px squircle, light hover, 34px, 500),
// with a leading icon that tips-left+bounces on hover (bp-navicon), shared with nav.
const ROW =
  "group/di bp-navicon-host flex min-h-[var(--ctl-h)] w-full cursor-default items-center gap-2.5 rounded-[var(--ctl-radius)] [corner-shape:superellipse(1.5)] px-2.5 py-[7px] text-left text-sm font-medium text-foreground outline-none transition-colors select-none hover:bg-[var(--ctl-hover)] focus-visible:bg-[var(--ctl-hover)]"

/** an action row (leading icon + label + optional trailing); closes the menu on click */
function DropdownItem({
  className,
  icon,
  iconFilled,
  leading,
  danger,
  trailing,
  selected,
  mark = true,
  onClick,
  children,
  ...props
}: React.ComponentProps<"button"> & {
  icon?: IconName
  iconFilled?: boolean
  /** A ROW'S MARK THAT IS NOT A TABLER ICON (2026-10-13: the component kit's
   *  color swatches and agent faces): it stands in the icon's own 18px seat,
   *  so its label starts where every other row's does and a swatch row and an
   *  icon row read as one family. Bal: "they should be the same button ...
   *  this is exactly what the design system is supposed to do." */
  leading?: React.ReactNode
  danger?: boolean
  trailing?: React.ReactNode
  /** `false` keeps the selected row's GROUND (the fill and the stroke, below)
   *  and drops its glyph. For a menu that is exactly as wide as a narrow
   *  trigger and whose rows already carry a status pill (the [client] portal's
   *  nav switcher, 2026-10-07): the glyph's 24px were the difference between
   *  "Bramble Goods" and "Bra…", and the ground says "this one" on its own. */
  mark?: boolean
  /** this row is the CURRENT pick: it wears the house selected mark, the stroked
   *  circle-check in the brand colour. It is a prop rather than something each
   *  caller passes through `trailing` because callers were reaching for a bare
   *  tick glyph instead, which is a different mark from the circle-check every
   *  other "this one is chosen" in the system draws (Bal, 2026-08-27).
   *
   *  ★ AND THE ROW ITSELF IS MARKED (Bal, 2026-09-17): the light grey fill and
   *  the grey stroke <NavItem> already gives its current row — the same
   *  --ctl-selected / --ctl-outline pair, so "this is the one you are on" is
   *  drawn identically in a menu and in the rail. An 18px glyph at the far end
   *  of a row was carrying that on its own, and in a menu of similar rows it
   *  was too quiet to find. */
  selected?: boolean
}) {
  const { close } = React.useContext(DropdownCtx)
  return (
    <button
      type="button"
      data-slot="dropdown-item"
      onClick={(e) => {
        onClick?.(e)
        close()
      }}
      data-selected={selected || undefined}
      className={cn(
        ROW,
        "disabled:pointer-events-none disabled:opacity-45",
        // after the hover rule, so the row it is on does not lose its mark on hover
        "data-[selected]:bg-[var(--ctl-selected)] data-[selected]:shadow-[inset_0_0_0_1px_var(--ctl-outline)]",
        danger && "text-destructive hover:bg-[color-mix(in_oklab,var(--destructive)_10%,transparent)]",
        className
      )}
      {...props}
    >
      {icon && (
        <span
          className={cn(
            "flex size-[18px] shrink-0 place-items-center text-[var(--ctl-icon)] transition-colors group-hover/di:text-[var(--ctl-icon-on)]",
            danger && "text-destructive group-hover/di:text-destructive",
            iconFilled && "[&_svg]:fill-current"
          )}
        >
          <Icon name={icon} size={18} className="bp-navicon" />
        </span>
      )}
      {!icon && leading && (
        <span className="flex size-[18px] shrink-0 items-center justify-center [&>*]:shrink-0">{leading}</span>
      )}
      <span className="min-w-0 flex-1 truncate">{children}</span>
      {/* THE TAIL CARRIES BOTH (Bal, 2026-09-17). The check used to be the
          FALLBACK for `trailing`, so a row with anything else to say — a store
          row's plan chip and its status pill — silently lost its selected mark
          and the caller had to hand-roll the glyph back in. They are two
          different things: what the row says about itself, then whether it is
          the one you are on. */}
      {(trailing != null || (selected && mark)) && (
        <span className="ml-auto flex shrink-0 items-center gap-1.5">
          {trailing}
          {selected && mark && <Icon name="circle-check" size={18} className="text-primary" />}
        </span>
      )}
    </button>
  )
}

/** A ROW THAT OPENS A MENU BESIDE IT (Bal, 2026-10-13: the account menu's
 *  "About Us"): the one row, with a chevron pointing the way it opens, and a
 *  second panel of the same face out to its right on hover (or a click, or
 *  the keyboard). A row inside it that is picked shuts BOTH menus, so the
 *  rows inside are plain <DropdownItem>s. */
function DropdownSub({
  icon,
  leading,
  label,
  children,
  className,
  contentClassName,
  positionerClassName = "z-[61]",
}: {
  icon?: IconName
  /** the mark in the icon's seat when it is not a Tabler icon (see DropdownItem) */
  leading?: React.ReactNode
  label: React.ReactNode
  children: React.ReactNode
  className?: string
  /** the side panel's classes (its width) */
  contentClassName?: string
  /** the side panel's layer: a step over the menu's own (a menu that already
   *  sits over a fixed layer passes a higher one) */
  positionerClassName?: string
}) {
  const parent = React.useContext(DropdownCtx)
  const [open, setOpen] = React.useState(false)
  const close = React.useCallback(() => {
    setOpen(false)
    parent.close()
  }, [parent])
  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger
        openOnHover
        delay={60}
        closeDelay={160}
        data-slot="dropdown-sub"
        className={cn(ROW, "data-[popup-open]:bg-[var(--ctl-hover)]", className)}
      >
        {icon && (
          <span className="flex size-[18px] shrink-0 place-items-center text-[var(--ctl-icon)] transition-colors group-hover/di:text-[var(--ctl-icon-on)]">
            <Icon name={icon} size={18} className="bp-navicon" />
          </span>
        )}
        {!icon && leading && (
          <span className="flex size-[18px] shrink-0 items-center justify-center [&>*]:shrink-0">{leading}</span>
        )}
        <span className="min-w-0 flex-1 truncate">{label}</span>
        <Icon name="chevron-right" size={16} className="ml-auto shrink-0 text-[var(--ctl-icon)]" />
      </Popover.Trigger>
      <DropdownCtx.Provider value={{ close }}>
        {/* level with the row: the panel's top row sits on the trigger row,
            the 6px the panel pads above its first row taken back */}
        <DropdownContent side="right" align="start" sideOffset={10} alignOffset={-7} positionerClassName={positionerClassName} className={contentClassName}>
          {children}
        </DropdownContent>
      </DropdownCtx.Provider>
    </Popover.Root>
  )
}

/** a multi-select row (leading checkbox + label); STAYS OPEN, toggles on click */
function DropdownCheckItem({
  className,
  checked,
  onCheckedChange,
  children,
  ...props
}: Omit<React.ComponentProps<"button">, "onChange"> & {
  checked?: boolean
  onCheckedChange?: (checked: boolean) => void
}) {
  return (
    <button
      type="button"
      data-slot="dropdown-check"
      role="menuitemcheckbox"
      aria-checked={checked}
      onClick={() => onCheckedChange?.(!checked)}
      className={cn(ROW, "disabled:pointer-events-none disabled:opacity-45", className)}
      {...props}
    >
      <Checkbox checked={checked} aria-hidden tabIndex={-1} className="pointer-events-none" />
      <span className="min-w-0 flex-1 truncate">{children}</span>
    </button>
  )
}

/** a search field header — same radius as the rows / buttons */
function DropdownSearch({ className, ...props }: React.ComponentProps<"input">) {
  return (
    <div className="mb-1 flex items-center gap-2 rounded-[var(--ctl-radius)] [corner-shape:superellipse(1.5)] border border-border-strong px-3 py-2">
      <Icon name="search" size={16} className="shrink-0 text-muted-foreground" />
      <input
        className={cn(
          "min-w-0 flex-1 border-none bg-transparent text-sm text-foreground outline-none placeholder:text-[color-mix(in_oklab,var(--muted-foreground)_55%,transparent)]",
          className
        )}
        {...props}
      />
    </div>
  )
}

/** an empty-state row (e.g. "No matches") */
function DropdownEmpty({ children }: { children: React.ReactNode }) {
  return <div className="px-2.5 py-2 text-center text-sm text-muted-foreground">{children}</div>
}

/** A SWITCHER's trigger (2026-10-11, moved here from the [client] portal's
 *  store switcher so the map switcher wears the same control): the house
 *  control face, a glyph, the name, and a chevron that turns over. */
const SWITCHER_TRIGGER =
  "group/trigger bp-chev-host flex h-[38px] items-center gap-2 rounded-[var(--ctl-radius)] [corner-shape:superellipse(1.5)] border border-[var(--ctl-line)] bg-[linear-gradient(180deg,var(--ctl-face),var(--ctl-face-2))] px-3 text-base font-medium text-[var(--ctl-ink)] shadow-[0_1px_2px_rgba(10,13,18,0.05)] outline-none transition-colors hover:border-[var(--ctl-line-hover)] data-[popup-open]:border-primary data-[popup-open]:shadow-[0_0_0_3px_var(--accent-tint)]"

/** THE MENU'S CHEVRON, one for every trigger (Bal, 2026-10-11: "It should
 *  all be the same component"): 16px, quiet, it bobs down on hover while the
 *  menu is closed (kit.css .bp-chev, under a .bp-chev-host trigger) and turns
 *  over while it is open (under a group/trigger) */
function MenuChevron({ className }: { className?: string }) {
  return <Icon name="chevron-down" size={16} className={cn("bp-chev shrink-0 text-muted-foreground transition-transform duration-200 group-data-[popup-open]/trigger:rotate-180", className)} />
}

/** A BUTTON THAT OPENS A MENU: the house Button (its variant and size) as the
 *  trigger, with the one chevron after its words, on the same inset as the
 *  words before them, and the open ring every trigger wears. The canvas's
 *  "More from this step" and "About this map" are this. */
function MenuButton({
  variant = "secondary",
  size = "sm",
  className,
  children,
  ...props
}: React.ComponentProps<typeof DropdownTrigger> & { variant?: "secondary" | "tertiary" | "ghost"; size?: "sm" | "default" | "lg" }) {
  return (
    <DropdownTrigger
      className={cn(
        buttonVariants({ variant, size }),
        "group/trigger bp-chev-host gap-1.5 data-[popup-open]:border-primary data-[popup-open]:shadow-[0_0_0_3px_var(--accent-tint)]",
        className
      )}
      {...props}
    >
      {children}
      <MenuChevron />
    </DropdownTrigger>
  )
}

export {
  MenuButton,
  MenuChevron,
  SWITCHER_TRIGGER,
  Dropdown,
  DropdownTrigger,
  DropdownContent,
  DropdownItem,
  DropdownSub,
  DropdownCheckItem,
  DropdownSearch,
  DropdownEmpty,
}

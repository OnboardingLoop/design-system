"use client"

import * as React from "react"
import { Drawer as DrawerPrimitive } from "@base-ui/react/drawer"

import { cn } from "@/lib/utils"
import { IconButton } from "./icon-button"
import { Separator } from "./separator"

/* ============================================================================
   Drawer — the house SIDE PANEL: a surface that slides in from an edge over the
   app, for a detail view that is too big for a popover and too transient for a
   page. Built 2026-09-09 for the Analytics page's "Analyze" (the Figma "Helper"
   in the 5-day Activation Sprint file, node 3091:19604).

   Built on Base UI's Drawer, so it gets the things a hand-rolled panel always
   gets wrong for free: a focus trap, Escape, scroll lock, an outside-press
   dismiss, restore-focus on close, and a swipe-to-dismiss that follows the
   pointer. `swipeDirection` has to AGREE with `side` — Base UI defaults to
   "down", which on a right-hand drawer means dragging it downward off the
   screen — so `side` sets both, and a caller never picks them separately.

   Anatomy, and it is the same three rows every time:

     DrawerHeader   72px, hairline under. What you are looking at on the left,
                    the controls that qualify it and the close on the right.
     DrawerBody     the scrolling middle, on the canvas grey so cards read as
                    raised out of it.
     DrawerFooter   72px, hairline over. The one act that closes the panel,
                    right-aligned.

   The panel is a SURFACE, not a card: square to the pane edges it meets, and
   squircled only on the two corners that face into the app.
   ========================================================================== */

type Side = "right" | "left" | "bottom"

const SIDE = {
  right: {
    pos: "inset-y-0 right-0",
    edge: "border-l",
    round: "rounded-l-[var(--radius-card)]",
    anim: "data-[starting-style]:translate-x-full data-[ending-style]:translate-x-full",
    swipe: "right",
  },
  left: {
    pos: "inset-y-0 left-0",
    edge: "border-r",
    round: "rounded-r-[var(--radius-card)]",
    anim: "data-[starting-style]:-translate-x-full data-[ending-style]:-translate-x-full",
    swipe: "left",
  },
  bottom: {
    pos: "inset-x-0 bottom-0",
    edge: "border-t",
    round: "rounded-t-[var(--radius-card)]",
    anim: "data-[starting-style]:translate-y-full data-[ending-style]:translate-y-full",
    swipe: "down",
  },
} as const

export function Drawer({
  open,
  onOpenChange,
  side = "right",
  children,
}: {
  open?: boolean
  onOpenChange?: (open: boolean) => void
  side?: Side
  children: React.ReactNode
}) {
  return (
    <DrawerPrimitive.Root
      open={open}
      onOpenChange={(o) => onOpenChange?.(o)}
      // the swipe has to follow the edge the panel is docked to, or the gesture
      // that dismisses it drags it in a direction it cannot go
      swipeDirection={SIDE[side].swipe}
    >
      {children}
    </DrawerPrimitive.Root>
  )
}

export const DrawerTrigger = DrawerPrimitive.Trigger
export const DrawerClose = DrawerPrimitive.Close

/* the panel's own dress, said once: the Popup below wears it, and so does a
   <DrawerSurface> drawn inside a composition without a dialog behind it */
const panelClass = (side: Side) =>
  cn(
    "flex h-full w-full flex-col overflow-hidden bg-surface text-foreground outline-none",
    "border-border [corner-shape:superellipse(1.5)] shadow-[0_24px_64px_-12px_rgba(10,13,18,0.24)]",
    SIDE[side].edge,
    SIDE[side].round
  )

/** ★ THE PANEL WITHOUT THE DIALOG (2026-09-13). The same surface, edge and
 *  corners as <DrawerPanel>, as a plain element: for a drawer that is PART OF A
 *  PICTURE ([client].com/product plays the Analyze drawer as a loop inside its
 *  section) rather than an app's modal errand. No portal, no backdrop, no focus
 *  trap, no scroll lock; the host positions it and moves it. Its rows are the
 *  usual <DrawerHeader> (with `onClose`), <DrawerBody> and <DrawerFooter>. */
export function DrawerSurface({
  side = "right",
  className,
  ...props
}: { side?: Side } & React.ComponentProps<"div">) {
  return <div data-slot="drawer-panel" className={cn(panelClass(side), className)} {...props} />
}

export function DrawerPanel({
  side = "right",
  /** the panel's long dimension. A number is px; a string is used verbatim. */
  size = 960,
  className,
  children,
  ...props
}: {
  side?: Side
  size?: number | string
  className?: string
  children: React.ReactNode
} & Omit<React.ComponentProps<"div">, "size">) {
  const s = SIDE[side]
  const measure = typeof size === "number" ? `min(${size}px, calc(100% - 56px))` : size
  return (
    <DrawerPrimitive.Portal>
      {/* the scrim: enough to sit the panel forward without hiding the app it
          came out of — this is a detail view, not a modal errand */}
      <DrawerPrimitive.Backdrop
        className={cn(
          "fixed inset-0 z-[120] bg-[color-mix(in_srgb,var(--foreground)_28%,transparent)]",
          "transition-opacity duration-[280ms] [transition-timing-function:var(--ease-emphasized)]",
          "data-[starting-style]:opacity-0 data-[ending-style]:opacity-0"
        )}
      />
      {/* ★ THE VIEWPORT IS NOT OPTIONAL. Base UI warns (and then silently
          disables swipe handling and touch scroll locking) if the Popup is not
          inside one — the two behaviours this component exists to inherit. It is
          the positioning box, so it takes the edge; the Popup sizes itself in it. */}
      {/* the viewport's measure EASES (2026-10-14): a panel that grows a second
          column when something inside it is picked (the Filters drawer) changes
          `size` while open, and the edge glides out rather than jumping */}
      <DrawerPrimitive.Viewport
        className={cn("fixed z-[121] flex transition-[width,height] duration-[320ms] [transition-timing-function:var(--ease-emphasized)]", s.pos)}
        style={side === "bottom" ? { height: measure } : { width: measure }}
      >
      <DrawerPrimitive.Popup
        data-slot="drawer-panel"
        className={cn(
          panelClass(side),
          // Base UI drives the swipe with its own transform; the open / closed
          // states are ours, and they only ever set the ONE axis the panel moves
          // on, so the two never fight over the same property
          "transition-transform duration-[320ms] [transition-timing-function:var(--ease-emphasized)]",
          /* ★ WRITTEN OUT, NOT INTERPOLATED. Tailwind scans source text for
             class names, so a variant built from a template string is never
             generated and the panel simply appears without sliding. */
          s.anim,
          className
        )}
        {...props}
      >
        {children}
      </DrawerPrimitive.Popup>
      </DrawerPrimitive.Viewport>
    </DrawerPrimitive.Portal>
  )
}

/** 72px, hairline under. `title` on the left with whatever glyph and info sit
 *  beside it; `actions` on the right, then the close. */
export function DrawerHeader({
  title,
  actions,
  onClose,
  className,
  children,
}: {
  title?: React.ReactNode
  actions?: React.ReactNode
  /** omit to use Base UI's own Close, which is what a keyboard expects */
  onClose?: () => void
  className?: string
  children?: React.ReactNode
}) {
  return (
    <div
      data-slot="drawer-header"
      className={cn("@container flex h-[72px] shrink-0 items-center gap-3 border-b border-border px-6 @min-[720px]:px-8", className)}
    >
      {children ?? <div className="flex min-w-0 flex-1 items-center gap-2">{title}</div>}
      {actions && <div className="flex shrink-0 items-center gap-2.5">{actions}</div>}
      <Separator orientation="vertical" className="h-6 shrink-0" />
      {onClose ? (
        <IconButton icon="x" size={34} motion="rotate" aria-label="Close" onClick={onClose} />
      ) : (
        <DrawerClose
          render={<IconButton icon="x" size={34} motion="rotate" aria-label="Close" />}
        />
      )}
    </div>
  )
}

/** the scrolling middle, on the canvas grey */
export function DrawerBody({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="drawer-body"
      className={cn("@container min-h-0 flex-1 overflow-y-auto bg-background p-6 @min-[720px]:p-8", className)}
      {...props}
    />
  )
}

/** 72px, hairline over. The one act that closes the panel. */
export function DrawerFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="drawer-footer"
      className={cn(
        "@container flex h-[72px] shrink-0 items-center justify-end gap-2 border-t border-border bg-surface px-6 @min-[720px]:px-8",
        className
      )}
      {...props}
    />
  )
}

export const DrawerTitle = DrawerPrimitive.Title
export const DrawerDescription = DrawerPrimitive.Description

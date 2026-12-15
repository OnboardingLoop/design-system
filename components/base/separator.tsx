"use client"

import { Separator as SeparatorPrimitive } from "@base-ui/react/separator"

import { cn } from "@/lib/utils"

// The `--border` token is now the kit's translucent .08 hairline. `strong`
// switches to the crisp .14 edge for control/panel dividers.
//
// ★ THE ATTRIBUTE IS `data-orientation`, NOT `data-horizontal` (found 2026-09-07,
// measured at 0px). Base UI's Separator emits `data-orientation="horizontal" |
// "vertical"`; it never sets `data-horizontal` / `data-vertical`. Those variants
// therefore matched NOTHING, which left the divider with no height and no
// width: a component that had been rendering as literally nothing everywhere,
// including its own styleguide showcase.
//
// This is the THIRD sighting of the same mistake in this codebase: the segmented
// control's active tab was keyed on `data-selected` when Base UI Tabs emits
// `data-active`, and select.tsx carries a note about the pair. When styling a
// Base UI part off a data attribute, read the attribute off the rendered DOM
// first; do not infer it from the prop name.
function Separator({
  className,
  orientation = "horizontal",
  strong = false,
  ...props
}: SeparatorPrimitive.Props & { strong?: boolean }) {
  return (
    <SeparatorPrimitive
      data-slot="separator"
      orientation={orientation}
      className={cn(
        "shrink-0",
        "data-[orientation=horizontal]:h-px data-[orientation=horizontal]:w-full",
        "data-[orientation=vertical]:w-px data-[orientation=vertical]:self-stretch",
        strong ? "bg-border-strong" : "bg-border",
        className
      )}
      {...props}
    />
  )
}

export { Separator }

"use client"

import * as React from "react"
import { Switch as SwitchPrimitive } from "@base-ui/react/switch"

import { cn } from "@/lib/utils"

// A pill toggle: a 44×24 track that fills to the accent when on, with a thumb that
// slides across on an ease-back curve. The thumb sits the SAME 2px inside
// the border on every side: the track is 42×22 inside its 1px border and the thumb
// is 18px, so it rests at 2px when off and at 22px when on (it rested at 3px when
// off until 2026-11-12, a pixel further from the left than from the top). Built on Base UI Switch so it keeps real
// switch semantics (role, keyboard, a hidden input for forms). Theme-adaptive via
// the control tokens; disabled dims it and drops the pointer.
//
// Use it for a single on/off setting (a notification channel, active / inactive).
// For "pick one of N" use SegmentedControl; for a multi-select row use Checkbox.
function Switch({ className, ...props }: SwitchPrimitive.Root.Props) {
  return (
    <SwitchPrimitive.Root
      data-slot="switch"
      className={cn(
        "relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full [corner-shape:round] border p-0 outline-none transition-colors",
        "border-border-strong bg-fill",
        "data-[checked]:border-primary data-[checked]:bg-primary",
        "focus-visible:shadow-[0_0_0_3px_var(--accent-tint)]",
        "disabled:pointer-events-none disabled:opacity-40",
        className
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb
        className={cn(
          "block size-[18px] translate-x-[2px] rounded-full [corner-shape:round] bg-card shadow-sm",
          "transition-transform duration-200 [transition-timing-function:var(--ease-back)]",
          "data-[checked]:translate-x-[22px]"
        )}
      />
    </SwitchPrimitive.Root>
  )
}

export { Switch }

"use client"

import * as React from "react"
import { Tabs } from "@base-ui/react/tabs"

import { cn } from "@/lib/utils"
import { Icon, ICON, type IconName } from "./icon"

// ============================================================================
// SegmentedControl — THE tab button group, and there is one of it: a
// control-family track holding N segments, exactly one active, with the
// selection sliding between them. Icon-only or icon + label.
//
// ★ THE SELECTED SEGMENT WEARS THE SECONDARY BUTTON (Bal, 2026-09-08: "use the
// website version and consolidate them across both product and the website").
// It used to wear an accent tint under a primary ring, which is the product's
// selected-state language and reads as an ALERT rather than as a switch; the
// marketing layer had already restyled it into a raised --ctl-face gradient with
// a --ctl-line edge and a 1px shadow, and that treatment is now the component's
// own. The web layer's `.ol-tabs` no longer restyles anything — <TabGroup> is a
// name and a styling hook over this control, and the two surfaces cannot drift
// because there is only one of them.
//
// Built on Base UI Tabs (List + Tab + Indicator) so it gets real tablist
// semantics, roving focus, and arrow-key navigation for free; the Indicator
// exposes per-tab CSS vars (--active-tab-left/top/width/height) that position
// the thumb.
//
// Use it for a small "pick one" toggle (a setting, or a view/size switch). For
// an agent's 2-3 lettered options with reveal checks, use `Choices`; for a
// value dropdown, use `Select`.
// ============================================================================

export type SegmentedOption = {
  value: string
  /** visible label; omit for an icon-only segment */
  label?: React.ReactNode
  icon?: IconName
  /** tooltip + accessible name, required when the segment is icon-only */
  title?: string
  disabled?: boolean
}

/* ★★ A SEGMENT IS A BUTTON, SO IT IS A BUTTON'S HEIGHT (Bal, 2026-09-09: "make
   the tab button group buttons the same size as the other buttons… the
   container outside of it can be bigger"). The tab heights below are Button's
   own — 32 / 34 / 48 — and the TRACK is then whatever that plus its padding
   comes to (38 / 44 / 58). It used to be the other way round: the track was
   sized to sit level with a button and the segments inside it came out 6px
   short, which read as a smaller control wearing a button's clothes.

   Type and glyph ride along off the same step of the icon scale the matching
   Button uses, so a segment and a button side by side are the same object.

   Each step is named for the BUTTON HEIGHT IT MATCHES, and `lg`'s 42px is not a
   typo: the sign-up card's CTA is 42, not the Button `lg` 48, and that pairing
   is the whole reason that step exists (Bal, 2026-09-08 — "a switch leading a
   form should not read smaller than the CTA"). Take a segment height from the
   control it will stand beside, never from the name. */
const SIZES = {
  /** segments at 32px — beside a Button `sm` */
  sm: { pad: "p-0.5", tab: "h-[var(--ctl-h-sm)] gap-1.5 px-3 text-sm", icon: ICON.base },
  /** segments at 34px — beside a default Button, a date trigger, an input */
  default: { pad: "p-1", tab: "h-[var(--ctl-h)] gap-2 px-4 text-base", icon: ICON.md },
  /** segments at 42px — beside the sign-up card's 42px CTA */
  lg: { pad: "p-1", tab: "h-[var(--ctl-h-lg)] gap-2 px-4 text-base", icon: ICON.lg },
} as const

export function SegmentedControl({
  options,
  value,
  defaultValue,
  onValueChange,
  ariaLabel,
  size = "default",
  fill,
  className,
}: {
  options: SegmentedOption[]
  /** controlled selection (the segment's value) */
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  /** accessible name for the group (a tablist needs a label) */
  ariaLabel: string
  size?: "sm" | "default" | "lg"
  /** stretch to the container and split it evenly, instead of shrink-wrapping
   *  the labels. For a switch that leads a card or a panel rather than sitting
   *  in a toolbar: it was the marketing layer's `.ol-tabs--fill` first (see
   *  components/web/TabGroup.tsx), and a second caller wanting the same shape is
   *  what promotes it into the control itself. */
  fill?: boolean
  className?: string
}) {
  const s = SIZES[size]
  return (
    <Tabs.Root
      value={value}
      defaultValue={defaultValue}
      onValueChange={(v) => v != null && onValueChange?.(String(v))}
      className={cn(fill ? "flex w-full" : "inline-block", className)}
    >
      <Tabs.List
        aria-label={ariaLabel}
        // segmented controls activate on arrow-key focus (automatic activation),
        // so keyboard users change the value with the arrows, not a second Enter
        activateOnFocus
        className={cn(
          // the track takes the CONTROL family's radius, the same one the Button
          // computes, so a group and a button beside it share a corner
          "relative inline-flex items-center gap-0.5 rounded-[var(--ctl-radius)] [corner-shape:superellipse(1.5)] border border-[var(--ctl-line)] bg-[var(--ctl-face)]",
          fill && "flex w-full",
          s.pad
        )}
      >
        {/* THE SLIDING THUMB IS THE SECONDARY BUTTON'S FACE — the raised
            --ctl-face gradient, a --ctl-line edge, a 1px shadow — positioned by
            Base UI's per-tab CSS vars. Width is 0 until the active tab is
            measured, so there is no mispositioned flash. */}
        <Tabs.Indicator
          className={cn(
            "absolute top-[var(--active-tab-top)] left-[var(--active-tab-left)] h-[var(--active-tab-height)] w-[var(--active-tab-width)] rounded-[var(--ctl-radius)] [corner-shape:superellipse(1.5)]",
            "border border-[var(--ctl-line)] bg-[linear-gradient(180deg,var(--ctl-face),var(--ctl-face-2))] shadow-[0_1px_2px_rgba(10,13,18,0.05)]",
            "transition-[left,top,width,height] duration-200 [transition-timing-function:var(--ease-emphasized)]"
          )}
        />
        {options.map((opt) => (
          <Tabs.Tab
            key={opt.value}
            value={opt.value}
            disabled={opt.disabled}
            aria-label={opt.title}
            title={opt.title}
            className={cn(
              "relative z-[1] inline-flex cursor-pointer items-center justify-center rounded-[var(--ctl-radius)] [corner-shape:superellipse(1.5)] font-semibold whitespace-nowrap outline-none transition-colors",
              fill ? "min-w-0 flex-1" : "shrink-0",
              s.tab,
              // `data-[active]`, NOT `data-[selected]`: Base UI Tabs marks the active
              // tab with data-active (+ aria-selected) and never sets data-selected, so
              // this variant matched nothing and the ACTIVE tab kept the muted colour —
              // invisible once it sat on the raised thumb. Verified against the package:
              // @base-ui/react/tabs emits only data-active, while Select DOES emit
              // data-selected, which is why the same variant is correct in select.tsx.
              "text-muted-foreground hover:text-foreground data-[active]:text-[var(--ctl-ink)]",
              // A SEGMENT NOT CHOSEN FILLS LIGHTLY ON HOVER (Bal, 2026-10-15: "the
              // same color that we use in the nav items as a hover"), the nav row's
              // own --ctl-hover; the active segment sits on the thumb and keeps it
              "hover:bg-[var(--ctl-hover)] data-[active]:hover:bg-transparent",
              "focus-visible:shadow-[0_0_0_3px_var(--accent-tint)]",
              "disabled:pointer-events-none disabled:opacity-45"
            )}
          >
            {opt.icon && <Icon name={opt.icon} size={s.icon} />}
            {opt.label}
          </Tabs.Tab>
        ))}
      </Tabs.List>
    </Tabs.Root>
  )
}

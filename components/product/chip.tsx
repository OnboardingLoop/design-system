import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"
import { Icon, type IconName } from "../base/icon"

// Ported from the starter layout (.chip / .chip--new / .chip--warn): a small
// count pill. Neutral = off-white with a light-grey outline; `new` = green
// (success token), `warn` = amber (warning). Theme-adaptive via the status
// tokens. A true round pill, never squircled.
//
// TWO BOXES, the same two the status pill has (StatusBadge below), so a chip
// and a status pill in one column are the same object: `sm` is the count
// pill's own 18px box on 11px type (the default, every count so far), `md`
// the 22px box on 12px type (the system's "Start here" tail on the Welcome
// row, Bal, 2026-10-06: "the badge itself looks a little small").
//
// ★ ON A NAV ROW'S TAIL THE CONTENT PICKS THE BOX (Bal, 2026-10-13): a NUMBER
// wears `sm`, the count pill; a WORD wears `md`. The All Maps count stood in
// the md box beside sm group counts, and read as a different thing.
//
// ★ THE LINE-HEIGHT IS THE BOX'S OWN HEIGHT (2026-10-13). `leading-none` in the
// base string was dropped by tailwind-merge the moment a size set `text-xs`
// (a size utility carries a line-height), so a chip took its row's line
// height: 15.4 in a section head, 20 in a step row, and the digit sat at a
// different height in each. Set with the size, after the type, it stays.
const chipVariants = cva(
  "inline-flex items-center justify-center rounded-full [corner-shape:round] border leading-none font-semibold",
  {
    variants: {
      variant: {
        neutral: "border-border bg-surface text-text-muted dark:border-white/12 dark:bg-white/5 dark:text-muted-foreground",
        new: "bg-[var(--success-tint)] text-[color-mix(in_srgb,var(--success)_72%,#000)] border-[color-mix(in_srgb,var(--success)_40%,#fff)]",
        warn: "bg-[var(--warning-tint)] text-[color-mix(in_srgb,var(--warning)_68%,#000)] border-[color-mix(in_srgb,var(--warning)_42%,#fff)]",
      },
      size: {
        sm: "h-[18px] min-w-[18px] px-1.5 text-[11px] leading-[18px]",
        md: "h-[22px] min-w-[22px] px-2 text-xs leading-[22px]",
      },
    },
    defaultVariants: { variant: "neutral", size: "sm" },
  }
)

function Chip({ className, variant, size, ...props }: React.ComponentProps<"span"> & VariantProps<typeof chipVariants>) {
  return <span data-slot="chip" className={cn(chipVariants({ variant, size }), className)} {...props} />
}

// The status pill (.badge): a filled dot + label, green by default (success).
// `icon` swaps the dot for a Tabler glyph in the same tone (a completed step
// wears the circle-check); `dot={false}` drops the mark altogether (a quiet
// tinted label, e.g. a nav row's "Connected").
//
// `size="sm"` is the CHIP's own box (18px, 11px type) in a tone — for the places
// a toned pill stands beside neutral <Chip>s and has to be the same object:
// a nav row whose tail flips between "Start here" and "Inactive", a dropdown row
// carrying a plan chip and a status pill (Bal, 2026-09-17). Two pill heights in
// one column reads as two different kinds of thing.
//
// `pulse` makes the dot a LIVE pip: a halo breathes out of it (kit.css .bp-pip).
// `true` runs the CSS loop; a `{ scale, alpha }` object hands the halo's current
// state to the caller, for a renderer that draws one frame at a time (the video
// engine), where a CSS animation would run on the wall clock instead of the
// frame. Added 2026-09-21 for the [client] film's "agent is live" state.
function StatusBadge({
  className,
  tone = "success",
  icon,
  dot = true,
  size = "md",
  pulse,
  children,
  ...props
}: React.ComponentProps<"span"> & {
  tone?: "success" | "warning" | "info" | "destructive"
  icon?: IconName
  dot?: boolean
  size?: "sm" | "md"
  pulse?: boolean | { scale: number; alpha: number }
}) {
  const token = tone === "destructive" ? "destructive" : tone
  const sm = size === "sm"
  return (
    <span
      data-slot="status-badge"
      data-size={size}
      className={cn(
        "inline-flex items-center rounded-full [corner-shape:round] border leading-none font-semibold",
        // the CHIP's metrics exactly, so the two sit on one baseline
        sm ? "h-[18px] gap-1 px-1.5 text-[11px] leading-[18px]" : "h-[22px] gap-1.5 px-2 text-xs leading-[22px]",
        className
      )}
      style={{
        background: `var(--${token}-tint)`,
        color: `color-mix(in srgb, var(--${token}) 72%, #000)`,
        borderColor: `color-mix(in srgb, var(--${token}) 40%, #fff)`,
      }}
      {...props}
    >
      {icon ? (
        <Icon name={icon} size={sm ? 12 : 14} className="shrink-0" style={{ color: `var(--${token})` }} />
      ) : dot && pulse ? (
        <span
          className={cn("bp-pip shrink-0", sm ? "size-1" : "size-1.5")}
          data-pulse={typeof pulse === "object" ? "driven" : "auto"}
          style={{
            color: `var(--${token})`,
            ...(typeof pulse === "object"
              ? ({ "--pip-scale": pulse.scale, "--pip-alpha": pulse.alpha } as React.CSSProperties)
              : {}),
          }}
        >
          <span className="bp-pip__halo" aria-hidden="true" />
          <span className="bp-pip__dot" />
        </span>
      ) : dot ? (
        <span
          className={cn("shrink-0 rounded-full [corner-shape:round]", sm ? "size-1" : "size-1.5")}
          style={{ background: `var(--${token})` }}
        />
      ) : null}
      {children}
    </span>
  )
}

export { Chip, StatusBadge, chipVariants }

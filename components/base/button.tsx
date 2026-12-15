import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"
import { Icon, ICON, type IconName } from "./icon"

// Ported to match the Blueprint kit's .bp-btn (kit/button.css):
// 34px / 14px-500 / 16px squircle, gradient + shadow tiers, 3px accent focus.
const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center gap-2 rounded-lg border border-transparent leading-none font-medium whitespace-nowrap transition-all outline-none select-none focus-visible:shadow-[0_0_0_3px_color-mix(in_srgb,var(--primary)_32%,transparent)] disabled:pointer-events-none disabled:opacity-45 aria-invalid:border-destructive aria-invalid:shadow-[0_0_0_3px_color-mix(in_srgb,var(--destructive)_25%,transparent)] [&_svg]:pointer-events-none [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        // primary: accent gradient (lighter top, darker bottom) + border + control shadow
        primary:
          "border-primary text-primary-foreground shadow-control bg-[linear-gradient(180deg,color-mix(in_srgb,var(--primary)_90%,white),color-mix(in_srgb,var(--primary)_90%,black))] hover:bg-[linear-gradient(180deg,var(--primary),color-mix(in_srgb,var(--primary)_82%,black))] active:translate-y-[0.5px] active:shadow-[0_1px_2px_rgba(10,13,18,0.12)] active:bg-[linear-gradient(180deg,color-mix(in_srgb,var(--primary)_84%,black),color-mix(in_srgb,var(--primary)_72%,black))]",
        // secondary: whisper control-face gradient + edge + tiny lift. The face
        // is a TOKEN, not a literal: it inverts with the color scheme, so in dark
        // mode this reads as a raised dark control rather than a white slab that
        // out-shouts the primary button.
        secondary:
          "text-[var(--ctl-ink)] border-[var(--ctl-line)] shadow-[0_1px_2px_rgba(10,13,18,0.05)] bg-[linear-gradient(180deg,var(--ctl-face),var(--ctl-face-2))] hover:border-[var(--ctl-line-hover)] hover:bg-[linear-gradient(180deg,var(--ctl-face),var(--ctl-face-hover))] active:translate-y-[0.5px] active:bg-[linear-gradient(180deg,var(--ctl-face-2),var(--ctl-face-press))]",
        // tertiary: flat gray outline, quiet hover fill
        tertiary:
          "text-[var(--ctl-ink-quiet)] border-[var(--ctl-outline)] hover:border-[var(--ctl-outline-hover)] hover:bg-[var(--ctl-wash)] active:translate-y-[0.5px] active:bg-[var(--ctl-wash-strong)]",
        // ghost: no outline until hover
        ghost:
          "text-[var(--ctl-ink-quiet)] hover:border-[var(--ctl-outline)] active:translate-y-[0.5px] active:border-[var(--ctl-outline)] active:bg-[var(--ctl-wash)]",
        // destructive: functional red, tinted fill
        destructive:
          "text-destructive bg-[color-mix(in_oklab,var(--destructive)_12%,transparent)] hover:bg-[color-mix(in_oklab,var(--destructive)_18%,transparent)] active:translate-y-[0.5px]",
        // nav: quiet, full-width left-aligned sidebar/menu row (soft fill hover, accent-tint active)
        nav: "w-full min-h-8 justify-start gap-2 rounded-sm px-2.5 py-[7px] text-sm font-medium text-foreground hover:bg-[color-mix(in_oklab,currentColor_8%,transparent)] active:bg-[color-mix(in_oklab,currentColor_12%,transparent)] data-[current=true]:bg-accent-tint data-[current=true]:font-semibold data-[current=true]:text-foreground",
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        default: "h-[var(--ctl-h)] px-4 text-base [&_svg:not([class*='size-'])]:size-[18px]",
        sm: "h-[var(--ctl-h-sm)] px-3 text-sm [&_svg:not([class*='size-'])]:size-4",
        // xs: a row's own small action (Add File on a section's head, 2026-10-14):
        // 22px tall, 11px text, a 14px glyph; smaller than the label beside it
        xs: "h-[22px] rounded-md px-2 text-[11px] [&_svg:not([class*='size-'])]:size-3.5",
        // lg: 48px tall so the 24px control radius (--radius-lg) shows in FULL —
        // 34px controls clamp it to ~17px, this one is the only place it reads at
        // its true value. Roomier padding + 16px text keep it proportional.
        lg: "h-12 px-5 text-md [&_svg:not([class*='size-'])]:size-6",
        icon: "h-[var(--ctl-h)] w-[var(--ctl-h)] px-0 [&_svg:not([class*='size-'])]:size-[18px]",
        "icon-sm": "h-[var(--ctl-h-sm)] w-[var(--ctl-h-sm)] px-0 [&_svg:not([class*='size-'])]:size-4",
        "icon-lg": "h-12 w-12 px-0 [&_svg:not([class*='size-'])]:size-6",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "default",
    },
  }
)

type ButtonProps = ButtonPrimitive.Props &
  VariantProps<typeof buttonVariants> & {
    /** Icon that stays collapsed until hover, then slides in + draws itself.
     *  Bal's "primary hover icon". Which SIDE it lands on is decided by the
     *  variant — see ICON_SIDE below — so this is all a caller passes. */
    revealIcon?: IconName
    /** ESCAPE HATCH. Leave it unset: the side is the variant's, and overriding
     *  it is how a screen ends up with icons on both sides of the same row. */
    revealIconSide?: "leading" | "trailing"
    /** THE BUTTON HAS NO LABEL, so the reveal icon is not a flourish, it is the
     *  button: it sits open and drawn at rest rather than waiting for a hover
     *  that may never come (Bal, 2026-08-31 — the standing rule for every button
     *  with a hover icon). Set it whenever the words are dropped, including when
     *  a stylesheet drops them for room at a breakpoint. See `.bp-reveal-only`
     *  in kit.css. */
    revealIconOnly?: boolean
    /** Turn an icon-only button into one that grows this label on hover (Send). */
    revealLabel?: string
  }

/* ============================================================================
   ★★ WHICH SIDE THE ICON GOES ON IS THE VARIANT'S DECISION (Bal, 2026-09-09):

       primary   → icon on the RIGHT
       every other variant (secondary, tertiary, ghost, destructive, nav, link)
                 → icon on the LEFT

   Read it as: a PRIMARY button carries you forward, so its glyph points out of
   the sentence and away — it trails the words. Everything else is a tool you
   pick up, so its glyph leads: you see what the button DOES before you read what
   it is called. Mixed sides in one row is the thing this prevents, and a row of
   buttons is where it always went wrong.

   This is the DEFAULT, not a suggestion: callers pass `revealIcon` and nothing
   else, and a hand-placed icon inside `children` follows the same rule by hand.
   ========================================================================== */
export const ICON_SIDE = (variant: ButtonProps["variant"]): "leading" | "trailing" =>
  variant === "primary" || variant == null ? "trailing" : "leading"

/* ★ THE ONE SANCTIONED EXCEPTION: SEND (Bal, 2026-09-18: "I know we have a rule
   where the secondary CTA icon is on the left, but for the send button, I think
   in this particular case the icon should be on the right").

   A Send button is secondary, so the rule above would lead with the plane and
   grow "Send" out to its right. But it sits at the far end of a text field,
   pinned to the right edge of its row, so it can only grow LEFTWARD: with the
   plane leading, the plane slid away from the cursor by the label's width the
   moment you hovered it. Trailing, the plane stays put under the pointer and the
   word grows back toward what you typed. Every composer's Send passes this to
   `revealIconSide` (the launcher, the chat panel, the demo composer), so the
   exception is named once rather than typed three times. */
export const SEND_ICON_SIDE = "trailing" as const

function Button({
  className,
  variant = "primary",
  size = "default",
  revealIcon,
  revealIconSide,
  revealIconOnly,
  revealLabel,
  children,
  ...props
}: ButtonProps) {
  const iconSide = revealIconSide ?? ICON_SIDE(variant)
  /* ONE STEP OFF THE SCALE PER BUTTON SIZE (icon.tsx), and it has to agree with
     the `[&_svg]:size-*` class in the variant above — the class wins in the
     cascade, so a mismatch here shows up as an icon that is a different size
     from the one this number asked for. 34px control -> ICON.md, and the
     stroke comes with it. */
  const iconSize = size === "xs" ? ICON.sm : size === "sm" || size === "icon-sm" ? ICON.base : size === "lg" || size === "icon-lg" ? ICON.xl : ICON.md

  // reveal-label: icon-only button (children = the icon) that grows a label
  if (revealLabel) {
    // the label grows on the side the icon ISN'T, so this button obeys the same
    // rule as every other one: primary keeps its glyph right, the rest left
    const lead = iconSide === "leading"
    return (
      <ButtonPrimitive
        data-slot="button"
      data-variant={variant}
        className={cn(buttonVariants({ variant, size, className }), "bp-reveal-label", lead && "bp-reveal-label--lead")}
        {...props}
      >
        {lead && children}
        <span className="bp-reveal-label__txt">{revealLabel}</span>
        {!lead && children}
      </ButtonPrimitive>
    )
  }

  // reveal-icon: label + a trailing/leading icon that draws in on hover
  if (revealIcon) {
    const slot = (
      <span
        className={cn(
          "bp-reveal-slot",
          iconSide === "leading" ? "bp-reveal-slot--lead" : "bp-reveal-slot--trail",
          size === "xs" && "bp-reveal-slot--xs",
          (size === "sm" || size === "icon-sm") && "bp-reveal-slot--sm",
          (size === "lg" || size === "icon-lg") && "bp-reveal-slot--lg"
        )}
      >
        <Icon name={revealIcon} size={iconSize} className="bp-reveal-ico" />
      </span>
    )
    return (
      <ButtonPrimitive
        data-slot="button"
      data-variant={variant}
        className={cn(
          buttonVariants({ variant, size, className }),
          "gap-0",
          revealIconOnly && "bp-reveal-only",
        )}
        {...props}
      >
        {iconSide === "leading" && slot}
        {children}
        {iconSide === "trailing" && slot}
      </ButtonPrimitive>
    )
  }

  return (
    <ButtonPrimitive
      data-slot="button"
      data-variant={variant}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    >
      {children}
    </ButtonPrimitive>
  )
}

export { Button, buttonVariants }
export type { ButtonProps }

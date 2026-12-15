import * as React from "react"

import { cn } from "@/lib/utils"
import { Icon, type IconName } from "@/components/base/icon"
import { Button } from "@/components/base/button"
import { Progress } from "@/components/product/progress"

// Ported from the [client] activation build (index.html .trial-card): the
// nav-footer upsell that counts a free trial down and offers the upgrade.
// One card holding, top to bottom: how long is left (+ an optional plan pill), a
// progress bar for the time burnt, the value bullets you keep by upgrading, the
// primary CTA, and an optional time-boxed offer line.
//
// `tone` picks the card FACE only: "brand" tints the whole card, "neutral"
// leaves it a plain raised card so the brand reads on the three things that
// carry meaning — the progress bar, the bullet checks, and the CTA.
//
// Everything is token-driven (--primary / --accent-tint), so it re-skins with
// the brand and inverts cleanly in dark mode. The countdown is display-only —
// pass a string; nothing ticks.
type TrialCardProps = Omit<React.ComponentProps<"div">, "title"> & {
  /** the headline: how much trial is left */
  title: React.ReactNode
  /** optional plan pill on the right of the headline row */
  badge?: React.ReactNode
  /** 0–100, how much of the trial is SPENT */
  progress?: number
  /** false = there is no countdown to draw. The headline stops being a bar's
   *  label and becomes a plain title, and the card is just what it says plus
   *  its CTA. For an upsell that is about a STATE rather than a clock (the
   *  portal's V3: "You're Viewing a Sample Store"), where a bar at 0% would be
   *  measuring nothing. */
  bar?: boolean
  /** the line under the headline. Not `offer`, which sits under the CTA as a
   *  footnote: this is the second half of the card's sentence and belongs with
   *  the first half. */
  sub?: React.ReactNode
  /** the value bullets kept on upgrade */
  features?: React.ReactNode[]
  /** ANYTHING IN THE BULLETS' PLACE, and it wins over them. The bullets say
   *  what the trial is BUYING you, which is the right thing to say while there
   *  is still something to do; once the product is actually running, what
   *  belongs there is where it stands — the portal hands a <StatusBoard> in
   *  here (Bal, 2026-09-08). */
  body?: React.ReactNode
  /** the primary CTA. Pass `null` and the card has NO button at all — a state
   *  where there is genuinely nothing left to ask for still has somewhere to
   *  stand (the portal's V3, once the store is in AND a plan is paid for).
   *  Omitting it keeps the default label, which every existing caller uses. */
  ctaLabel?: React.ReactNode
  /** the CTA's reveal icon (defaults to the bolt) */
  ctaIcon?: IconName
  /** the asks' size: the control height by default; `lg` is the pages' own
   *  CTA size, for a card whose ask is the page's one ask (the system's
   *  sidebar, Bal, 2026-10-06). Both asks take it, so they stay one pair. */
  ctaSize?: React.ComponentProps<typeof Button>["size"]
  /** the main ask's weight: the primary by default; `secondary` for a card
   *  that stands beside a louder ask for the same thing (the system's
   *  sidebar, whose header already carries the primary Unlock, Bal,
   *  2026-10-06). The second, quieter ask stays secondary either way. */
  ctaVariant?: "primary" | "secondary"
  onCta?: () => void
  /** A SECOND, QUIETER ASK BESIDE THE FIRST (Bal, 2026-09-08). Two things are
   *  outstanding — add your store, and start your trial — and they are not
   *  ordered: either can be done first. So the card offers both, the secondary
   *  one FIRST, and each disappears on its own as it is answered. They STACK
   *  rather than share a row: this card lives in a ~200px nav rail, where two
   *  three-word labels side by side wrap to two lines each. */
  secondaryLabel?: React.ReactNode
  secondaryIcon?: IconName
  onSecondary?: () => void
  /** the countdown shown in the offer pill (display-only) */
  countdown?: React.ReactNode
  /** the offer sentence beside the countdown pill */
  offer?: React.ReactNode
  /** the card FACE: brand-tinted (default), a plain neutral card that lets
   *  the progress bar / checks / CTA carry the brand on their own, or `quiet`
   *  (Bal, 2026-10-07, the system's sidebar): the house fill gray with a
   *  border only just darker than it, a card that sits back */
  tone?: "brand" | "neutral" | "quiet"
  /** the words' alignment: the start by default; `center` for a card that
   *  stands alone at the foot of a rail (the system's sidebar, Bal,
   *  2026-10-07) */
  align?: "start" | "center"
}

function TrialCard({
  title,
  badge,
  progress = 0,
  bar = true,
  sub,
  features,
  body,
  ctaLabel = "Upgrade to Pro",
  ctaIcon = "bolt",
  ctaSize,
  ctaVariant,
  onCta,
  secondaryLabel,
  secondaryIcon,
  onSecondary,
  countdown,
  offer,
  tone = "brand",
  align = "start",
  className,
  ...props
}: TrialCardProps) {
  const neutral = tone === "neutral" || tone === "quiet"
  const quiet = tone === "quiet"
  const pct = Math.max(0, Math.min(100, progress))
  return (
    <div
      data-slot="trial-card"
      className={cn(
        /* the BUTTON's radius, not a card's: this sits in the nav footer with its
           own CTA inside it, and two different corners a few pixels apart read
           as two unrelated things (Bal, 2026-09-07) */
        "flex flex-col gap-2.5 rounded-lg [corner-shape:superellipse(1.5)] border p-3",
        align === "center" && "items-center text-center",
        quiet
          ? "border-[color-mix(in_oklab,var(--fill)_94%,var(--foreground))] bg-fill"
          : neutral
            ? "border-border-strong bg-card"
            : "border-[color-mix(in_oklab,var(--primary)_22%,transparent)] bg-accent-tint",
        className
      )}
      {...props}
    >
      {/* the countdown IS the house <Progress>: its header carries the headline
          on the left and the plan pill on the right, so this card shares one bar
          with the sub-nav meters instead of the 6px one of its own it used to
          draw (Bal, 2026-08-27). The tone is always `warning`: a trial card
          exists to say something is running out.

          The pill takes the percentage's seat rather than sitting beside the
          title, because "14 days left" IS the reading — a second number saying
          18% next to it says nothing the headline has not already said. */}
      {bar ? (
      <Progress
        value={pct}
        tone="warning"
        label={title}
        meta={
          badge ? (
            <span
              className={cn(
                "inline-flex h-5 items-center rounded-md [corner-shape:superellipse(1.5)] border px-2 text-[11px] leading-none font-semibold",
                neutral
                  ? "border-border-strong bg-fill text-muted-foreground"
                  : "border-[color-mix(in_oklab,var(--primary)_22%,transparent)] bg-accent-tint text-[color-mix(in_oklab,var(--primary)_88%,var(--foreground))]"
              )}
            >
              {badge}
            </span>
          ) : (
            false
          )
        }
      />
      ) : (
        /* the same headline the bar would have labelled, at the same size and
           weight, so the two shapes of this card read as one component */
        <div className="text-base leading-5 font-semibold text-foreground">{title}</div>
      )}

      {sub && <p className="-mt-1 text-xs leading-[1.35] font-medium text-muted-foreground">{sub}</p>}

      {body}

      {!body && features && features.length > 0 && (
        <ul className="flex flex-col gap-1.5">
          {features.map((f, i) => (
            <li key={i} className="flex items-center gap-2 text-xs leading-[1.3] font-medium text-foreground">
              <Icon name="circle-check" size={16} className="shrink-0 text-primary" />
              {f}
            </li>
          ))}
        </ul>
      )}

      {/* the quiet one leads: it is the smaller commitment of the two, and the
          loud one is the last thing under your eye before you leave the card */}
      {secondaryLabel && (
        <Button size={ctaSize} variant="secondary" className="w-full justify-center" revealIcon={secondaryIcon} onClick={onSecondary}>
          {secondaryLabel}
        </Button>
      )}

      {ctaLabel && (
        <Button size={ctaSize} variant={ctaVariant} className="w-full justify-center" revealIcon={ctaIcon} onClick={onCta}>
          {ctaLabel}
        </Button>
      )}

      {offer && (
        <div className="flex flex-col items-center gap-1.5 text-center text-[11px] leading-[1.35] font-medium text-muted-foreground">
          {/* the countdown centres under the CTA, the offer line under it. The
              pill sits ON the tinted card, so it lifts off with the card
              surface rather than another tint step (which would vanish) */}
          {countdown && (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-md [corner-shape:superellipse(1.5)] bg-card px-1.5 py-0.5 text-[11px] leading-none font-bold tabular-nums text-[color-mix(in_oklab,var(--primary)_88%,var(--foreground))]">
              <Icon name="clock" size={12} />
              {countdown}
            </span>
          )}
          {offer}
        </div>
      )}
    </div>
  )
}

export { TrialCard }
export type { TrialCardProps }

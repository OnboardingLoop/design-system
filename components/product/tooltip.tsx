"use client"

import * as React from "react"
import { Tooltip as TooltipPrimitive } from "@base-ui/react/tooltip"

import { cn } from "@/lib/utils"
import { Icon, ICON } from "@/components/base/icon"

// Ported from the kit (kit/tooltip.css .bp-tooltip): the agent popover that
// points AT something and gives a one-line hint. The agent lockup matches the
// header (32px avatar + name/role inline). Base UI Tooltip drives anchored
// placement; the notch shares the popover fill.
export const TooltipProvider = TooltipPrimitive.Provider

/* ★ ONE INK FOR BOTH TOOLTIPS: the house's very dark gray, which is what the
   OnboardingLoop brand resolves to for headers and every other ink surface
   (--neutral-900, #262626). The agent tooltip used to wear --primary, and on a
   client skin that made an explainer a slab of the brand green competing with
   every real brand moment on the page (Bal, 2026-09-08). A tooltip is CHROME.

   Both dresses now share this line, so the plain hint and the agent's
   explanation are unmistakably the same object at two sizes. In dark mode the
   ink and the card are the same #262626, so a hairline does the separating that
   the color no longer can. */
const TIP_INK =
  "bg-[var(--bp-agent-bg,var(--neutral-900))] text-white dark:ring-1 dark:ring-white/12"

type AgentTooltipProps = {
  children: React.ReactNode
  content: React.ReactNode
  /** the identity LOCKUP: a clipped 32px disc over the copy, with a name and a
   *  role beside it. This is the agent introducing itself before it speaks. */
  avatar?: React.ReactNode
  name?: React.ReactNode
  role?: React.ReactNode
  /** the FACE BESIDE THE COPY, and it is a different thing from `avatar` above:
   *  a portrait in a left-hand column with the sentence (and any action) to its
   *  right, no name and no role. Reach for it when the tooltip is one person
   *  answering a question rather than a system labelling itself — the copy IS
   *  the introduction, so a name row over it would say it twice.
   *
   *  Rendered UNCLIPPED (see the launcher's own note): the house's avatar art is
   *  a standalone floating PNG that brings its own circle with the head breaking
   *  out of the top, so a second disc drawn around it decapitates every face. */
  face?: React.ReactNode
  /** one control under the copy — the desk's "Book Time". The popup is hoverable
   *  (Base UI's `disableHoverablePopup` is off), so a button in here is reachable
   *  with the pointer; anything that NEEDS a keyboard belongs in a popover. */
  action?: React.ReactNode
  side?: "top" | "bottom" | "left" | "right"
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
}

function AgentTooltip({
  children,
  content,
  avatar,
  name,
  role,
  face,
  action,
  side = "top",
  open,
  defaultOpen,
  onOpenChange,
}: AgentTooltipProps) {
  return (
    <TooltipPrimitive.Root open={open} defaultOpen={defaultOpen} onOpenChange={onOpenChange}>
      {/* the open delay is a TRIGGER prop in this Base UI (a Root `delay` is
          silently ignored and the 600ms default applies).

          A popup with a BUTTON in it has to survive the trip: Base UI keeps a
          hoverable popup open while the pointer crosses the safe area between
          the two, but a hand that drifts off that path closes it before it
          arrives (measured — a diagonal run at the button lost it every time).
          So the offer variant shortens the journey and forgives leaving it. */}
      <TooltipPrimitive.Trigger
        delay={80}
        closeDelay={action ? 260 : undefined}
        render={<span className="inline-flex cursor-pointer" />}
      >
        {children}
      </TooltipPrimitive.Trigger>
      <TooltipPrimitive.Portal>
        <TooltipPrimitive.Positioner side={side} sideOffset={action ? 8 : 12} align="center" className="isolate z-[100]">
          <TooltipPrimitive.Popup
            data-slot="agent-tooltip"
            data-face={face ? "" : undefined}
            className={cn(
              "rounded-xl px-4 py-3.5 shadow-card outline-none",
              TIP_INK,
              face ? "max-w-[324px]" : "max-w-[270px]",
              /* THE CONTROL TOKENS ARE RE-POINTED ONTO THE DARK FILL. A tertiary
                 button reads its outline and its quiet ink from --ctl-*, and those
                 are written for a light PAGE — on this popup's ink they resolve to
                 a near-invisible dark-on-dark control. So the surface hands back
                 its own set, mixed out of the white it is already printing in. */
              "[--ctl-ink-quiet:rgba(255,255,255,.88)]",
              "[--ctl-outline:rgba(255,255,255,.34)]",
              "[--ctl-outline-hover:rgba(255,255,255,.58)]",
              "[--ctl-wash:rgba(255,255,255,.12)]",
              "[--ctl-wash-strong:rgba(255,255,255,.2)]",
              "origin-[var(--transform-origin)] transition-[transform,opacity] duration-200 data-[starting-style]:scale-95 data-[starting-style]:opacity-0 data-[ending-style]:scale-95 data-[ending-style]:opacity-0"
            )}
          >
            {(avatar || name) && (
              <div className="mb-2 flex items-center gap-2">
                {avatar && <span className="size-8 shrink-0 overflow-hidden rounded-full [corner-shape:round]">{avatar}</span>}
                <div className="flex min-w-0 items-baseline gap-1.5 text-xs leading-[18px]">
                  {name && <span className="shrink-0 font-semibold whitespace-nowrap">{name}</span>}
                  {role && <span className="min-w-0 truncate font-normal opacity-[0.64]">{role}</span>}
                </div>
              </div>
            )}
            {/* THE PERSON, THE SENTENCE, THE OFFER — in that reading order. The
                face is its own column so the copy and the button under it share
                one left edge; without the face they are simply the popup's own
                block, which is the shape every existing caller already has. */}
            <div className={cn(face && "flex items-start gap-3")}>
              {face && (
                <span className="mt-[-2px] flex size-11 shrink-0 [&_img]:block [&_img]:size-full [&_img]:object-contain">
                  {face}
                </span>
              )}
              <div className={cn("flex min-w-0 flex-col items-start", face && "flex-1")}>
                <div className="text-base leading-[1.45]">{content}</div>
                {action && <div className="mt-2.5">{action}</div>}
              </div>
            </div>
            <TooltipPrimitive.Arrow className="z-[-1] data-[side=bottom]:top-[-6px] data-[side=top]:bottom-[-6px] data-[side=left]:right-[-6px] data-[side=right]:left-[-6px]">
              <span className="block size-3 rotate-45 rounded-[2px] bg-[var(--bp-agent-bg,var(--neutral-900))]" />
            </TooltipPrimitive.Arrow>
          </TooltipPrimitive.Popup>
        </TooltipPrimitive.Positioner>
      </TooltipPrimitive.Portal>
    </TooltipPrimitive.Root>
  )
}

/* ABOVE EVERYTHING (2026-10-12): both tooltips sit over the launcher (z 95)
   and its blur band; a hint on a control in the dock (the map's sticky-note
   tool) drew under them at z-50 */

/* ---- the plain UI HINT ------------------------------------------------------
   A one-line label naming what a control does, on a dark chip. This is NOT the
   agent talking, so it does not wear the agent lockup that <AgentTooltip> above
   does: it is the same neutral hint the agency portal put on every card's pin
   and paperclip (Bal, 2026-08-27, asking for those back). Since 2026-09-08 the
   two share one INK (TIP_INK) and differ only in dress.

   Ported from that build's [data-tip] treatment: 12px/600 white on the agent
   ink, a matching notch, 8px squircle, quick fade. It runs on the same Base UI
   primitive as the agent tooltip, so placement, keyboard and focus behaviour are
   identical; only the dress differs.

   Reach for THIS for an icon-only control. Reach for <AgentTooltip> when the
   agent is explaining something (the info glyph on a meter). */
function Tooltip({
  children,
  label,
  side = "top",
  render,
}: {
  children: React.ReactNode
  label: React.ReactNode
  side?: "top" | "bottom" | "left" | "right"
  /** THE TRIGGER IS THE CONTROL ITSELF (2026-10-15): hand in the element
   *  (a collapsed nav row's own `<button>`, childless; `children` go inside
   *  it) and the hint hangs off its hover and its focus, with no wrapper
   *  span in the layout. Left out, the trigger is a plain inline-flex span
   *  around whatever is given. */
  render?: React.ReactElement
}) {
  return (
    <TooltipPrimitive.Root>
      <TooltipPrimitive.Trigger delay={80} render={render ?? <span className="inline-flex" />}>
        {children}
      </TooltipPrimitive.Trigger>
      <TooltipPrimitive.Portal>
        <TooltipPrimitive.Positioner side={side} sideOffset={8} align="center" className="isolate z-[100]">
          <TooltipPrimitive.Popup
            data-slot="tooltip"
            /* ITS MOTION IS THE KIT'S (kit.css, "the hint builds in"): the
               chip unmasks out of its notch, then the words rise inside it;
               it fades out. The words are their own span so they can move
               on their own beat. (A 130ms fade + scale stood here until
               2026-10-15.) */
            className={cn("rounded-lg [corner-shape:superellipse(1.5)] px-2.5 py-[7px] text-xs leading-none font-semibold whitespace-nowrap shadow-pop outline-none", TIP_INK)}
          >
            <span className="bp-tip__label">{label}</span>
            <TooltipPrimitive.Arrow className="z-[-1] data-[side=bottom]:top-[-4px] data-[side=top]:bottom-[-4px] data-[side=left]:right-[-4px] data-[side=right]:left-[-4px]">
              <span className="block size-2.5 rotate-45 rounded-[1px] bg-[var(--bp-agent-bg,var(--neutral-900))]" />
            </TooltipPrimitive.Arrow>
          </TooltipPrimitive.Popup>
        </TooltipPrimitive.Positioner>
      </TooltipPrimitive.Portal>
    </TooltipPrimitive.Root>
  )
}

/* ---- the INFO GLYPH ---------------------------------------------------------
   The house's "what is this?" mark: the one place the question glyph, its size
   and its tone are decided, so a definition on a metric card and a definition on
   a section header cannot drift apart. They HAD drifted — 14px on a card, 15 on
   a board, 16 on the Analytics header — and the difference is visible the moment
   two of them sit on one screen (Bal, 2026-09-08).

   It is a QUESTION MARK, not an "i". Both glyphs are Tabler circles at the same
   weight, but the question mark is the one that reads as "ask", which is what
   this control does here: on a desk-dressed page it is a person answering.

   The size is deliberately not a prop. A consumer that needs a bigger one needs
   a different component.
--------------------------------------------------------------------------- */
const INFO_GLYPH = ICON.base

/** what a page can DRESS its info glyphs with: the face that answers, and the
 *  one control it offers. Provided per page rather than passed through every
 *  component in between — a metric card should not have to know that the store
 *  it is rendered in has a desk of people behind it. */
type InfoTipDressing = { face?: React.ReactNode; action?: React.ReactNode }
const InfoTipContext = React.createContext<InfoTipDressing>({})

function InfoTipProvider({ face, action, children }: InfoTipDressing & { children: React.ReactNode }) {
  const value = React.useMemo(() => ({ face, action }), [face, action])
  return <InfoTipContext.Provider value={value}>{children}</InfoTipContext.Provider>
}

function InfoTip({
  content,
  className,
  side,
}: Pick<AgentTooltipProps, "content" | "side"> & { className?: string }) {
  const { face, action } = React.useContext(InfoTipContext)
  return (
    <AgentTooltip content={content} face={face} action={action} side={side}>
      <Icon name="help" size={INFO_GLYPH} className={cn("shrink-0 text-muted-foreground", className)} />
    </AgentTooltip>
  )
}

export { AgentTooltip, Tooltip }
export { InfoTip, InfoTipProvider }
export type { AgentTooltipProps, InfoTipDressing }

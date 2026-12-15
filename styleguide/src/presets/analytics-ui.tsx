import * as React from "react"

import { cn } from "@/lib/utils"
import { Icon, type IconName } from "@/components/base/icon"
import { Tooltip } from "@/components/product/tooltip"
import type { TileDescriptor } from "./analytics-tiles"

// ============================================================================
// Shared analytics content UI — used by the Overview (Insights), Portfolio and
// generated-report views. Pin/Attach card actions (+ their live state) and the
// KPI sparkline.
// ============================================================================

/* A quiet card-action button (Pin / Attach / more) for a card footer: the DS
   icon-button base + the shared nav-icon tip motion, tinting to the brand accent
   on hover. `active` = the persistent on-state (pinned / attached): the icon holds
   the accent color; `filled` swaps the outline glyph for its solid fill.

   It names itself on hover through the shared <Tooltip> (the agency portal's
   card tips, brought back — Bal, 2026-08-27). It was relying on the browser's
   native `title`, which takes a second to appear, cannot be styled, and never
   shows on touch; these are icon-only controls, so the label IS how anyone
   learns what they do. The label flips with the state ("Pin to Dashboard" ->
   "Unpin"), exactly as it did there. */
export function CardAction({
  icon,
  label,
  active,
  filled,
  disabled,
  onClick,
  ...rest
}: {
  icon: IconName
  label: string
  active?: boolean
  filled?: boolean
  /** the action exists but hasn't been earned yet (the portal's Pin before
   *  onboarding step two): it stays visible, quiet, and unclickable */
  disabled?: boolean
  onClick?: () => void
} & Omit<React.ComponentProps<"button">, "onClick" | "type">) {
  const { busy } = useCardActions()
  const off = disabled || busy
  return (
    <Tooltip label={label}>
    <button
      type="button"
      aria-label={label}
      aria-pressed={active || undefined}
      disabled={off}
      onClick={onClick}
      className={cn(
        "bp-navicon-host grid size-8 shrink-0 cursor-pointer place-items-center rounded-lg [corner-shape:superellipse(1.5)] border border-transparent outline-none transition-colors hover:border-[color-mix(in_oklab,var(--foreground)_12%,transparent)] hover:text-primary active:border-[color-mix(in_oklab,var(--foreground)_18%,transparent)] active:bg-[color-mix(in_oklab,var(--foreground)_8%,transparent)] focus-visible:shadow-[0_0_0_3px_var(--accent-tint)]",
        "disabled:pointer-events-none disabled:opacity-40",
        active ? "text-primary" : "text-[var(--ctl-icon)]"
      )}
      {...rest}
    >
      <Icon
        name={icon}
        size={18}
       
        className={cn("bp-navicon", filled && "[&_path]:fill-current [&_path]:stroke-none")}
      />
    </button>
    </Tooltip>
  )
}

// ---- pin / attach state, shared across every card in the content area --------

/** a content card that can be pinned / attached: a stable id + a headline for the
 *  attach chip, plus (for pin) a serializable `tile` the dashboard re-renders. */
export type CardRef = { id: string; title: string; accent?: string; tile?: TileDescriptor }

export type CardActionsValue = {
  /** the agent is working (the analysis is running, the report is building), so
   *  every card action is shut: the paperclip flies a card into the launcher
   *  exactly as a drag does, and the launcher is not a target while it is busy.
   *  Same flag the DragProvider is gated on (Bal, 2026-08-27). */
  busy?: boolean
  isPinned: (id: string) => boolean
  isAttached: (id: string) => boolean
  onPin: (card: CardRef) => void
  onUnpin: (id: string) => void
  /** `fromEl` is the control that was clicked: the renderer flies a ghost of the
   *  card from there into the launcher, so the chip is SEEN arriving rather than
   *  appearing (a drag does the same journey by hand). */
  onToggleAttach: (card: CardRef, fromEl?: HTMLElement | null) => void
}

const NOOP: CardActionsValue = {
  busy: false,
  isPinned: () => false,
  isAttached: () => false,
  onPin: () => {},
  onUnpin: () => {},
  onToggleAttach: () => {},
}

const CardActionsCtx = React.createContext<CardActionsValue>(NOOP)
export const CardActionsProvider = CardActionsCtx.Provider
export const useCardActions = () => React.useContext(CardActionsCtx)

/* Pin: unpinned → opens the pin-to-dashboard modal; pinned → the glyph fills to a
   solid accent pin and the tooltip flips to "Unpin" (click un-pins). */
export function PinAction({
  card,
  disabled,
  onOverride,
  ...rest
}: {
  card: CardRef
  disabled?: boolean
  /** take the pin click instead of the standard picker — a walkthrough where
   *  there is no dashboard to pick yet, so pinning IS creating one */
  onOverride?: (card: CardRef) => void
} & Omit<React.ComponentProps<"button">, "onClick" | "type">) {
  const { isPinned, onPin, onUnpin } = useCardActions()
  const pinned = isPinned(card.id)
  return (
    <CardAction
      icon={pinned ? "pin-filled" : "pin"}
      filled={pinned}
      active={pinned}
      disabled={disabled}
      label={pinned ? "Unpin" : "Pin to Dashboard"}
      onClick={() => (pinned ? onUnpin(card.id) : onOverride ? onOverride(card) : onPin(card))}
      {...rest}
    />
  )
}

/* Attach: staged onto the launcher for a new chat; the paperclip holds the accent
   color and the tooltip flips to "Unattach" (click, or the chip's X, un-attaches). */
export function AttachAction({
  card,
  icon = "paperclip",
  label,
  onAfter,
  ...rest
}: {
  card: CardRef
  /** the glyph: the paperclip (attach), or a pencil on a card you EDIT through the chat ([client] passes it) */
  icon?: IconName
  label?: string
  /** fires after the toggle (a walkthrough beat that ends on this click) */
  onAfter?: () => void
} & Omit<React.ComponentProps<"button">, "onClick" | "type">) {
  const { isAttached, onToggleAttach } = useCardActions()
  const attached = isAttached(card.id)
  return (
    <CardAction
      icon={icon}
      active={attached}
      label={attached ? "Unattach" : label ?? (icon === "pencil" ? "Edit in Chat" : "Attach to Chat")}
      onClick={(e) => {
        // hand the renderer the CARD (the thing that flies), falling back to the
        // button itself when this action isn't inside one
        const el = e.currentTarget as HTMLElement
        onToggleAttach(card, el.closest<HTMLElement>('[data-slot="card"]') ?? el)
        onAfter?.()
      }}
      {...rest}
    />
  )
}

/* The shared sparkline gradients — render ONCE near the top of the content body,
   then any <Sparkline> references them by id. Status hues (green/orange), not the
   brand, since a sparkline reads good/watch. */
export function SparkDefs() {
  return (
    <svg width="0" height="0" aria-hidden="true" className="absolute">
      <defs>
        <linearGradient id="sparkGreen" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--success)" stopOpacity="0.2" />
          <stop offset="1" stopColor="var(--success)" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="sparkOrange" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--warning)" stopOpacity="0.24" />
          <stop offset="1" stopColor="var(--warning)" stopOpacity="0" />
        </linearGradient>
      </defs>
    </svg>
  )
}

// two fixed shapes (an up-trend and a down-trend), carried from the kit
const SPARK_UP = "M0,32 L12,27 L24,30 L36,20 L48,24 L60,14 L72,18 L84,8 L100,5"
const SPARK_DOWN = "M0,9 L12,12 L24,10 L36,17 L48,15 L60,22 L72,20 L84,26 L100,29"

export function Sparkline({ tone }: { tone: "ok" | "warn" }) {
  const ok = tone === "ok"
  const d = ok ? SPARK_UP : SPARK_DOWN
  return (
    <svg viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true" className="h-10 w-[92px] shrink-0">
      <path d={`${d} L100,40 L0,40 Z`} fill={`url(#${ok ? "sparkGreen" : "sparkOrange"})`} />
      <path
        d={d}
        fill="none"
        stroke={ok ? "var(--success)" : "var(--warning)"}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  )
}

"use client"

import * as React from "react"
import { Tooltip as TooltipPrimitive } from "@base-ui/react/tooltip"

import { cn } from "@/lib/utils"

// The EXPLAIN popover (kit.css .bp-explain): a hover card that opens under a
// scored value and says why it scores what it does. A tinted head band carries
// the value and its tone (success / info / warning / destructive), the body a
// short overline + the reasoning (clamped), and a quiet footer line points at
// where the full breakdown lives. Base UI Tooltip drives the hover + anchored
// placement (delay, hoverable), the same primitive as the AgentTooltip.
type ExplainPopoverProps = {
  children: React.ReactNode
  tone?: "success" | "info" | "warning" | "destructive" | "neutral"
  /** the head band: the value on the left, an optional right-hand label */
  head: React.ReactNode
  headLabel?: React.ReactNode
  /** the body overline ("WHY THIS SCORES 76.1") */
  title?: React.ReactNode
  /** the reasoning; clamped to `lines` */
  content: React.ReactNode
  lines?: number
  footer?: React.ReactNode
  side?: "top" | "bottom" | "left" | "right"
  width?: number
  /** the trigger wrapper's classes (default an inline-flex; pass "flex w-full"
   *  to make a whole table cell the hover target) */
  triggerClassName?: string
}

function ExplainPopover({ children, tone = "neutral", head, headLabel, title, content, lines = 5, footer, side = "bottom", width = 380, triggerClassName }: ExplainPopoverProps) {
  return (
    <TooltipPrimitive.Root>
      {/* instant on hover: the delays are TRIGGER props in this Base UI (on the
          Root they are ignored and the 600ms default applies) */}
      <TooltipPrimitive.Trigger delay={0} closeDelay={60} render={<span className={cn("inline-flex", triggerClassName)} />}>
        {children}
      </TooltipPrimitive.Trigger>
      <TooltipPrimitive.Portal>
        <TooltipPrimitive.Positioner side={side} sideOffset={10} align="start" className="isolate z-50">
          <TooltipPrimitive.Popup
            data-slot="explain-popover"
            data-tone={tone}
            className={cn(
              "bp-explain",
              "origin-[var(--transform-origin)] transition-[transform,opacity] duration-150 data-[starting-style]:translate-y-1 data-[starting-style]:opacity-0 data-[ending-style]:translate-y-1 data-[ending-style]:opacity-0"
            )}
            style={{ width }}
          >
            <div className="bp-explain__head">
              <div className="bp-explain__value">{head}</div>
              {headLabel && <div className="bp-explain__label">{headLabel}</div>}
            </div>
            <div className="bp-explain__body">
              {title && <div className="bp-explain__title">{title}</div>}
              <div className="bp-explain__text" style={{ WebkitLineClamp: lines }}>
                {content}
              </div>
              {footer && <div className="bp-explain__foot">{footer}</div>}
            </div>
          </TooltipPrimitive.Popup>
        </TooltipPrimitive.Positioner>
      </TooltipPrimitive.Portal>
    </TooltipPrimitive.Root>
  )
}

export { ExplainPopover }
export type { ExplainPopoverProps }

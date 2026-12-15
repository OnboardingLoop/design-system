import * as React from "react"

import { cn } from "@/lib/utils"
import { tickVarStyle } from "../base/checkmark"

// Ported from the kit (kit/checklist-item.css .bp-item): three states.
//   todo  — dashed grey ring + bold label
//   open  — solid accent ring + label + description + a CTA block (Start/Skip)
//   done  — filled accent circle + white tick, label struck through + muted
//   running — the step is being done for you (Bal, 2026-10-11, the map's Build
//            Your Map): the accent ring turns, the description says what is
//            happening now, no CTA
// A div (not a button) so the open state's CTA buttons nest cleanly.
//
// The ring's diameter is --bp-check-disc (28px by default): set it in CSS to
// resize the mark and the tick follows at the house proportion.
const DISC = "var(--bp-check-disc, 28px)"

type ChecklistItemProps = React.ComponentProps<"div"> & {
  state?: "todo" | "open" | "running" | "done"
  label: React.ReactNode
  description?: React.ReactNode
  action?: React.ReactNode
}

function ChecklistItem({
  state = "todo",
  label,
  description,
  action,
  className,
  ...props
}: ChecklistItemProps) {
  const done = state === "done"
  const running = state === "running"
  const open = state === "open" || running
  return (
    <div
      data-slot="checklist-item"
      data-state={state}
      className={cn(
        "group/item flex w-full gap-3 px-5 py-3 text-left transition-[background] duration-150",
        /* the hover says "you can click this": only a row that can be
           clicked wears it (2026-10-12, the map's Build Your Map rows) */
        props.onClick && "cursor-pointer hover:bg-[color-mix(in_oklab,var(--foreground)_3.5%,transparent)]",
        done ? "items-center" : "items-start",
        className
      )}
      {...props}
    >
      {/* the ring's diameter is a custom property so a seat can shrink it (the
          demo's sub-nav runs it at 18px) and the tick still scales with it —
          the tick is NEVER sized by hand (see tickVarStyle) */}
      <span
        aria-hidden="true"
        style={{ width: DISC, height: DISC }}
        className={cn(
          "relative box-border shrink-0 rounded-full [corner-shape:round] border-2 transition-[border-color,background] duration-200",
          done
            ? "border-solid border-primary bg-primary"
            : running
              ? "border-solid border-[color-mix(in_srgb,var(--primary)_22%,transparent)] border-t-primary motion-safe:animate-spin"
              : open
              ? "border-solid border-primary"
              : "border-dashed border-dash"
        )}
      >
        <span
          className="absolute inset-0 transition-opacity duration-150"
          style={{ background: "var(--primary-foreground)", opacity: done ? 1 : 0, ...tickVarStyle(DISC) }}
        />
      </span>
      <span className={cn("flex min-w-0 flex-1 flex-col gap-2.5", done ? "pt-0" : "pt-1")}>
        <span
          className={cn(
            "text-base leading-5 font-semibold",
            done ? "text-done line-through" : "text-foreground"
          )}
        >
          {label}
        </span>
        {open && description && (
          <span className="text-xs leading-[18px] text-muted-foreground">{description}</span>
        )}
        {open && !running && action}
      </span>
    </div>
  )
}

export { ChecklistItem }
export type { ChecklistItemProps }

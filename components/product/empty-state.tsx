import * as React from "react"

import { cn } from "@/lib/utils"
import { Icon, type IconName } from "../base/icon"
import { DoodleLottie, type DoodleName } from "./doodle"

// An EMPTY STATE for a content view with nothing in it yet (a feed with no
// signals, a page with no campaigns): a quiet icon tile, a short title, one
// line of body copy, and the action(s) that fill it. Centered in whatever
// space the host gives it (kit.css .bp-empty). Kept deliberately small so
// every empty view in the system reads the same. `lottie` swaps the icon tile
// for a design-system doodle (the signal hub, the growth chart): `animate`
// runs it (something is happening behind the empty view: a feed collecting, a
// campaign measuring), otherwise it sits on one resting frame (nothing yet).
type EmptyStateProps = {
  icon?: IconName
  /** a doodle instead of the icon tile */
  lottie?: DoodleName
  /** the doodle moves (looping); off = one still frame */
  animate?: boolean
  title: React.ReactNode
  desc?: React.ReactNode
  /** the CTA(s), already buttons */
  actions?: React.ReactNode
  /** compact = smaller tile + type (an empty state inside a card) */
  compact?: boolean
  className?: string
}

function EmptyState({ icon, lottie, animate, title, desc, actions, compact, className }: EmptyStateProps) {
  return (
    <div data-slot="empty-state" className={cn("bp-empty", compact && "bp-empty--compact", className)} data-animate={lottie ? (animate ? "on" : "off") : undefined}>
      {lottie ? (
        <DoodleLottie name={lottie} still={!animate} className="bp-empty__doodle" />
      ) : (
        <span className="bp-empty__tile" aria-hidden="true">
          <Icon name={icon ?? "folder"} size={compact ? 20 : 26} />
        </span>
      )}
      <h3 className="bp-empty__title">{title}</h3>
      {desc && <p className="bp-empty__desc">{desc}</p>}
      {actions && <div className="bp-empty__actions">{actions}</div>}
    </div>
  )
}

export { EmptyState }
export type { EmptyStateProps }

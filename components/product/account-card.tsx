import * as React from "react"

import { cn } from "@/lib/utils"
import { GuestAvatar } from "./guest-avatar"

// Ported from the starter layout (.acct): the account row at the foot of the
// primary nav — a 38px avatar disc with an online status dot, plus name + email.
// Collapses to just the disc on the icon rail.
function AccountCard({
  name,
  email,
  initials,
  avatarSrc,
  avatar,
  online = true,
  collapsed = false,
  trailing,
  className,
  ...props
}: React.ComponentProps<"div"> & {
  name: React.ReactNode
  email?: React.ReactNode
  initials?: string
  avatarSrc?: string
  /** any other drawing to fill the disc; with no avatar, photo or initials
   *  the disc shows the house placeholder, the guest (guest-avatar.tsx) */
  avatar?: React.ReactNode
  online?: boolean
  collapsed?: boolean
  /** optional element pinned to the right of the row (e.g. a status icon or link);
      hidden when collapsed. The text column flexes so this sits at the far edge. */
  trailing?: React.ReactNode
}) {
  return (
    <div
      data-slot="account-card"
      className={cn(
        "flex cursor-pointer items-center gap-2 rounded-lg transition-colors hover:bg-fill",
        collapsed ? "mx-auto w-10 justify-center p-0" : "mt-1.5 p-2.5",
        className
      )}
      {...props}
    >
      <span className="relative grid size-[38px] shrink-0 place-items-center rounded-full [corner-shape:round] border border-border-strong bg-subtle text-xs font-semibold text-muted-foreground dark:bg-white/8">
        {avatar ? (
          <span className="size-full overflow-hidden rounded-full [corner-shape:round]">{avatar}</span>
        ) : avatarSrc ? (
          <img src={avatarSrc} alt="" className="size-full rounded-full [corner-shape:round] object-cover" />
        ) : initials ? (
          initials
        ) : (
          /* no photo, no initials: the house placeholder, the guest */
          <span className="size-full overflow-hidden rounded-full [corner-shape:round]">
            <GuestAvatar look="right" />
          </span>
        )}
        {online && (
          <span className="absolute -top-px -right-px size-2.5 rounded-full border-[1.5px] border-card [corner-shape:round] bg-success" />
        )}
      </span>
      {!collapsed && (
        <span className="flex min-w-0 flex-1 flex-col leading-tight">
          <span className="truncate text-sm font-semibold">{name}</span>
          {email && <span className="truncate text-[13px] text-muted-foreground">{email}</span>}
        </span>
      )}
      {!collapsed && trailing}
    </div>
  )
}

export { AccountCard }

import * as React from "react"

import { cn } from "@/lib/utils"
import { GuestAvatar } from "./guest-avatar"

// Ported from the kit (kit/chat.css .bp-msg / .bp-bubble). A conversation turn:
// an avatar, a small head row (name · role · time), and a bubble. The agent sits
// on the left with its avatar a standalone floating PNG (the head pokes out the
// top of the circle, never clipped into a disc); the user sits on the right with
// their initials, or the guest when there are none. Speakers read by side + tail, not by a loud fill.

// The agent avatar: a floating illustration in a 38px footprint, top overflowing.
function AgentAvatar({ src, alt = "", className }: { src: string; alt?: string; className?: string }) {
  return (
    <span className={cn("bp-fig-avatar", className)}>
      <img src={src} alt={alt} />
    </span>
  )
}

// The user avatar: their initials in a circle with a hairline ring, or, with
// none, THE GUEST (guest-avatar.tsx, the house placeholder for a user with no
// photo since 2026-10-13), facing left, at the agent across the thread.
function UserAvatar({ initials, className }: { initials?: string; className?: string }) {
  if (!initials)
    return (
      <span className={cn("bp-msg__avatar bp-msg__avatar--drawn", className)}>
        <GuestAvatar look="left" />
      </span>
    )
  return <span className={cn("bp-msg__avatar bp-msg__avatar--empty", className)}>{initials}</span>
}

type MessageRowProps = React.ComponentProps<"div"> & {
  side?: "agent" | "user"
  /** the avatar node — <AgentAvatar> for the agent, <UserAvatar> for the user */
  avatar?: React.ReactNode
  name?: React.ReactNode
  role?: React.ReactNode
  time?: React.ReactNode
}

function MessageRow({ side = "agent", avatar, name, role, time, className, children, ...props }: MessageRowProps) {
  const user = side === "user"
  return (
    <div data-slot="message-row" className={cn("bp-msg", user && "bp-msg--user", className)} {...props}>
      {avatar}
      <div className="bp-msg__content">
        {(name || role || time) && (
          <div className="bp-msg__head">
            <span className="bp-msg__who">
              {name && <span className="bp-msg__name">{name}</span>}
              {role && <span className="bp-msg__role">{role}</span>}
            </span>
            {time && <span className="bp-msg__time">{time}</span>}
          </div>
        )}
        {children}
      </div>
    </div>
  )
}

// The bubble on its own — squared toward the tail, neutral grey for the bot, a
// hair more ink for the user. Wrap text in <p> so the p+p spacing lands.
function Bubble({
  side = "agent",
  className,
  children,
  ...props
}: React.ComponentProps<"div"> & { side?: "agent" | "user" }) {
  return (
    <div
      data-slot="bubble"
      className={cn("bp-bubble", side === "user" && "bp-bubble--user", className)}
      {...props}
    >
      {typeof children === "string" ? <p>{children}</p> : children}
    </div>
  )
}

// The quiet hint line under a message (ported from kit/chat.css .bp-hint):
// lighter than body copy, for a one-line aside or a pair of helper links —
// "eCommerce means...", "Watch the video instructions". Links inside read as
// quiet underlined text, never buttons.
function Hint({ className, children, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="hint"
      className={cn(
        "px-1 text-xs leading-[18px] text-muted-foreground [&_b]:font-semibold [&_a]:font-medium [&_a]:text-foreground [&_a]:underline [&_a]:underline-offset-2 hover:[&_a]:opacity-80",
        className
      )}
      {...props}
    >
      {children}
    </div>
  )
}

export { MessageRow, Bubble, Hint, AgentAvatar, UserAvatar }
export type { MessageRowProps }

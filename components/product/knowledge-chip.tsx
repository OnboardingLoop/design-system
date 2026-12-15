import * as React from "react"

import { cn } from "@/lib/utils"
import { Icon, type IconName } from "../base/icon"

// KnowledgeChip: ONE THING THE AGENT HAS LEARNED, as a chip it carries.
//
// A setup conversation produces facts (what the first agent should handle, the
// brand voice read off a website), and the product's promise is that those
// facts stay with the agent instead of dying with the wizard. This is that fact
// made visible: a chip that breaks off the turn it was learned in and lands
// wherever the agent keeps what it knows (a context header, the Context Engine).
//
// It wears the `.bp-attach` chip (chat.css), the same object an attachment is,
// because it IS the same kind of thing: a small card the agent carries between
// surfaces. Only the glyph differs (sparkles, in the brand ink: something
// learned, not something clipped on). A new pill here would have been the
// third chip shape on one screen. Built 2026-09-21 for the [client] film.
export function KnowledgeChip({
  children,
  icon = "sparkles",
  className,
  ...props
}: React.ComponentProps<"span"> & { icon?: IconName }) {
  return (
    <span data-slot="knowledge-chip" className={cn("bp-attach bp-attach--knowledge", className)} {...props}>
      <span className="bp-attach__clip">
        <Icon name={icon} size={14} />
      </span>
      <span className="bp-attach__title">{children}</span>
    </span>
  )
}

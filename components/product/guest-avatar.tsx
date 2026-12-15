import * as React from "react"

import { cn } from "@/lib/utils"

/* ============================================================================
   GuestAvatar (Bal, 2026-10-13): the visitor before they have a face. The
   plain silhouette in a disc (a round head over the shoulders), given two
   eyes: it blinks now and then and turns its head a little, glancing about.
   THE HOUSE PLACEHOLDER FOR A USER WITH NO PHOTO (Bal, 2026-10-13; the
   "ME" initials before it): the default of <AccountCard> (looking right,
   into the app), <UserAvatar> and the conversation engine's user turns
   (mirrored, looking left, at the agent). Initials, when a caller has
   them, still win.

   ONE DRAWING, TWO WAYS IN: the chat's rows are written as HTML by the
   conversation engine (convo-engine.ts), so the drawing is a string, and
   the React component sets the same string. Styles in kit.css (.bp-guest).
   The look is CSS only (no ids in the SVG, so any number can share a page);
   reduced motion holds it still.
   ========================================================================== */

export type GuestLook = "right" | "left"

/** the drawing, for a host that writes HTML (the conversation engine) */
export function guestAvatarHTML(look: GuestLook = "right"): string {
  return (
    `<svg class="bp-guest${look === "left" ? " bp-guest--left" : ""}" viewBox="0 0 40 40" aria-hidden="true">` +
    `<rect class="bp-guest__ground" width="40" height="40"/>` +
    `<path class="bp-guest__fig" d="M7 42C7 32 12.8 27.4 20 27.4S33 32 33 42Z"/>` +
    `<g class="bp-guest__head">` +
    `<circle class="bp-guest__fig" cx="20" cy="16.4" r="7.8"/>` +
    `<g class="bp-guest__eyes">` +
    `<ellipse class="bp-guest__eye" cx="18.4" cy="16" rx="1.15" ry="1.45"/>` +
    `<ellipse class="bp-guest__eye" cx="23.4" cy="16" rx="1.15" ry="1.45"/>` +
    `</g></g></svg>`
  )
}

/** the drawing in React; it fills its seat, so the caller sizes it */
export function GuestAvatar({ look = "right", className }: { look?: GuestLook; className?: string }) {
  const html = React.useMemo(() => ({ __html: guestAvatarHTML(look) }), [look])
  return <span className={cn("bp-guest-seat", className)} dangerouslySetInnerHTML={html} />
}

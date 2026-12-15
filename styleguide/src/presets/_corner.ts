// ============================================================================
// THE SCREEN HAS ONE CORNER. Two things open in the page's bottom-right corner
// of the [client] portal — Intercom's messenger ([client]) and the bug
// reporter ([client]) — and they are two modules with two stores, so neither
// can see the other. This is the one seat they both sit in: opening one closes
// whatever else was there, and nothing here knows what a messenger or a ticket
// is. It only knows that the corner holds one card at a time.
// ============================================================================
let holder: { id: string; close: () => void } | null = null

/** take the corner: whoever held it is closed first */
export function claimCorner(id: string, close: () => void) {
  if (holder && holder.id !== id) holder.close()
  holder = { id, close }
}

/** the card closed on its own, so the corner is free */
export function releaseCorner(id: string) {
  if (holder?.id === id) holder = null
}

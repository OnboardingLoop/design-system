import type { AgentDef } from "./skins"
import type { IconGlyph, IconName } from "@/components/base/icon"
import type { DemoSite } from "./identity"
import { CLIENTS, CLIENT_HOSTS } from "./client-records"

// ============================================================================
// Client brands — the SINGLE home for every client-specific value.
//
// Branding is not a property of a preset; it is a property of the DEPLOY. A
// preset (presets/*) is content only. A client build layers a brand on top of a
// preset: the client's primary color, neutral tint, font, agent, logo, and (for
// the analytics content) their real site portfolio. The public demo boots with
// NONE of this: neutral theme, the default agent, the generic letter mark, and
// invented site names (see identity.ts DEFAULT_SITES).
//
// Adding a client is one file in ./client-records (its records and its hosts)
// and two lines in that folder's index. The host lookup pins the preset AND the
// brand. All of a client's specifics (real names, real agent) live in ITS file
// by design, so the public content path stays free of them.
// ============================================================================

export type ClientBrand = {
  id: string // "[client]"
  presetId: string // "analytics" — which content it loads
  label: string // for internal / debug use
  name: string // the sidebar brand name shown beside the logo (e.g. "[client]")
  primary: string // raw #hex, NOT a THEMES key
  neutralTint?: string // raw #hex the greys borrow
  font: string // key into FONTS
  agent: AgentDef // resolved agent identity (name / role / avatar)
  logo?: string // path under styleguide/public/brand/, replaces the letter mark
  /** the logo asset is a full WORDMARK (mark + name): render it alone, no name text */
  logoWordmark?: boolean
  /** ALTERNATE avatar art for the agent (other art directions the client can
   *  compare live: tapping the agent-home header avatar cycles every slot
   *  through the record's own art and these, in order) */
  agentAltSrc?: string | string[]
  /** What a positive confirmation toast is filled with. "success" (the default,
   *  and the rule for every demo) keeps the semantic green, so a blue or orange
   *  brand still confirms in green. "brand" is for a deploy whose brand is ITSELF
   *  green: two greens a few degrees apart on one screen read as a muddy mistake
   *  rather than as a distinction (Bal, 2026-08-27). Deploy-level, never a fork. */
  positiveTone?: "success" | "brand"
  /** THE CLIENT'S OWN ICONS (2026-10-06): their drawings keyed by the house
   *  names, registered over the house set while this build is worn (icons.ts
   *  registerIconSet). A name the set lacks still draws the house glyph. Part
   *  of the brand, like the font and the hue: a property of the deploy. */
  icons?: Partial<Record<IconName, IconGlyph>>
  // Overrides the demo identity's generic sites so the client build shows the
  // real portfolio. Omit to keep the generic default sites.
  sites?: DemoSite[]
}

// ★ THE RECORDS THEMSELVES LIVE ONE FILE PER CLIENT, in ./client-records
// (2026-09-28), with the list of them in ./client-records/index.ts. They used
// to sit here in one table. A client's build can now be cut out of the workshop
// by taking its own file and nobody else's, which is what
// scripts/client-copy.mjs does.
export { CLIENTS }

// The hosts where the PUBLIC demo lives. No client build is ever worn on them.
const PUBLIC_DEMO_HOSTS = new Set(["demo.onboardingloop.ai", "map.onboardingloop.ai"])

/* ★ WHERE `?client=<id>` IS HONORED (2026-09-28). It is a way to preview a
   client build on localhost without editing hosts, and only that: honored on
   every host, it would open a client's build on a host that has no password
   to pass. So:

     the public demo's hosts      never. The public demo wears no client.
     a client's own host          that client's builds only (the [client] host
                                  carries the portal at its root and the agency
                                  demo at ?client=[client]; both are [client]'s)
     anywhere else                as before: localhost, and the generated
                                  preview addresses, which middleware.ts locks
                                  behind a password by default

   This narrows what a LINK can open. It does not make a client's content
   secret: every record and preset on a branch ships in that branch's bundle.
   A confidential client's content stays off `main` for that reason. */
function mayWear(host: string, pinned: ClientBrand | null, asked: ClientBrand): boolean {
  if (PUBLIC_DEMO_HOSTS.has(host)) return false
  if (pinned) return pinned.name === asked.name
  return true
}

// Resolve the client brand for this deploy, or null for the public demo. Order:
// a `?client=<id>` param wins where it is honored (see above), then a pinned
// client host. A non-null result means: client mode — force the preset, lock
// the picker, hide Customize, apply the brand, persist nothing.
export function resolveClient(
  hostname: string | null | undefined,
  clientParam?: string | null
): ClientBrand | null {
  const host = (hostname ?? "").trim().toLowerCase()
  const pinned = CLIENTS[CLIENT_HOSTS[host]] ?? null
  const asked = CLIENTS[(clientParam ?? "").trim().toLowerCase()] ?? null
  if (asked && mayWear(host, pinned, asked)) return asked
  return pinned
}

import type { DemoPreset } from "./types"
import { analyticsPreset } from "./analytics"
import { projectMgmtPreset } from "./project-mgmt"
import { healthPreset } from "./health"
import { financePreset } from "./finance"
import { crmPreset } from "./crm"

// ★ WRITTEN BY THE COPY COMMAND, afresh on every copy. The demo contents THIS copy holds.
// Changes made here are lost with the next copy: describe the change instead of
// sending it as a patch.

// The demo's contents, ordered for the picker. A preset is CONTENT only: the
// brand is resolved by the deploy (the visitor's Customize choices, or a client
// record in client-records/).
export const PRESET_LIST: DemoPreset[] = [analyticsPreset, projectMgmtPreset, healthPreset, financePreset, crmPreset]

// Loadable by id (a client record's presetId) but never offered in the picker.
const HIDDEN_PRESETS: DemoPreset[] = []

export const PRESETS: Record<string, DemoPreset> = Object.fromEntries(
  [...PRESET_LIST, ...HIDDEN_PRESETS].map((p) => [p.id, p])
)

export const DEFAULT_PRESET_ID = analyticsPreset.id

// Resolve a raw ?saas= value to a known preset id, falling back to the default
// when it's missing or unrecognized.
export function resolvePresetId(raw: string | null | undefined): string {
  const id = (raw ?? "").trim().toLowerCase()
  return PRESETS[id] ? id : DEFAULT_PRESET_ID
}

export type { DemoPreset } from "./types"

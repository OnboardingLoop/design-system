import type { ClientBrand } from "../clients"


// ★ WRITTEN BY THE COPY COMMAND, afresh on every copy. The client records THIS copy holds.
// Changes made here are lost with the next copy: describe the change instead of
// sending it as a patch.

const ALL: { records: ClientBrand[]; hosts: Record<string, string> }[] = []

export const CLIENTS: Record<string, ClientBrand> = Object.fromEntries(
  ALL.flatMap((c) => c.records).map((r) => [r.id, r])
)

// A custom domain pins the demo to one client (its preset AND its brand).
export const CLIENT_HOSTS: Record<string, string> = Object.assign({}, ...ALL.map((c) => c.hosts))

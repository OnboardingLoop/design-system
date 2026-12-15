/* ============================================================
   dev-ports: which ports THIS working folder's two dev servers run on.

   The repo is checked out in more than one folder at a time, one folder per
   track of work (DEPLOY.md, "Working in parallel folders"). Every folder runs
   the same two servers, the styleguide/demo (vite) and the site (astro), so
   each folder needs its own pair of ports or the second one to start would
   either fail or, worse, quietly move to the next free port and leave nobody
   sure which folder a browser tab is showing.

   A folder names its ports in `.env.local` at its root (gitignored, so it is a
   fact about the folder and never about the branch):

     STYLEGUIDE_PORT=5273
     SITE_PORT=4430

   No file, or no line for a server, means the house defaults: 5173 and 4330,
   which is what the main folder has always run on. The same two names in the
   shell's environment win over the file, for a one-off.

   ONE reader, imported by everything that needs the answer: vite.config.ts,
   site/astro.config.mjs, and the scripts that drive a running dev server
   (check-chrome-parity and the capture scripts). A script that kept its own
   hard-coded 4330 would test the MAIN folder's site from inside another
   folder and report on the wrong code.
   ============================================================ */
import { existsSync, readFileSync } from "node:fs"
import { dirname, resolve } from "node:path"
import { fileURLToPath } from "node:url"

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..")
const NAMES = { STYLEGUIDE_PORT: "styleguide", SITE_PORT: "site" }

function read() {
  const ports = { styleguide: 5173, site: 4330 }
  const file = resolve(ROOT, ".env.local")
  const lines = existsSync(file) ? readFileSync(file, "utf8").split("\n") : []
  for (const name of Object.keys(NAMES)) lines.push(`${name}=${process.env[name] ?? ""}`)
  for (const line of lines) {
    const m = line.match(/^\s*(STYLEGUIDE_PORT|SITE_PORT)\s*=\s*(\d+)\s*$/)
    if (m) ports[NAMES[m[1]]] = Number(m[2])
  }
  return ports
}

/** @type {{ styleguide: number, site: number }} */
export const DEV_PORTS = read()
export const STYLEGUIDE_ORIGIN = `http://localhost:${DEV_PORTS.styleguide}`
export const SITE_ORIGIN = `http://localhost:${DEV_PORTS.site}`

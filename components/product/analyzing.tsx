import * as React from "react"

import { cn } from "@/lib/utils"
import { DoodleLottie } from "./doodle"

// The "working on it" mark for skeleton cards: the DS rocket motif (the
// doodle firework, launching) looping over an "Analyzing…" label. The motif is
// ink-outlined with the brand as its fill (colored in kit.css via the
// .primary/.secondary lottie classes), so it re-skins with the deploy.
// The Lottie itself (intro once, then loop) is the shared doodle (doodle.tsx).

/** the bare rocket Lottie (intro once, then loop) — the skeleton cards wrap it
 *  with the "Analyzing…" label; the launcher's hero band mounts it alone */
function RocketLottie({ className }: { className?: string }) {
  return <DoodleLottie name="rocket" className={className} />
}

function AnalyzingRocket({ label = "Analyzing…", className }: { label?: React.ReactNode; className?: string }) {
  return (
    <div className={cn("bp-analyzing", className)}>
      <RocketLottie className="bp-analyzing__rocket" />
      <div className="bp-analyzing__label">{label}</div>
    </div>
  )
}

export { AnalyzingRocket, RocketLottie }

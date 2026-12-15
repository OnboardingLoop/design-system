import type * as React from "react"

import type { LauncherApi } from "@/components/product/launcher-engine"

// ============================================================================
// Launcher guards — the small watchdogs every milestone flow needs so a modal
// can never strand the demo (the playbook's "un-strandable" rule):
//
//   whenModalLeft     fire once the CURRENT message modal has been left by ANY
//                     means (its own button, the X, Escape) — chain the next
//                     beat (a coach, the next modal, a chat collapse) off this,
//                     never off the button alone.
//   afterLauncherIdle fire once the launcher has settled back into its resting
//                     pill — a morph that is still running swallows the next
//                     openModal, so always wait before rising into another.
//
// Both poll the launcher's state (the flows they guard live outside React).
// [client] carries its own tokened variant (whenModalDismissed) for flows
// whose X-dismiss routes to a different default than its buttons.
// ============================================================================

export function whenModalLeft(launcher: React.RefObject<LauncherApi | null>, cb: () => void) {
  let seen = false
  const poll = window.setInterval(() => {
    const st = launcher.current?.state
    if (st === "modal") seen = true
    else if (seen) {
      window.clearInterval(poll)
      cb()
    }
  }, 250)
  window.setTimeout(() => window.clearInterval(poll), 10 * 60_000)
}

/* fire once a coach tooltip has been LEFT by any means — its close button, the
   6s ring running out, Escape, or another state taking the launcher. Anything
   the coach was holding open for itself (the portal's nav store switcher) is
   put back from here, never from the button alone. `cb` runs at most once, and
   it also runs if the coach never appeared at all, so a tooltip that failed to
   open can never leave a dropdown pinned. */
export function whenCoachLeft(launcher: React.RefObject<LauncherApi | null>, cb: () => void) {
  let seen = false
  let done = false
  const finish = () => {
    if (done) return
    done = true
    window.clearInterval(poll)
    cb()
  }
  const poll = window.setInterval(() => {
    const st = launcher.current?.state
    if (st === "coach") seen = true
    else if (seen) finish()
  }, 200)
  window.setTimeout(finish, 20_000)
}

export function afterLauncherIdle(launcher: React.RefObject<LauncherApi | null>, cb: () => void) {
  const poll = window.setInterval(() => {
    const L = launcher.current
    if (!L || L.state !== "default") return
    window.clearInterval(poll)
    window.setTimeout(cb, 420)
  }, 100)
  window.setTimeout(() => window.clearInterval(poll), 10_000)
}

/* Open a launcher message modal even when a hover coach holds (or is racing
   to hold) the launcher — a modal outranks a coach. openModal no-ops from the
   coach state and mid-morph, so: dismiss any coach, open from the resting
   pill, then CONFIRM the modal actually took; a coach that re-armed in the
   same beat (hover re-arms an unseen coach) is dismissed and the open
   retried. `open` must be the showMessage call. */
export function riseOverCoach(launcher: React.RefObject<LauncherApi | null>, open: () => void, attempts = 8) {
  const step = (left: number) => {
    const L = launcher.current
    if (!L || left <= 0 || L.state === "modal") return
    if (L.state === "coach") L.dismissCoach()
    if (L.state === "default") {
      open()
      window.setTimeout(() => {
        const l2 = launcher.current
        if (l2 && l2.state !== "modal") step(left - 1)
      }, 500)
      return
    }
    window.setTimeout(() => step(left - 1), 350)
  }
  step(attempts)
}

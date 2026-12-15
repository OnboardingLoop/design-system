import * as React from "react"

import type { IconName } from "@/components/base/icon"

// ============================================================================
// createLiveStore — the one state pattern every scripted demo shares: a module
// store + useSyncExternalStore, because the WRITERS live outside React (a boot
// timeline's timers, a conversation script). A preset makes one per demo:
//
//   const live = createLiveStore({ pct: 0, started: false, context: [] })
//   live.patch({ started: true })           // from the boot script
//   const state = live.use()                // from any component
//
// The Context Engine helpers cover the standard "rows build up while the agent
// works" shape (see ContextRows): open a row at 0, bump it per delivery, set
// the true count when the task's result lands.
// ============================================================================

export type LiveContextItem = { icon: IconName; label: string; count: number }

export type LiveStore<T> = {
  get: () => T
  /** merge a partial (or updater) into the state and notify subscribers */
  patch: (patch: Partial<T> | ((s: T) => Partial<T>)) => void
  /** back to the initial state (a boot script's first act) */
  reset: () => void
  /** React subscription — safe to call from any component */
  use: () => T
  subscribe: (listener: () => void) => () => void
}

// DEV ONLY: a Vite hot update re-executes every module below the nearest React
// boundary (DemoApp), which would re-create these stores and wipe a running
// demo mid-report. Stores made with an `hmrKey` park their live state on the
// module's hot-data bag and pick it back up on re-execution, so an edit while
// a demo runs never resets it. Production has no import.meta.hot: a no-op.
type HotBag = { liveStores?: Record<string, { state: unknown }> }
const hotBag = (): HotBag | null => (import.meta.hot ? (import.meta.hot.data as HotBag) : null)

export function createLiveStore<T>(initial: T, hmrKey?: string): LiveStore<T> {
  const bag = hmrKey ? hotBag() : null
  const kept = bag?.liveStores?.[hmrKey!]
  let state = (kept ? (kept.state as T) : initial) ?? initial
  const remember = () => {
    if (!bag || !hmrKey) return
    bag.liveStores = bag.liveStores ?? {}
    bag.liveStores[hmrKey] = { state }
  }
  remember()
  const listeners = new Set<() => void>()
  const emit = () => listeners.forEach((l) => l())
  const subscribe = (l: () => void) => {
    listeners.add(l)
    return () => {
      listeners.delete(l)
    }
  }
  const get = () => state
  return {
    get,
    patch(patch) {
      state = { ...state, ...(typeof patch === "function" ? patch(state) : patch) }
      remember()
      emit()
    },
    reset() {
      state = initial
      remember()
      emit()
    },
    use: () => React.useSyncExternalStore(subscribe, get),
    subscribe,
  }
}

/* ---- Context Engine rows on top of a live store ----------------------------
   For stores whose state carries `context: LiveContextItem[]` (the sub-nav's
   Context Engine group). Returns the three verbs the task beats speak — the
   same trio the ContextSink in _task-beats expects. */
export function makeContextRows<T extends { context: LiveContextItem[] }>(store: LiveStore<T>) {
  /** add a row, or set an existing row's count (matched by label) */
  const set = (icon: IconName, label: string, count: number) => {
    store.patch((s) => {
      const i = s.context.findIndex((x) => x.label === label)
      return {
        context:
          i < 0
            ? [...s.context, { icon, label, count }]
            : s.context.map((x, j) => (j === i ? { ...x, count } : x)),
      } as Partial<T>
    })
  }
  return {
    set,
    /** open a task's slot at 0 the moment the agent starts on it */
    open: (icon: IconName, label: string) => {
      if (!store.get().context.some((x) => x.label === label)) set(icon, label, 0)
    },
    /** +1 (creating at 1) — a little in-flight check landing */
    bump: (icon: IconName, label: string) => {
      const row = store.get().context.find((x) => x.label === label)
      set(icon, label, (row?.count ?? 0) + 1)
    },
  }
}

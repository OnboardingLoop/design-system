import * as React from "react"

import type { IconName } from "@/components/base/icon"
import { TaskBar, TaskChecks } from "@/components/product/task-beat"
import { flyCheckToContext, flyToContext, type CtxRef } from "./_context-fly"

// ============================================================================
// Task beats — the conversation widgets a scripted demo's agent works through.
// ONE beat = a message, then visible work, then a result line that flies over
// into the Context Engine.
//
// ★ THE BEAT ITSELF IS A DESIGN-SYSTEM COMPONENT NOW (2026-08-30):
// components/product/task-beat.tsx owns the filling bar, the self-ticking
// checklist and the result line, because the marketing site's onboarding check
// runs the identical beat and a second copy of it is the drift this repo exists
// to stop. What is left in THIS file is the only part that is genuinely the
// demo's: the Context Engine. A design-system component may not know that a
// Context Engine exists, so it exposes `onTick` / `onFinish` (each handed the
// node that just landed) and the wrappers below hang the flights off them.
//
//   TaskWidget        a progress bar filling over `duration`, sending a little
//                     check to the engine at the 35% / 70% milestones
//   ChecksTaskWidget  the agent's to-do card ticking itself off row by row,
//                     each tick sending its own little check over
//
// Both OPEN their Context Engine slot at 0 on mount (the deliveries have a
// visible destination from the first check), bump it per delivery, and let the
// final result fly set the true count. The store side is a ContextSink — the
// exact trio `makeContextRows` (_live-store.ts) returns, so a preset wires
// `sink={myContextRows}` and everything lands in its own live store.
//
// FactsWidget / KnowledgeWidget dress a summary beat's result: live counters
// and per-area confidence bars (an honest zero is often the pitch).
// Styling: .bp-task in components/kit.css, .pv-facts / .pv-know in demo.css.
// ============================================================================

export type ContextSink = {
  open: (icon: IconName, label: string) => void
  bump: (icon: IconName, label: string) => void
  set: (icon: IconName, label: string, count: number) => void
}

/* ONE conversation beat: the DS <TaskBar>, plus the Context Engine flights the
   demo hangs off its two seams. */
export function TaskWidget({
  label,
  duration,
  result,
  ctx,
  sink,
  resultNode,
  onGrow,
}: {
  label: string
  duration: number
  result?: string
  /** the Context Engine row this task feeds (omit for a pure summary beat) */
  ctx?: CtxRef
  sink?: ContextSink
  resultNode?: React.ReactNode
  onGrow?: () => void
}) {
  React.useEffect(() => {
    // the task OPENS its Context Engine slot the moment it starts working, so
    // the deliveries have a visible destination from the first check
    if (ctx && sink) sink.open(ctx.icon, ctx.label)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- ctx/sink are stable task constants
  }, [])
  return (
    <TaskBar
      label={label}
      duration={duration}
      result={result}
      milestones={[0.35, 0.7]}
      // milestones crossed mid-bar each send a little check over to the engine —
      // the task visibly delivers as it works, not only at the end
      onTick={(_f, bar) => {
        if (ctx && sink && bar) flyCheckToContext(bar, ctx.label, () => sink.bump(ctx.icon, ctx.label))
      }}
      onFinish={(el) => {
        onGrow?.()
        if (ctx && sink && el) {
          flyToContext(el, ctx.label, (result ?? ctx.label).split(" · ")[0], () =>
            sink.set(ctx.icon, ctx.label, ctx.count)
          )
        }
      }}
    >
      {resultNode}
    </TaskBar>
  )
}

/* ONE conversation beat, checklist flavor: the DS <TaskChecks>, wired to the
   same Context Engine flights. */
export function ChecksTaskWidget({
  title,
  items,
  stepMs,
  result,
  ctx,
  sink,
  onGrow,
}: {
  title: string
  items: string[]
  stepMs: number
  result?: string
  ctx?: CtxRef
  sink?: ContextSink
  onGrow?: () => void
}) {
  React.useEffect(() => {
    // open the Context Engine slot up front (see TaskWidget)
    if (ctx && sink) sink.open(ctx.icon, ctx.label)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- ctx/sink are stable task constants
  }, [])
  return (
    <TaskChecks
      title={title}
      items={items}
      stepMs={stepMs}
      result={result}
      onTick={(_i, row) => {
        onGrow?.()
        // every row that just ticked sends its own little check to the engine
        if (ctx && sink && row) flyCheckToContext(row, ctx.label, () => sink.bump(ctx.icon, ctx.label))
      }}
      onFinish={(el) => {
        if (ctx && sink && el) {
          flyToContext(el, ctx.label, (result ?? ctx.label).split(" · ")[0], () =>
            sink.set(ctx.icon, ctx.label, ctx.count)
          )
        }
      }}
    />
  )
}

/* counters that keep ticking up in place while the agent works — pass live
   values from the demo's store ("33 facts learned · 12 pages mapped · …") */
export function FactsWidget({ cells }: { cells: { n: number; label: string }[] }) {
  return (
    <div className="pv-facts">
      {cells.map((c) => (
        <div key={c.label} className="pv-facts__cell">
          <span className="pv-facts__n">{c.n}</span>
          <span className="pv-facts__label">{c.label}</span>
        </div>
      ))}
    </div>
  )
}

/* "what the agent knows now" — per-area confidence bars that fill on mount.
   An honest zero row is often the pitch (the portal's "Visitor behavior 0%"). */
export function KnowledgeWidget({ rows }: { rows: { label: string; pct: number }[] }) {
  const [on, setOn] = React.useState(false)
  React.useEffect(() => {
    const t = window.setTimeout(() => setOn(true), 80)
    return () => window.clearTimeout(t)
  }, [])
  return (
    <div className="pv-know">
      {rows.map((r, i) => (
        <div key={r.label} className="pv-know__row">
          <div className="pv-know__head">
            <span className="pv-know__label">{r.label}</span>
            <span className="pv-know__pct">{r.pct}%</span>
          </div>
          <span className="pv-know__track">
            <span
              className="pv-know__fill"
              style={{ width: on ? `${r.pct}%` : 0, transitionDelay: `${i * 120}ms` }}
            />
          </span>
        </div>
      ))}
    </div>
  )
}

/* ---- scheduling helpers for a boot timeline -------------------------------
   A demo's task list is data; the timeline just walks it. */
export type TaskBeat =
  | { kind: "bar"; say: string; label: string; dur: number; result: string; ctx: CtxRef }
  | { kind: "checks"; say: string; label: string; items: string[]; stepMs: number; result: string; ctx: CtxRef }

/** how long a beat takes on the timeline (bar duration, or the checklist walk) */
export const taskBeatDur = (t: TaskBeat) => (t.kind === "bar" ? t.dur : 500 + t.items.length * t.stepMs + 350)

import * as React from "react"
import { createPortal } from "react-dom"
import lottie from "lottie-web"

import { cn } from "@/lib/utils"
import { createConvo, type ConvoApi, type BubbleLink, type Speaker } from "./convo-engine"
import { THINK_MARKS, type ThinkMark } from "./think-marks"
import { mountDoodle } from "./doodle"
import type { Attachment } from "./attach-chip"
const bulbData: unknown = null // the animation is left out of the public copy

// The default thinking indicator: the design-system bulb Lottie. bulb.json wraps the
// raw animation in `.data` with intro/loop frame markers — it plays the intro (reveals),
// then loops while the agent thinks, before the reply morphs in. Mounted into the
// engine's bulb slot; destroyed when the reply arrives.
const BULB = bulbData as unknown as {
  data: object
  introStart: number
  introEnd: number
  loopStart: number
  loopEnd: number
}
function mountBulb(container: HTMLElement) {
  if (!BULB) {
    container.style.display = "none"
    return () => {}
  }
  const anim = lottie.loadAnimation({
    container,
    renderer: "svg",
    loop: false,
    autoplay: false,
    animationData: BULB.data,
  })
  const onDom = () => anim.playSegments([BULB.introStart, BULB.introEnd], true)
  const onComplete = () => {
    if (!anim.loop) {
      anim.loop = true
      anim.playSegments([BULB.loopStart, BULB.loopEnd], true)
    }
  }
  anim.addEventListener("DOMLoaded", onDom)
  anim.addEventListener("complete", onComplete)
  return () => anim.destroy()
}

// The live conversation. Wraps the imperative build-out engine (convo-engine.ts,
// ported from BPConvo) in a React surface. It runs in TWO modes:
//   • declarative — pass a `script`; it auto-plays user turns, agent thinking ->
//     reply, and answer widgets (real React components portaled into the node the
//     engine builds, whose pick echoes back as a user chip). This is the styleguide
//     demo path.
//   • host-driven — pass an `apiRef` and no `script`; it starts empty and the host
//     drives live turns via the imperative handle (user / think / ask) and persists
//     history via snapshot / restore. This is how the starter's col-4 chat panel
//     drives a live, resumable conversation.
// Reduced motion collapses every build to an instant swap (handled in the engine).

export type ConvoStep =
  | { role: "user"; text: string }
  | { role: "agent"; say: string | string[] }
  | { role: "agent"; think: string | string[]; loops?: number }
  | {
      role: "agent"
      think: string | string[]
      loops?: number
      /** render a React answer widget; call done(echo) to advance + echo the pick */
      widget: (done: (echo: string) => void) => React.ReactNode
    }

// the imperative handle exposed via `apiRef` (host-driven mode)
export type ConversationHandle = {
  clear(): void
  user(text: string, attachments?: Attachment[]): void
  /** `who` = this ONE row is spoken by somebody other than the thread's agent
   *  (an AI assistant's auto-reply before a person picks up) */
  say(paras: string | string[], link?: BubbleLink, who?: Speaker): void
  /** `chain: true` = the agent is continuing its OWN turn, so no elapsed
   *  divider is drawn and chat.css threads the two rows with its dashed
   *  connector instead. See the note in convo-engine's thinkSay. */
  /** `paras` can be a PROMISE: a live reply still being fetched. The agent
   *  keeps thinking until it lands (see convo-engine's thinkSay). */
  think(
    paras: string | string[] | Promise<string | string[]>,
    opts?: {
      loops?: number
      settle?: number
      chain?: boolean
      /** the WAITING MARK for this turn (think-marks.ts): "radar" while a
       *  person is being paged, "writing" while that person types. It carries
       *  its own label and its own elapsed verbs. */
      mark?: ThinkMark
      /** override the mark's own label ("Pinging…") */
      label?: string
      /** this turn's whole beat in ms; wins over the agent's `thinkMs` */
      ms?: number
      /** a link handed over INSIDE the bubble, under the copy. It is part of
       *  what was just said, so it sits in the same border rather than in a
       *  widget below (see BubbleLink in convo-engine). */
      link?: BubbleLink
      /** this turn is spoken by somebody other than the thread's agent */
      who?: Speaker
    }
  ): Promise<void>
  /** mount a React answer widget under the last agent bubble; resolves with the
   *  pick, echoing it back as a user chip unless `echo:false` */
  ask(
    render: (done: (echo: string) => void) => React.ReactNode,
    opts?: { echo?: boolean }
  ): Promise<string>
  /** mount a React block that nobody has to answer.
   *
   *  By default it goes at the end of the THREAD, flush with its left edge — a
   *  lead-in like the portal's intake recap, which belongs to the conversation
   *  rather than to any one turn.
   *
   *  `under: true` mounts it inside the last agent bubble's row instead, where
   *  an answer widget goes: inset to the bubble's own left edge and tucked up
   *  against it, so it reads as part of what was just said. That is the seat for
   *  buttons a closing message is offering (2026-08-30) — the difference between
   *  `ask` and this is only that nothing is waiting on a reply. */
  widget(render: () => React.ReactNode, opts?: { under?: boolean }): void
  /** freeze the current thread to static HTML (animations neutralized) */
  snapshot(): string
  /** replace the thread with a frozen snapshot (no rebuild — a restored chat just appears) */
  restore(html: string): void
  /** ★ PARK THE THREAD, LIVE (2026-10-16). Takes every row and widget out
   *  of the panel and keeps them, as they are, under `id`: the real nodes,
   *  the React widgets still mounted in them (a Save, a question's rows, a
   *  card filling), the engine's place in the thread. The panel is empty
   *  afterwards, ready for another conversation. `unpark(id)` puts it all
   *  back exactly as it was, nothing rebuilt and nothing replayed; it
   *  returns false when nothing is parked under that id.
   *
   *  A snapshot (above) is a frozen copy: fine for reading, dead to click.
   *  Rebuilding from a script replays the thinking and the typing, which
   *  reads as the work being done again (Bal, 2026-10-16: "you have to sit
   *  there watching it do the rebuild, thinking it's scoring the product
   *  again"). Parking is the third way: the conversation simply waits
   *  where it was. The host keeps the last few (PARKED_MAX); a thread
   *  parked while its agent is still writing is the host's to avoid. */
  park(id: string): void
  unpark(id: string): boolean
  /** drop a parked thread (its chat was archived) */
  forget(id: string): void
  /** ease to the bottom and follow it again (a host that scrolled elsewhere hands the follow back) */
  scrollToBottom(): void
  /** ease the thread to a scroll offset (a message's top); the follow pauses until scrollToBottom */
  scrollTo(top: number, ms?: number): void
}

type WidgetMount = { id: number; node: HTMLElement; el: React.ReactNode }

type ConversationProps = {
  avatar: string
  name?: string
  role?: string
  userName?: string
  /** the user's avatar as HTML; the guest when omitted (ConvoOptions.userAvatar) */
  userAvatar?: string
  /** declarative mode: a scripted conversation that auto-plays on mount */
  script?: ConvoStep[]
  thinking?: "bulb" | "dots"
  /** the thinking marks to cycle, one per turn (think-marks.ts THINK_CYCLE);
   *  none = the bulb every turn */
  thinkingCycle?: ThinkMark[]
  /** the agent's own thinking cadence: how long a standard `think()` beat runs
   *  end to end, in ms. Omit for the engine's own ~3s — see ConvoOptions. */
  thinkMs?: number
  /** host-driven mode: receive the imperative handle */
  apiRef?: React.Ref<ConversationHandle>
  /** show a Replay control below the thread (declarative mode) */
  controls?: boolean
  className?: string
  /** padding etc. for the inner .bp-chat scroller */
  chatClassName?: string
  /** the attachment chips' glyph (paperclip by default; a preset that frames
   *  attaching as editing-through-chat passes "pencil") */
  attachIcon?: "paperclip" | "pencil"
  /** THE LEAD (2026-10-11): a React block at the TOP of the thread, above
   *  every turn, that the thread scrolls with: the thing a conversation is
   *  about (the Onboarding Map opens a step's details here, and typing
   *  starts the conversation under it). The engine owns the thread's DOM and
   *  clears it wholesale, so the lead lives in a node of its own that is put
   *  back first whenever the engine empties the thread; a snapshot leaves it
   *  out, so a saved thread is the conversation alone. */
  lead?: React.ReactNode
}

// Neutralize the build animations on a rendered thread so a re-inserted snapshot
// doesn't replay them, and collapse each bubble's per-line reveal spans back to
// flowing text so a restored chat re-wraps when its column resizes. Mirrors the
// vanilla starter's freeze() + the engine's reflowBubble().
function freeze(html: string) {
  const tmp = document.createElement("div")
  tmp.innerHTML = html
  settle(tmp)
  return tmp.innerHTML
}
/* the same on a LIVE tree (park): a row taken out of the document and put
   back would replay its build-in, so the animations come off before it goes */
function settle(root: HTMLElement) {
  root.querySelectorAll(".bp-bubble p").forEach((p) => {
    const lines = p.querySelectorAll(".bp-line__in")
    if (!lines.length) return
    // the engine keeps the verbatim copy on the node (data-txt): restore it —
    // a join can never reconstruct trimmed spaces (per-char splits corrupt)
    const orig = p.getAttribute("data-txt")
    p.textContent = orig != null ? orig : Array.from(lines, (s) => s.textContent).join(" ")
    p.removeAttribute("data-txt")
  })
  const all = [root, ...Array.from(root.querySelectorAll<HTMLElement>("*"))]
  all.forEach((el) => {
    el.classList.remove("bp-anim-in", "bp-anim-rise", "bp-anim-line")
    el.style.animation = "none"
    el.style.animationDelay = ""
    if (
      el.classList.contains("bp-line__in") ||
      el.classList.contains("bp-elapsed__line") ||
      el.classList.contains("bp-elapsed__txt")
    ) {
      el.style.opacity = "1"
      el.style.transform = "none"
    }
    if (el.classList.contains("bp-line")) el.style.overflow = "visible"
  })
}
/** how many parked threads a panel keeps; the oldest goes when one more comes */
const PARKED_MAX = 4
type Parked = { nodes: Node[]; widgets: WidgetMount[]; last: HTMLElement | null }

function Conversation({
  avatar,
  name,
  role,
  userName,
  userAvatar,
  script,
  thinking = "bulb",
  thinkingCycle,
  thinkMs,
  apiRef,
  controls = false,
  className,
  chatClassName = "px-5 py-4",
  attachIcon,
  lead,
}: ConversationProps) {
  const chatRef = React.useRef<HTMLDivElement>(null)
  /* the lead's own node: React renders into it through a portal, the engine
     never owns it, and it is kept first in the thread */
  const [leadNode] = React.useState(() => (typeof document === "undefined" ? null : Object.assign(document.createElement("div"), { className: "bp-chat__lead" })))
  const hasLead = lead != null && lead !== false
  React.useEffect(() => {
    const el = chatRef.current
    if (!el || !leadNode) return
    if (!hasLead) {
      leadNode.remove()
      return
    }
    const seat = () => {
      if (el.firstChild !== leadNode) el.insertBefore(leadNode, el.firstChild)
    }
    seat()
    const mo = new MutationObserver(seat)
    mo.observe(el, { childList: true })
    return () => {
      mo.disconnect()
      leadNode.remove()
    }
  }, [hasLead, leadNode])
  const engineRef = React.useRef<ConvoApi | null>(null)
  /* THE WIDGETS, LIVE AND PARKED, IN ONE STATE (2026-10-16): a widget moving
     from the live list to a parked one (park) or back (unpark) has to move
     in ONE update, or for one render it is in neither list: unmounted, then
     mounted again with its effects run from the top (a file card saved its
     step twice, and the step's modal came back). The ref is the same value,
     kept in step synchronously, so a second call in the same tick reads what
     the first one did. */
  const mountsRef = React.useRef<{ live: WidgetMount[]; parked: WidgetMount[] }>({ live: [], parked: [] })
  const [mounts, setMountsState] = React.useState(mountsRef.current)
  const setMounts = React.useCallback((fn: (m: { live: WidgetMount[]; parked: WidgetMount[] }) => { live: WidgetMount[]; parked: WidgetMount[] }) => {
    mountsRef.current = fn(mountsRef.current)
    setMountsState(mountsRef.current)
  }, [])
  /* the threads parked (park / unpark): their widgets stay portaled into
     their own, detached, nodes, so what is in them lives on */
  const parked = React.useRef(new Map<string, Parked>())
  const [runId, setRunId] = React.useState(0)
  const widgetSeq = React.useRef(0)

  // append a host-rendered widget node and portal the React widget into it;
  // resolves with the echo string once the widget calls done()
  const askWidget = React.useCallback(
    (render: (done: (echo: string) => void) => React.ReactNode, engine?: ConvoApi) =>
      new Promise<string>((resolve) => {
        const e = engine || engineRef.current
        if (!e) return resolve("")
        const node = document.createElement("div")
        node.className = "bp-answer"
        e.mountUnderLast(node)
        const id = ++widgetSeq.current
        const done = (echo: string) => {
          node.classList.add("is-done")
          resolve(echo)
        }
        const el = render(done)
        setMounts((m) => ({ ...m, live: [...m.live, { id, node, el }] }))
      }),
    [setMounts]
  )

  React.useEffect(() => {
    const el = chatRef.current
    if (!el) return
    const run = { cancelled: false, timers: new Set<number>() }
    const engine: ConvoApi = createConvo(el, {
      avatar,
      name,
      role,
      userName,
      userAvatar,
      thinking,
      thinkingCycle,
      thinkMs,
      attachIcon,
      /* EVERY MARK IS A LOTTIE, and this is where the engine gets them: it
         hands back the mark a turn asked for (think-marks.ts) and React mounts
         the matching artwork. The bulb keeps its own loader because its JSON
         lives here rather than in the doodle set. */
      mountBulb:
        thinking === "dots"
          ? undefined
          : (el, mark) => {
              const doodle = THINK_MARKS[mark]?.doodle
              return doodle ? mountDoodle(el, doodle) : mountBulb(el)
            },
    })
    engineRef.current = engine
    engine.clear()
    setMounts((m) => ({ ...m, live: [] }))

    const sleep = (ms: number) =>
      new Promise<void>((resolve) => {
        const t = window.setTimeout(() => {
          run.timers.delete(t)
          resolve()
        }, ms)
        run.timers.add(t)
      })

    const play = async (steps: ConvoStep[]) => {
      for (const step of steps) {
        if (run.cancelled) return
        if (step.role === "user") {
          engine.user(step.text)
          await sleep(560)
        } else if ("say" in step) {
          engine.say(step.say)
          await sleep(760)
        } else if ("widget" in step) {
          await engine.thinkSay(step.think, { loops: step.loops })
          if (run.cancelled) return
          const echo = await askWidget(step.widget, engine)
          if (run.cancelled) return
          engine.user(echo)
          await sleep(560)
        } else {
          await engine.thinkSay(step.think, { loops: step.loops })
          await sleep(560)
        }
      }
    }
    if (script) play(script)

    return () => {
      run.cancelled = true
      run.timers.forEach((t) => clearTimeout(t))
      engine.destroy()
      engineRef.current = null
    }
    // (the avatar is NOT a dependency: a swap updates the live engine below,
    // it never rebuilds the thread)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [name, role, userName, userAvatar, script, thinking, thinkingCycle, thinkMs, attachIcon, runId, askWidget])

  // an avatar swap while the thread is up: the engine repaints its rows in place
  React.useEffect(() => {
    engineRef.current?.setAvatar(avatar)
  }, [avatar])

  React.useImperativeHandle(
    apiRef,
    (): ConversationHandle => ({
      clear() {
        engineRef.current?.clear()
        setMounts((m) => ({ ...m, live: [] }))
      },
      user(text, attachments) {
        engineRef.current?.user(text, attachments)
      },
      say(paras, link, who) {
        engineRef.current?.say(paras, link, who)
      },
      think(paras, opts) {
        return engineRef.current?.thinkSay(paras, opts).then(() => {}) ?? Promise.resolve()
      },
      async ask(render, opts) {
        const echo = await askWidget(render)
        if (opts?.echo !== false) engineRef.current?.user(echo)
        return echo
      },
      widget(render, opts) {
        const e = engineRef.current
        if (!e) return
        const node = document.createElement("div")
        node.className = opts?.under ? "bp-answer" : "bp-lead"
        if (opts?.under) e.mountUnderLast(node)
        else e.mountBlock(node)
        const id = ++widgetSeq.current
        const el = render()
        setMounts((m) => ({ ...m, live: [...m.live, { id, node, el }] }))
      },
      snapshot() {
        const el = chatRef.current
        if (!el) return ""
        /* the lead is what the thread was about, not part of it */
        const copy = el.cloneNode(true) as HTMLElement
        copy.querySelector(":scope > .bp-chat__lead")?.remove()
        return freeze(copy.innerHTML)
      },
      restore(html) {
        setMounts((m) => ({ ...m, live: [] }))
        engineRef.current?.clear()
        const el = chatRef.current
        if (el) {
          el.innerHTML = html
          el.scrollTop = el.scrollHeight
        }
      },
      park(id) {
        const el = chatRef.current
        const e = engineRef.current
        if (!el || !e) return
        /* the lead is the panel's, not the thread's: it stays */
        const nodes = Array.from(el.childNodes).filter((n) => !(n instanceof HTMLElement && n.classList.contains("bp-chat__lead")))
        const was = parked.current.get(id)
        /* an empty panel parked over a thread already kept under this id
           (a host putting the same conversation away twice in one event):
           there is nothing here to keep, and what is kept stays */
        if (!nodes.length && was) return
        nodes.forEach((n) => {
          if (n instanceof HTMLElement) settle(n)
          el.removeChild(n)
        })
        const mine = mountsRef.current.live
        parked.current.delete(id)
        parked.current.set(id, { nodes, widgets: mine, last: e.lastContent })
        /* the oldest goes once there are too many */
        let gone: WidgetMount[] = was?.widgets ?? []
        while (parked.current.size > PARKED_MAX) {
          const oldest = parked.current.keys().next().value as string
          gone = gone.concat(parked.current.get(oldest)?.widgets ?? [])
          parked.current.delete(oldest)
        }
        setMounts((m) => ({ live: [], parked: m.parked.filter((w) => !gone.includes(w)).concat(mine) }))
        e.clear()
      },
      unpark(id) {
        const el = chatRef.current
        const e = engineRef.current
        const t = parked.current.get(id)
        if (!el || !e || !t) return false
        parked.current.delete(id)
        e.clear()
        t.nodes.forEach((n) => el.appendChild(n))
        e.adopt(t.last)
        setMounts((m) => ({ live: t.widgets, parked: m.parked.filter((w) => !t.widgets.includes(w)) }))
        /* BACK AT ITS END (Bal, 2026-10-16: a thread come back "shows that
           chat at the top, so the end of the chat is actually outside of the
           screen"): the latest line is where the visitor picks up, so the
           thread opens at its bottom, whatever it was scrolled to before,
           and follows the bottom again from there */
        const bottom = () => {
          el.scrollTop = el.scrollHeight
        }
        bottom()
        requestAnimationFrame(() => requestAnimationFrame(bottom))
        e.resume()
        return true
      },
      forget(id) {
        const t = parked.current.get(id)
        if (!t) return
        parked.current.delete(id)
        setMounts((m) => ({ ...m, parked: m.parked.filter((w) => !t.widgets.includes(w)) }))
      },
      scrollToBottom() {
        engineRef.current?.resume()
        engineRef.current?.scrollDown(400)
      },
      scrollTo(top, ms) {
        engineRef.current?.scrollTo(top, ms)
      },
    }),
    [askWidget, setMounts]
  )

  return (
    <div className={cn("flex min-h-0 flex-col", className)}>
      <div ref={chatRef} className={cn("bp-chat scroll-thin min-h-0 flex-1 overflow-y-auto", chatClassName)} />
      {hasLead && leadNode && createPortal(lead, leadNode)}
      {/* one list, live and parked alike, keyed by id AND IN ID ORDER: a
          widget moving between the two keeps its portal, so its state
          survives the park. The order matters: concatenated live-then-parked,
          a thread parked behind another's widgets moved its portals to the
          back of the list, and React remounted them (measured: a file card's
          mount effect ran again and saved its step twice). Ids only ever
          grow, so sorting by id keeps every portal where it was. */}
      {mounts.live
        .concat(mounts.parked)
        .sort((a, b) => a.id - b.id)
        .map((w) => createPortal(w.el, w.node, String(w.id)))}
      {controls && (
        <div className="mt-3 flex justify-center">
          <button
            type="button"
            onClick={() => setRunId((n) => n + 1)}
            className="inline-flex h-9 items-center gap-1.5 rounded-md border border-border-strong bg-card px-3.5 text-sm font-semibold text-foreground transition-colors [corner-shape:superellipse(1.5)] hover:bg-fill"
          >
            Replay
          </button>
        </div>
      )}
    </div>
  )
}

export { Conversation }
export type { ConversationProps, Speaker }

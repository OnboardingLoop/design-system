import type { DoodleName } from "./doodle"

// ============================================================================
// THE WAITING MARKS — what the agent draws while you wait, and the word it puts
// beside it. One table, because these are read from TWO places that cannot
// share a component: <Thinking> (React, components/product/thinking.tsx) and
// the conversation engine (imperative DOM, convo-engine.ts), which builds the
// same indicator by writing HTML into a bubble. The words and the drawing lived
// in both before this; a mark added to one was simply missing from the other.
//
// EVERY MARK IS A DOODLE LOTTIE, the same family as the bulb (Bal, 2026-09-08:
// "use all of the animations and illustrations that we use, not an icon").
// A line icon in that seat was a different kind of drawing sitting where the
// house's own artwork goes, and it read as one — so `mark` names a DoodleName
// and the seat is the bulb's own 43px slot, coloured by the same two rules
// (.bp-thinking__bulb .primary / .secondary).
//
// A mark is a claim about WHO is making you wait, so a surface picks the one
// that is true of it:
//
//   bulb      an AI is reasoning about what you asked (the product default)
//   dots      the guaranteed fallback — no drawing, three pulsing dots
//   radar     a PERSON is being paged. Nothing is reasoning; a message is out
//             and we are waiting for someone to pick it up. `signal` is the
//             network hub pulsing, which is what a page LOOKS like.
//   locating  the desk is being SEARCHED for someone free (2026-10-07): the
//             page went out, and now a person is being looked for. `magnifier`
//             is the search glass, which is what looking for someone looks like.
//   finding   that person is on their way: `teamwork` is two people under one
//             idea, the desk itself, one of whom is about to pick up. The three
//             (radar, locating, finding) stack in that order while a visitor
//             waits for a human, the way a ride app narrates finding a driver.
//   writing   that person is typing. `feedback` is a hand sliding two chat
//             bubbles — a message being written to someone, by a hand. It
//             should never stand in for a model generating text.
//
// `verb` is the elapsed divider's pair (present, past): the divider above a
// thinking bubble ticks "Thinking for 3s" and settles to "Thought for 3s", so a
// mark that changes the word has to change both halves of it.
// ============================================================================

export type ThinkMark = "bulb" | "dots" | "radar" | "locating" | "finding" | "writing" | "strategizing" | "calculating" | "connecting" | "optimizing" | "preparing" | "building" | "analyzing" | "mapping"

export type ThinkMarkSpec = {
  /** the label beside the mark while it runs */
  label: string
  /** the elapsed divider's [present, past] verbs */
  verb: [string, string]
  /** the doodle in the mark's seat. Omitted only for `dots`, which is the
   *  no-drawing fallback. `bulb` names its doodle like every other mark so a
   *  seat OUTSIDE the live conversation draws the same artwork the engine
   *  mounts through `mountBulb`, rather than falling back to a line icon. */
  doodle?: DoodleName
}

export const THINK_MARKS: Record<ThinkMark, ThinkMarkSpec> = {
  bulb: { label: "Thinking…", verb: ["Thinking", "Thought"], doodle: "bulb" },
  dots: { label: "Thinking…", verb: ["Thinking", "Thought"] },
  radar: { label: "Pinging…", verb: ["Pinging", "Pinged"], doodle: "signal" },
  locating: { label: "Locating an expert…", verb: ["Locating", "Located"], doodle: "magnifier" },
  finding: { label: "Finding someone…", verb: ["Finding", "Found"], doodle: "teamwork" },
  /* the label and the verbs part company here on purpose: the bubble says what
     the person is DOING ("Writing…"), while the divider is a stopwatch on them,
     and "Wrote for 3s" reads like a typo where "Typed for 3s" reads like a
     person at a keyboard */
  writing: { label: "Writing…", verb: ["Typing", "Typed"], doodle: "feedback" },
  /* A LITTLE VARIETY (Bal, 2026-10-15: "instead of every time it has the
     light bulb ... maybe it could cycle through: thinking, strategizing,
     calculating ... connecting dots, and they all have the ellipses
     animating, but a different lottie animation"): three more ways of
     thinking, each with its own drawing, for a host that cycles them
     (convo-engine `thinkingCycle`; THINK_CYCLE below is the house order) */
  strategizing: { label: "Strategizing…", verb: ["Strategizing", "Strategized"], doodle: "strategy" },
  calculating: { label: "Calculating…", verb: ["Calculating", "Calculated"], doodle: "gauge" },
  connecting: { label: "Connecting dots…", verb: ["Connecting dots", "Connected the dots"], doodle: "puzzle" },
  /* FIVE MORE (Bal, 2026-10-15: "I like them. Can we add five more that
     are similar? For example: optimizing, preparing, building ... surprise
     me with different Lottie animations"), each a drawing already in the
     house: the funnel cone for a thing being refined (the dial was tried
     first and read as `calculating`'s gauge twice over), the clipboard for
     a thing being readied, the wired boxes for a thing being built, the
     framed chart for a thing being read, the map for a thing being laid
     out */
  optimizing: { label: "Optimizing…", verb: ["Optimizing", "Optimized"], doodle: "filter" },
  preparing: { label: "Preparing…", verb: ["Preparing", "Prepared"], doodle: "clipboard" },
  building: { label: "Building…", verb: ["Building", "Built"], doodle: "workflow" },
  analyzing: { label: "Analyzing…", verb: ["Analyzing", "Analyzed"], doodle: "trend" },
  mapping: { label: "Mapping…", verb: ["Mapping", "Mapped"], doodle: "map" },
}

/** the house cycle of thinking marks, in order, one per turn, never the
 *  same twice running (the agent's own default stays the bulb alone) */
export const THINK_CYCLE: ThinkMark[] = ["bulb", "strategizing", "calculating", "connecting", "optimizing", "preparing", "building", "analyzing", "mapping"]

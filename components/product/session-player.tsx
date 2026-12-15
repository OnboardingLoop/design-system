import * as React from "react"

import { cn } from "@/lib/utils"
import { Icon, type IconName } from "../base/icon"
import { IconButton } from "../base/icon-button"
import { Button } from "../base/button"
import { Switch } from "../base/switch"
import { Card, CardHeader, CardSurface, CardFooter } from "../base/card"
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "../base/select"

/* ============================================================================
   SessionPlayer — a session recording, played back.

   Laid out on the house Card, one part per slot: the session's date and time in
   the CardHeader, the recording itself in the CardSurface, and every transport
   control in the CardFooter. So the chrome is the same chrome as every other
   card in the product, and the player is only what sits inside it.

   THE TIMELINE is the house bar (`.bp-bar` / `.bp-bar__fill`, kit.css) — the
   same two classes <Progress> and <Slider> render, so the rail behind the
   markers is the one bar this system has. What is added on top is the MARKERS:
   a dot per notable moment, ringed in the surface colour so it reads whether it
   lands on the played fill or the empty track (the design rings the green one
   in white for exactly that reason, and the orange one in its own colour only
   because it happens to sit past the playhead).

   Two event colours, the same pair the funnel card uses: a click that landed is
   the brand, a click that went nowhere is --warning. Ported from the Figma
   "Video Player" ([client] Design System V2.2).
   ========================================================================== */

export type SessionEvent = {
  /** where it sits on the timeline, 0–1 */
  at: number
  /** "click" = it did something · "dead" = it did nothing */
  kind: "click" | "dead"
  /** what the tooltip calls it, e.g. "Dead Click" */
  label: string
  /** when it happened, e.g. "01:34" */
  time: string
}

const EVENT: Record<SessionEvent["kind"], { color: string; icon: IconName }> = {
  click: { color: "var(--chart-brand)", icon: "pointer" },
  dead: { color: "var(--warning)", icon: "click" },
}

/* one moment on the timeline: the dot, and the card that rises off it on hover.
   The tooltip is `group-hover` only — it must never be in the way of a scrub. */
function Marker({ event, index }: { event: SessionEvent; index: number }) {
  const { color, icon } = EVENT[event.kind]
  return (
    <span
      /* `data-hot` holds the hover open for a host that plays the recording (the
         playhead reaching the moment shows its card, the way a hover does) */
      data-player-marker={index}
      className="group/mk absolute top-1/2 z-10 -translate-x-1/2 -translate-y-1/2"
      style={{ left: `${Math.max(0, Math.min(1, event.at)) * 100}%` }}
      tabIndex={0}
      aria-label={`${event.label} at ${event.time}`}
    >
      <span
        className="block size-3 rounded-full [corner-shape:round] ring-2 transition-transform duration-150 group-hover/mk:scale-125 group-focus-visible/mk:scale-125 group-data-[hot]/mk:scale-125"
        style={{ background: color, ["--tw-ring-color" as string]: "var(--surface)" }}
      />
      {/* the card, and the little tail under it */}
      <span className="pointer-events-none absolute bottom-[calc(100%+10px)] left-1/2 flex -translate-x-1/2 flex-col items-center opacity-0 transition-opacity duration-150 group-hover/mk:opacity-100 group-focus-visible/mk:opacity-100 group-data-[hot]/mk:opacity-100">
        <span className="flex w-[136px] flex-col items-center gap-3 rounded-lg border border-border bg-popover px-3 py-5 shadow-[var(--shadow-lg,0_12px_16px_-4px_rgba(10,13,18,0.08))]">
          <span
            /* a circle, and it stays one: the design's 20.5 radius on a 41px
               box IS a circle, and circles never take the squircle */
            className="grid size-[41px] shrink-0 place-items-center rounded-full [corner-shape:round] text-white"
            style={{ background: color }}
          >
            <Icon name={icon} size={24} />
          </span>
          <span className="flex flex-col items-center gap-1 text-center">
            <span className="text-base leading-[18px] font-semibold text-foreground">{event.label}</span>
            <span className="text-xs leading-[18px] text-muted-foreground tabular-nums">{event.time}</span>
          </span>
        </span>
        <span className="-mt-px size-0 border-x-8 border-t-8 border-x-transparent border-t-[var(--popover)]" />
      </span>
    </span>
  )
}

export function SessionPlayer({
  /** the recording's poster / frame */
  src,
  alt,
  /** the session's date and time — the card's title. Optional: without it the
   *  card has no header row, and the recording is the top of the card
   *  ([client].com's product page, 2026-09-13: "remove the date and time") */
  title,
  events = [],
  /** how far in we are, 0–1 */
  progress = 0,
  elapsed,
  duration,
  /** the frame's aspect, so the surface keeps the recording's shape at any width */
  aspect = "829 / 504",
  frame,
  speeds = ["0.5x", "1x", "1.5x", "2x"],
  defaultSpeed = "1x",
  className,
}: {
  src: string
  alt: string
  title?: React.ReactNode
  events?: SessionEvent[]
  progress?: number
  elapsed: string
  duration: string
  aspect?: string
  /** what plays in the surface, in place of the still frame: a host that
   *  animates the recording hands in its own scene, and the surface keeps the
   *  `aspect` around it (`src` is still the poster the scene is drawn from) */
  frame?: React.ReactNode
  speeds?: string[]
  defaultSpeed?: string
  className?: string
}) {
  const [playing, setPlaying] = React.useState(true)
  const pct = Math.max(0, Math.min(1, progress)) * 100

  return (
    <Card className={cn("@container", className)} data-session-player>
      {title != null && (
        <CardHeader className="py-3.5">
          <div className="min-w-0 flex-1 truncate text-md leading-6 font-semibold text-foreground">{title}</div>
        </CardHeader>
      )}

      {/* the recording. padded={false} so the frame goes edge to edge inside the
          surface, and the surface's own overflow-hidden clips it to the corner */}
      <CardSurface padded={false} className="gap-0">
        {/* lazy: the marketing site mounts this far below the fold, and the
            aspect is set inline, so a late frame never moves the card */}
        {frame ? (
          <div className="relative w-full overflow-hidden" style={{ aspectRatio: aspect }} role="img" aria-label={alt}>
            {frame}
          </div>
        ) : (
          <img
            src={src}
            alt={alt}
            loading="lazy"
            decoding="async"
            className="block w-full object-cover object-top"
            style={{ aspectRatio: aspect }}
          />
        )}
      </CardSurface>
      {/* every transport control, on the tray gray.

          WIDE (a card of 760px and up) it is the Figma's one row: speed, time,
          play, the timeline, Skip Inactivity, fullscreen.

          NARROW the timeline is the only elastic control, so it would be crushed
          to a stub (87px at a 592px card); it takes a row of its own instead, and
          the controls above it go LEFT / CENTRE / RIGHT (Bal, 2026-09-13: "the
          pause/play button should be in the center, Skip Inactivity, and the full
          screen should be on the right"): speed and time, then play, then the
          switch and fullscreen. A three-column grid, 1fr / auto / 1fr, so the
          button sits on the card's centre line whatever the two sides hold. The
          two side groups are `display: contents` when wide, so the Figma row is
          still the same six controls in a flex line.

          A PHONE-SIZED CARD (under 480px) gives each side ~115px, and the switch
          with its words plus fullscreen needs 185 (measured at 390): the speed
          picker steps out and "Skip Inactivity" becomes the switch's accessible
          name only, so time / play / switch + fullscreen still hold one row. */}
      <CardFooter className="flex-wrap gap-x-4 gap-y-2 py-2.5 @max-[760px]:grid @max-[760px]:grid-cols-[1fr_auto_1fr] @max-[480px]:gap-x-3">
        <div className="flex min-w-0 items-center gap-4 @min-[760px]:contents">
          <Select defaultValue={defaultSpeed}>
            <SelectTrigger size="sm" className="w-[74px] shrink-0 tabular-nums @max-[480px]:hidden">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {speeds.map((s) => (
                <SelectItem key={s} value={s}>
                  {s}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <span className="shrink-0 text-base leading-[18px] whitespace-nowrap tabular-nums">
            <span className="font-medium text-foreground" data-player-elapsed>
              {elapsed}
            </span>{" "}
            <span className="text-muted-foreground">/ {duration}</span>
          </span>
        </div>

        <Button
          variant="primary"
          size="icon"
          aria-label={playing ? "Pause" : "Play"}
          onClick={() => setPlaying((p) => !p)}
          className="size-10 shrink-0 rounded-full [corner-shape:round] @max-[760px]:justify-self-center"
        >
          <Icon name={playing ? "pause" : "play"} size={20} />
        </Button>

        {/* the timeline: the house rail, with the session's moments on it. The
            fill is toned DOWN to a brand tint (the same seam <Slider> uses to
            colour its rail) because the markers have to read on top of it — a
            full-strength brand fill swallows every click marker that has already
            played, which is most of them. */}
        <div className="relative min-w-0 flex-1 py-2 @max-[760px]:order-last @max-[760px]:col-span-3">
          <div className="bp-bar">
            <div
              data-player-fill
              className="bp-bar__fill"
              style={{ width: `${pct}%`, background: "color-mix(in srgb, var(--chart-brand) 38%, var(--surface))" }}
            />
          </div>
          {events.map((e, i) => (
            <Marker key={i} event={e} index={i} />
          ))}
        </div>

        <div className="flex min-w-0 items-center justify-end gap-4 @min-[760px]:contents">
          <label className="flex shrink-0 cursor-pointer items-center gap-2">
            <Switch defaultChecked />
            <span className="text-base whitespace-nowrap text-muted-foreground @max-[480px]:sr-only">Skip Inactivity</span>
          </label>

          <IconButton icon="maximize" size={32} iconSize={20} motion="rotate" aria-label="Fullscreen" className="shrink-0" />
        </div>
      </CardFooter>
    </Card>
  )
}

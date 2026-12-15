import * as React from "react"

import { cn } from "@/lib/utils"
import { DoodleLottie, type DoodleName } from "./doodle"

// ============================================================================
// ChatIntro — how a conversation OPENS. One big mark, centred, with the single
// headline under it and an optional subline: the first thing in the thread,
// before the agent has said anything.
//
// PROMOTED OUT OF THE [client] DEMO (2026-08-29). It was `PortalHero` in
// styleguide/src/presets/[client] with its `.pi-*` rules in demo.css,
// used twice there and wanted a third time by the site's Fit Check. A third
// copy is the failure mode; this is the one component, and the demo's hero now
// renders it too.
//
// The mark is the agent's avatar — a still, or the LOOPING VIDEO of it (the
// agent stills in public/avatars are frames of one) — or one of the design
// system's doodle Lotties, for an opening that is about the thing being started
// rather than about who is asking. Pass one of `avatar` / `video` / `lottie`.
//
// ★ A VIDEO MARK IS CIRCLE-MASKED, and that is not a disc treatment: the agent
// artwork is already a circular cutout, and the mask trims the ragged corners
// its transparent background leaves behind (Bal, 2026-08-29, who could see them
// at 110px). A still keeps its natural edge, which is the house rule for an
// avatar everywhere else.
// ============================================================================

type ChatIntroProps = {
  /** the agent's floating avatar PNG */
  avatar?: string
  /** the LOOPING video of the same agent: one or more sources, best first
   *  (webm before mp4). Circle-masked; `avatar` is its poster and its fallback
   *  wherever the video cannot play. */
  video?: string[]
  /** alt text for `avatar` (decorative by default) */
  alt?: string
  /** a doodle Lottie in the mark's place (intro once, then loops) */
  lottie?: DoodleName
  /** false = the doodle draws itself in once and HOLDS the finished drawing.
   *  For an opening that is a page's masthead rather than a beat in a live
   *  conversation: a mark that never stops moving over a form the visitor is
   *  filling in pulls at the eye it should be leaving alone. */
  lottieLoop?: boolean
  /** the ONE headline */
  title: React.ReactNode
  /** a short second line under it */
  sub?: React.ReactNode
  /** render the headline as an h1 (the first heading on a standalone screen) */
  as?: "h1" | "h2" | "p"
  className?: string
}

function ChatIntro({ avatar, video, alt, lottie, lottieLoop = true, title, sub, as = "h1", className }: ChatIntroProps) {
  const Title = as
  return (
    <div data-slot="chat-intro" className={cn("bp-chatintro", className)}>
      {lottie ? (
        <DoodleLottie name={lottie} loop={lottieLoop} className="bp-chatintro__lottie" />
      ) : video?.length ? (
        /* muted + playsInline is what lets it autoplay at all; `poster` means
           the still is what shows while it loads, so the mark never pops in */
        <video
          className="bp-chatintro__avatar bp-chatintro__video"
          autoPlay
          loop
          muted
          playsInline
          poster={avatar}
          aria-label={alt}
        >
          {video.map((src) => (
            <source key={src} src={src} type={src.endsWith(".webm") ? "video/webm" : "video/mp4"} />
          ))}
        </video>
      ) : avatar ? (
        <img src={avatar} alt={alt ?? ""} className="bp-chatintro__avatar" draggable={false} />
      ) : null}
      <Title className="bp-chatintro__title">{title}</Title>
      {sub ? <p className="bp-chatintro__sub">{sub}</p> : null}
    </div>
  )
}

export { ChatIntro }
export type { ChatIntroProps }

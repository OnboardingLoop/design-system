"use client"

import * as React from "react"
import { createPortal } from "react-dom"

import { cn } from "@/lib/utils"
import { IconButton } from "../base/icon-button"
import { DoodleLottie, type DoodleName } from "./doodle"

/* ============================================================================
   HeroModal — the milestone modal: the filled hero band, then a body.

   THE BAND IS THE LAUNCHER'S, NOT A COPY OF IT. `.launcher__mhead.launcher__mhero`
   and everything inside it (the name row, the headline + sub, the doodle recolored
   for a coloured ground) already exist in components/launcher.css, and their own
   comment says so: "Saved as a DS header option for milestone/celebration
   modals." This is that seat. What this file adds is the only part the launcher
   cannot lend — a standalone dialog for a surface that has no docked launcher to
   morph out of.

   ★ THE ONE THING IT REDRAWS is the avatar, and only because the launcher's is a
   fixed sibling the morph engine flies between states. Here it is a plain disc,
   parked on the same 24px inset and the same 46px size the band's own name row
   is measured against (`--av-modal-top` / `--av-modal-w`), so the row lands on
   its centre line exactly as it does in the launcher.

   Escape and the backdrop close it unless `closable` is false, which is the
   milestone case: a modal the visitor must answer with its own button.

   ★ IT BUILDS IN AND REVERSE-BUILDS OUT (Bal, 2026-08-30), which is the
   foundational law at the top of launcher.css and the reason this file now
   outlives its own `open` prop. A launcher-borne modal morphs out of the docked
   card and back into it; this one has no dock to come from, so the equivalent is
   that the card rises as ONE object while every `[data-seq]` part staggers in
   behind it, and on close the parts run out QUICKER than they arrived while the
   card drops away under them. Same two classes and the same cadence the
   launcher's own modal uses (`bp-anim-rise` / `bp-anim-out`, 60ms in / 18ms
   out), so a milestone modal assembles the way every other panel does.

   It used to return null the instant `open` went false, which is why there was
   no way out: an unmounted element cannot animate. `mounted` outlives `open` for
   exactly one exit.

   ★ THE BACKDROP BLURS, IT DOES NOT DIM. That is the house convention and it is
   stated in as many words on `.launcher-backdrop`. This dialog painted a 34%
   black scrim for a day, which is a different modal language from every other
   overlay in the system.
   ========================================================================== */

/** how long the exit runs before the dialog leaves the DOM: the parts' 0.16s
 *  build-out plus their stagger, and the card's 0.26s drop over the top */
const EXIT_MS = 280

/** The house build, applied to every `[data-seq]` part. IN is slow and
 *  staggered; OUT is quicker and tighter, which is the whole asymmetry — a thing
 *  assembling deserves to be watched and a thing leaving does not. */
function sequence(root: HTMLElement | null, dir: "in" | "out") {
  if (!root) return
  const parts = Array.from(root.querySelectorAll<HTMLElement>("[data-seq]"))
  parts.forEach((el, i) => {
    // IN waits for the card to have started its own rise before its contents
    // appear inside it; OUT starts immediately, because the card is going anyway
    el.style.animationDelay = (dir === "in" ? 90 + i * 60 : i * 18) + "ms"
    el.classList.remove("bp-anim-rise", "bp-anim-out")
    void el.offsetWidth // restart the animation rather than reuse a finished one
    el.classList.add(dir === "in" ? "bp-anim-rise" : "bp-anim-out")
  })
}

export interface HeroModalProps {
  open: boolean
  onClose: () => void
  /** the agent's face, on the band's top-left */
  avatarSrc?: string
  agentName?: React.ReactNode
  agentRole?: React.ReactNode
  /** the band's headline, and the copy under it */
  headline: React.ReactNode
  sub?: React.ReactNode
  /** the mark beside the copy. It plays its loop: this is a celebration. */
  lottie?: DoodleName
  /** false = only the body's own buttons dismiss it (no X, no Escape, no backdrop) */
  closable?: boolean
  width?: number
  /** the body under the band: the button that moves them on */
  children?: React.ReactNode
  className?: string
}

export function HeroModal({
  open,
  onClose,
  avatarSrc,
  agentName,
  agentRole,
  headline,
  sub,
  lottie = "confetti",
  closable = true,
  width = 440,
  children,
  className,
}: HeroModalProps) {
  /* `mounted` trails `open` by one exit, so the build-out has something to run
     on. `closing` is what puts the card into its drop and the veil into reverse. */
  const [mounted, setMounted] = React.useState(open)
  const [closing, setClosing] = React.useState(false)
  const cardRef = React.useRef<HTMLDivElement>(null)

  React.useEffect(() => {
    if (open) {
      setClosing(false)
      setMounted(true)
      return
    }
    if (!mounted) return
    setClosing(true)
    sequence(cardRef.current, "out")
    const t = window.setTimeout(() => {
      setMounted(false)
      setClosing(false)
    }, EXIT_MS)
    return () => window.clearTimeout(t)
  }, [open, mounted])

  // the parts stagger in once the dialog is actually in the DOM
  React.useLayoutEffect(() => {
    if (!mounted || closing) return
    sequence(cardRef.current, "in")
  }, [mounted, closing])

  React.useEffect(() => {
    if (!open || !closable) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose()
    }
    document.addEventListener("keydown", onKey)
    return () => document.removeEventListener("keydown", onKey)
  }, [open, closable, onClose])

  if (!mounted || typeof document === "undefined") return null

  return createPortal(
    <div
      className={cn("hero-modal", closing && "is-closing")}
      role="dialog"
      aria-modal="true"
      onPointerDown={(e) => {
        // a dialog on its way out must not take another click
        if (closable && !closing && e.target === e.currentTarget) onClose()
      }}
    >
      <div ref={cardRef} className={cn("hero-modal__card", className)} style={{ width }}>
        {avatarSrc && <img className="hero-modal__av" src={avatarSrc} alt="" data-seq />}
        <div className="launcher__mhead launcher__mhero hero-modal__head">
          <div className="launcher__mherotop" data-seq>
            <span className="launcher__mheroname">
              {agentName}
              {agentRole && <span className="launcher__mherorole">{agentRole}</span>}
            </span>
            {closable && (
              <IconButton
                icon="x"
                motion="rotate"
                className="launcher__mclose bp-icon-btn--inverse"
                aria-label="Close"
                onClick={onClose}
              />
            )}
          </div>
          <div className="launcher__mheromsg" data-seq>
            <DoodleLottie name={lottie} className="launcher__mherolottie launcher__mherolottie--doodle" />
            <span className="launcher__mherocopy">
              <p className="launcher__mheroheadline">{headline}</p>
              {sub && <p className="launcher__mherosub">{sub}</p>}
            </span>
          </div>
        </div>
        <div className="launcher__mbody" data-seq>
          {children}
        </div>
      </div>
    </div>,
    document.body,
  )
}

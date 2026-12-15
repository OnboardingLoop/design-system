import * as React from "react"

import { cn } from "@/lib/utils"
import { PagerDots, StepPane } from "./pager-dots"

// ============================================================================
// PROOF CAROUSEL: customers one after another, on the proof half of a page
// that asks for something (a sign-up, the entry to a product).
//
// Top to bottom: a mark that stays (`head`, the product's own wordmark, when
// the page wants one), the customer's brand, ONE sentence of their own words
// at a headline's size, their face, their name and title, and the dots. With
// `brandAt="foot"` the customer's brand moves under their name and title
// (2026-10-09, the method's entry page: its own mark is the head).
// Three or so customers, turning on a clock. The sentences are cut from the
// customers' quotes and never rewritten.
//
// It was drawn once for a client's sign-in page (2026-10-07: "the logo, the
// testimonial quote, but just a sentence, the profile pic, her name and her
// title, little pagination ... a carousel cycling through three
// testimonials") and wanted the same day by the method's own entry page, so
// this is the one. A page only chooses the customers and the voice:
//
//   the voice   the sentence reads the DISPLAY face when the scope declares
//               one, the pair the websites set (`--font-display` and
//               `--font-display-weight`, with `--font-display-track` added to
//               the tracking), and the product's own bold face when it does
//               not. The names under it inherit the scope's text face.
//   the face    a PHOTOGRAPH (`face.photo`) is framed in a circle by its own
//               numbers: the zoom, and the point that lands at the centre. A
//               DRAWN figure floats on the band, no disc and no frame, which is
//               the house rule for every illustrated portrait.
//
// THE SENTENCE'S BOX FOLLOWS THE SENTENCE. The box is given its sentence's
// height outright, so a change of sentence is a transition on it (kit.css):
// the brand eases down and the face eases up for a two-line sentence, the
// other way for three, and the air on either side of the words never changes.
// Measured when a customer lands (StepPane's onSwapped), on the first paint
// and whenever the window's width changes the wrapping. The box PERSISTS
// across customers and only the words inside it swap: a pane re-keys what it
// holds, and a box born with the new words would start from `auto`, which
// nothing glides from.
//
// ★ EVERY ELEMENT OF A CUSTOMER ARRIVES ON ITS OWN (the house rule for all
// motion): the brand fades up, the sentence is unmasked upward while it rises,
// the face scales in with a bounce and a small turn, the name hops in, the
// title follows (kit.css `.bp-proof`). The panes re-key their content on every
// turn, so the parts run on each customer and on the first; the first waits
// `firstDelay` for the page's own build-in.
// ============================================================================

type ProofFace = {
  src: string
  alt: string
  /** a PHOTOGRAPH: shown in a circle, framed on the face by its own numbers
   *  (the zoom, and the point that lands at the centre, in percent of the
   *  picture). Left out, the file is a drawn figure and floats on the band. */
  photo?: { zoom?: number; x?: number; y?: number }
}

type ProofSlide = {
  id: string
  /** the customer's brand over their words: a lockup, or a mark alone with
   *  the name set beside it */
  brand?: { src: string; alt: string; name?: string; h?: number }
  /** ONE sentence of their own words; the quotation marks are drawn by the sheet */
  quote: React.ReactNode
  face: ProofFace
  who: string
  role: string
}

type ProofCarouselProps = Omit<React.ComponentProps<"aside">, "children"> & {
  slides: ProofSlide[]
  /** ms a customer stays before the next; 0 turns the clock off */
  every?: number
  /** the clock stops: the page has moved on to its last act */
  paused?: boolean
  /** a mark that stays over the customers (the product's own wordmark) */
  head?: React.ReactNode
  /** how long the first customer waits for the page's own build-in, ms */
  firstDelay?: number
  /** where the customer's brand stands: over their words (the default), or at
   *  the foot, under their name and title, when the page's own mark is the
   *  `head` and a second logo over the sentence would compete with it */
  brandAt?: "top" | "foot"
}

const EVERY_MS = 6000
const FIRST_MS = 180

function ProofCarousel({ slides, every = EVERY_MS, paused = false, head, firstDelay = FIRST_MS, brandAt = "top", className, style, ...props }: ProofCarouselProps) {
  const [slide, setSlide] = React.useState(0)
  /* the first appearance waits for the page's own build-in; every later
     customer arrives the moment the one before has gone. The wait is a CSS
     variable the element animations add to their delays. */
  const [fresh, setFresh] = React.useState(true)
  React.useEffect(() => {
    const t = window.setTimeout(() => setFresh(false), firstDelay + 1000)
    return () => window.clearTimeout(t)
  }, [firstDelay])

  /* the clock */
  React.useEffect(() => {
    if (paused || !every || slides.length < 2) return
    const t = window.setInterval(() => setSlide((i) => (i + 1) % slides.length), every)
    return () => window.clearInterval(t)
  }, [paused, every, slides.length])

  /* the sentence's box (see the header) */
  const quoteBox = React.useRef<HTMLQuoteElement>(null)
  const fit = React.useCallback(() => {
    const el = quoteBox.current
    const p = el?.querySelector("p")
    if (!el || !p) return
    el.style.height = `${p.getBoundingClientRect().height}px`
  }, [])
  React.useLayoutEffect(fit, [fit])
  React.useEffect(() => {
    window.addEventListener("resize", fit)
    return () => window.removeEventListener("resize", fit)
  }, [fit])

  const r = slides[slide] ?? slides[0]
  if (!r) return null

  const brand = r.brand && (
    <StepPane step={slide} className="bp-proof__brand">
      <span className="bp-proof__lockup">
        <img className="bp-proof__logo" src={r.brand.src} alt={r.brand.alt} style={r.brand.h ? { height: r.brand.h } : undefined} draggable={false} />
        {r.brand.name && <span className="bp-proof__brandname">{r.brand.name}</span>}
      </span>
    </StepPane>
  )

  return (
    <aside
      data-slot="proof-carousel"
      data-slide={r.id}
      className={cn("bp-proof", brandAt === "foot" && "bp-proof--brand-foot", className)}
      style={{ "--bp-proof-first": fresh ? `${firstDelay}ms` : "0ms", ...style } as React.CSSProperties}
      {...props}
    >
      {head != null && <div className="bp-proof__head">{head}</div>}
      <div className="bp-proof__stage">
        <figure className="bp-proof__slide">
          {brandAt === "top" && brand}
          {/* the persistent box; the words swap inside it */}
          <blockquote ref={quoteBox} className="bp-proof__quote">
            <StepPane step={slide} className="bp-proof__words" onSwapped={fit}>
              {/* the sentence in its own block, so the quotation marks the
                  sheet draws ride its first and last word rather than the
                  box's two edges */}
              <p>{r.quote}</p>
            </StepPane>
          </blockquote>
          {/* the person swaps with the words, in step */}
          <StepPane step={slide} className="bp-proof__person">
            {r.face.photo ? (
              <span className="bp-proof__face bp-proof__face--disc">
                <img
                  src={r.face.src}
                  alt={r.face.alt}
                  draggable={false}
                  style={{ "--zoom": r.face.photo.zoom ?? 1, "--fx": `${r.face.photo.x ?? 50}%`, "--fy": `${r.face.photo.y ?? 50}%` } as React.CSSProperties}
                />
              </span>
            ) : (
              <span className="bp-proof__face">
                <img src={r.face.src} alt={r.face.alt} draggable={false} />
              </span>
            )}
            <figcaption className="bp-proof__who">
              <b>{r.who}</b>
              <span>{r.role}</span>
            </figcaption>
          </StepPane>
          {brandAt === "foot" && brand}
        </figure>
      </div>
      <PagerDots carousel index={slide} total={slides.length} className="bp-proof__dots" />
    </aside>
  )
}

export { ProofCarousel }
export type { ProofCarouselProps, ProofSlide, ProofFace }

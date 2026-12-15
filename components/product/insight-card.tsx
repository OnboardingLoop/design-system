import * as React from "react"

import { cn } from "@/lib/utils"
import { Card, CardSurface } from "@/components/base/card"

/* ============================================================================
   InsightCard — the agent VOLUNTEERING something, in the run of the page.

   Everywhere else on a product page the agent waits to be asked: it is behind
   the launcher, behind an info glyph, behind a paperclip. This is the one shape
   where a person on the desk leans in without being asked, so it is built as a
   sentence a human is saying to you and not as a panel of data:

     [face]   One sentence that is the finding.
              The line under it that says why it matters.        [ Book Time ]

   WHAT IT IS NOT: it has no CardHeader. A header would name the card ("Insight")
   and turn a remark into a section, which is the opposite of the point (Bal,
   2026-09-08: "I don't think it needs a header"). The face is the label.

   It IS a real Card, which in this codebase means one thing: you can drag it
   into the launcher (see the note in loop-card-means-draggable). So the surface
   takes the caller's pointer handler the way every other card on the analytics
   page does, and an insight can be thrown at the desk to be discussed.

   Layout is by CONTAINER, not viewport: the card is full-width on the analytics
   page but the same component has to survive a chat panel taking 400px off it,
   so the face / copy / action row folds to a stack on its own width.
   ========================================================================== */

export function InsightCard({
  face,
  title,
  sub,
  action,
  surfaceProps,
  className,
  ...props
}: Omit<React.ComponentProps<"div">, "title"> & {
  /** the person saying it. Rendered UNCLIPPED: the house's avatar art brings its
   *  own circle with the head breaking out of the top, and a second disc drawn
   *  around it cuts the head off. */
  face?: React.ReactNode
  title: React.ReactNode
  sub?: React.ReactNode
  /** what is on offer: Book Time, and Start My Trial beside it while there is
   *  no trial yet (Bal, 2026-09-13). Buttons passed as siblings sit in one row
   *  and split the width evenly once the card has stacked. */
  action?: React.ReactNode
  surfaceProps?: React.ComponentProps<"div">
}) {
  return (
    <div data-slot="insight-card" className={cn("@container flex", className)} {...props}>
      <Card className="w-full">
        <CardSurface
          {...surfaceProps}
          padded={false}
          className={cn(
            // ITEMS-START, so the face sits with the HEADLINE rather than in the
            // middle of the block (Bal, 2026-09-08). It is a person saying the
            // first line, and a portrait floating beside the second one is not
            // that. The action re-centres itself below.
            "grow flex-row flex-wrap items-start gap-x-4 gap-y-3 p-4 @min-[560px]:gap-x-5 @min-[560px]:p-5",
            surfaceProps?.className
          )}
        >
          {face && (
            /* NO nudge, and that is measured rather than assumed: the art's disc
               is inset ~8% inside its square canvas (5px at 64), and the
               headline's cap sits ~6px down its own 24px line box, so a plain
               top edge already lands the DISC's top on the CAP's line to within
               a pixel. A negative margin here rode the disc above the text. */
            <span className="flex size-14 shrink-0 @min-[560px]:size-16 [&_img]:block [&_img]:size-full [&_img]:object-contain">
              {face}
            </span>
          )}
          {/* THE COPY FILLS THE CARD. No measure cap and no `text-balance`: both
              of them held a line short of the button and turned two lines into
              three (Bal, 2026-09-08 — "it doesn't need to be three lines if you
              just have it fill the card"). `text-pretty` stays on both, because
              it only ever fixes the LAST line, which is the house's own rule
              against an orphan word. */}
          <div className="flex min-w-[min(100%,260px)] flex-1 flex-col gap-1">
            <p className="text-md leading-6 font-semibold text-pretty text-foreground">{title}</p>
            {sub && <p className="text-base leading-[1.45] text-pretty text-muted-foreground">{sub}</p>}
          </div>
          {action && (
            /* centred against the block it answers; full width once it has been
               pushed onto its own row, so a stacked card ends on a control
               rather than on a stub.

               TWO BUTTONS NEED MORE ROOM BESIDE THE COPY THAN ONE (2026-09-13).
               Book Time + Start My Trial take ~240px, and on a card between the
               fold and 760px that squeezed the sentence to five lines. So in that
               band a PAIR drops under the copy instead, on the copy's own left
               edge (the face's 64px + the 20px gap; the row's own start with no
               face), splitting the copy's width (see below).
               A single button keeps its seat beside the copy. */
            /* ★ UNDER THE COPY, THE BUTTONS SPAN THE COPY (Bal, 2026-10-20:
               "instead of filling up the full width of the card, fill up just
               the width of the text"). Wherever the action has dropped onto a
               row of its own, it starts at the copy's left edge (the face and
               the gap: 56 + 16 under 560px, 64 + 20 from it) and its buttons
               split exactly the copy's width. Under 360px of card there is no
               room beside a face for a pair, so they take the whole card. */
            <div
              className={cn(
                "flex w-full shrink-0 gap-2 @min-[560px]:w-auto @min-[560px]:self-center [&>[data-slot=button]]:min-w-0 [&>[data-slot=button]]:flex-1 @min-[560px]:[&>[data-slot=button]]:flex-none",
                "@min-[560px]:@max-[759px]:has-[>*+*]:self-start @min-[560px]:@max-[759px]:has-[>*+*]:[&>[data-slot=button]]:flex-1",
                face
                  ? "@min-[360px]:@max-[559px]:ml-[72px] @min-[360px]:@max-[559px]:w-[calc(100%-72px)] @min-[560px]:@max-[759px]:has-[>*+*]:ml-[84px] @min-[560px]:@max-[759px]:has-[>*+*]:basis-[calc(100%-84px)]"
                  : "@min-[560px]:@max-[759px]:has-[>*+*]:basis-full"
              )}
            >
              {action}
            </div>
          )}
        </CardSurface>
      </Card>
    </div>
  )
}

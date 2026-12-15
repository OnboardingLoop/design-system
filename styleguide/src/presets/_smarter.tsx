import * as React from "react"

import { Button } from "@/components/base/button"
import { Progress } from "@/components/product/progress"

// ============================================================================
// "You just made me smarter" — the shared payoff body for the launcher's
// message modal: the preset's PERSISTENT understanding meter (Business
// Understanding, Site Understanding) rides into the modal for a beat and eases
// from where it was to where it is now, with one line on how to raise it
// further and one "Keep Going" button. The playbook rule rides with it: fire
// this ONLY when the number actually moves (the celebration is never hollow),
// and cap the meter below 100 in the preset's formula — there is always more
// to learn. Chrome (header vs hero band, width) is the caller's showMessage
// opts; CSS is `.ic-smart` in demo.css.
//
// `bare` drops the button: a walkthrough step that shows this same meter owns
// its own footer (Previous / Next), and two CTA rows in one modal is two
// answers to one question.
// ============================================================================

export function makeSmarterBody(label: string, from: number, to: number, line: string, bare?: boolean) {
  return function SmarterBody({ close }: { close: () => void; relayout: () => void }) {
    const [v, setV] = React.useState(from)
    React.useEffect(() => {
      const t = window.setTimeout(() => setV(to), 450)
      return () => window.clearTimeout(t)
    }, [])
    return (
      <>
        <div className="ic-smart" data-ic-smarter data-from={from} data-to={to}>
          <Progress label={label} value={v} className="ic-smart__bar" />
          <p className="ic-mlead__desc">{line}</p>
        </div>
        {!bare && (
          <div className="launcher__mcta">
            <Button className="flex-1 justify-center" revealIcon="circle-check" onClick={close} data-ic-smarter-done>
              Keep Going
            </Button>
          </div>
        )}
      </>
    )
  }
}

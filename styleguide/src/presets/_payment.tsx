import * as React from "react"

import { Button } from "@/components/base/button"
import { Input } from "@/components/base/input"
import { StepPane } from "@/components/product/pager-dots"
import { RocketLottie } from "@/components/product/analyzing"

// ============================================================================
// Payment kit — the shared launcher-modal bodies for picking a paid plan:
//
//   makePaymentFlow   the pre-filled card form → processing (rocket) → onPaid;
//                     the caller owns the modal chrome and re-calls showMessage
//                     with the new `pager` on each step (the one morphing modal)
//   makePlanSuccess   the summary rows (`.ic-sum` definition list) under the
//                     caller's success hero, one button out
//
// Moved out of [client]-modals when the portal picked them up; [client]
// still re-exports them under its old names. Styling: .ic-connect__* /
// .ic-mlead / .ic-sum in demo.css.
// ============================================================================

type ContentProps = { close: () => void; relayout: () => void }

/* ---- PAYMENT: the card form (pre-filled) → processing → the host shows the success ---- */
export function makePaymentFlow(plan: { name: string; price: string; suffix?: string; lead?: string }, onStep: (i: number) => void, onPaid: () => void) {
  return function PaymentFlow({ relayout, close }: ContentProps) {
    const [step, setStep] = React.useState(0)
    const [card, setCard] = React.useState("4242 4242 4242 4242")
    const [exp, setExp] = React.useState("08 / 29")
    const [cvc, setCvc] = React.useState("123")
    const [name, setName] = React.useState("Bal Sieber")
    const pay = () => {
      setStep(1)
      onStep(1)
    }
    React.useEffect(() => {
      if (step !== 1) return
      const t = window.setTimeout(onPaid, 2600)
      return () => window.clearTimeout(t)
    }, [step])
    return (
      <StepPane step={step} onSwapped={relayout} className="ic-steps">
        {step === 0 ? (
          <>
            <div className="ic-mlead">
              <h3 className="ic-mlead__title">
                {plan.name} · {plan.price}
                {plan.suffix ? ` ${plan.suffix}` : ""}
              </h3>
              <p className="ic-mlead__desc">{plan.lead ?? "Billed monthly from today. Cancel any time; the credits reset on your billing date."}</p>
            </div>
            <div className="ic-connect__form">
              <label className="ic-connect__field">
                <span className="launcher__mlabel">Card number</span>
                <Input value={card} onChange={(e) => setCard(e.target.value)} autoComplete="off" data-ic-card />
              </label>
              <div className="grid grid-cols-2 gap-2.5">
                <label className="ic-connect__field">
                  <span className="launcher__mlabel">Expiry</span>
                  <Input value={exp} onChange={(e) => setExp(e.target.value)} autoComplete="off" />
                </label>
                <label className="ic-connect__field">
                  <span className="launcher__mlabel">CVC</span>
                  <Input value={cvc} onChange={(e) => setCvc(e.target.value)} autoComplete="off" />
                </label>
              </div>
              <label className="ic-connect__field">
                <span className="launcher__mlabel">Name on card</span>
                <Input value={name} onChange={(e) => setName(e.target.value)} autoComplete="off" />
              </label>
            </div>
            <div className="launcher__mcta">
              <Button variant="secondary" onClick={close}>
                Cancel
              </Button>
              <Button revealIcon="arrow-right" onClick={pay} data-ic-pay>
                Pay {plan.price}
                {plan.suffix ? ` ${plan.suffix}` : ""}
              </Button>
            </div>
          </>
        ) : (
          <div className="ic-connect__work">
            <RocketLottie className="bp-analyzing__rocket" />
            <span className="ic-connect__worklbl">Processing your payment…</span>
            <span className="ic-mlead__desc">Confirming the card and switching your workspace to {plan.name}.</span>
          </div>
        )}
      </StepPane>
    )
  }
}

/* ---- PLAN SUCCESS: the summary under the hero, one Dismiss ---- */
export function makePlanSuccess(rows: [string, string][], onDone: () => void) {
  return function PlanSuccess() {
    return (
      <>
        <dl className="ic-sum" data-ic-plan-summary>
          {rows.map(([k, v]) => (
            <div key={k} className="ic-sum__row">
              <dt className="ic-sum__k">{k}</dt>
              <dd className="ic-sum__v">{v}</dd>
            </div>
          ))}
        </dl>
        <div className="launcher__mcta">
          <Button className="flex-1 justify-center" revealIcon="arrow-right" onClick={onDone} data-ic-plan-done>
            Got it
          </Button>
        </div>
      </>
    )
  }
}

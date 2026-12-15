import * as React from "react"

import { cn } from "@/lib/utils"
import { Checkmark } from "../base/checkmark"
import { CHECKBOX_BOX_CLASS, CheckboxTick } from "../base/checkbox"
import { KeyBadge } from "./key-badge"
import type { IconName } from "../base/icon"

// Ported from the kit (kit/widgets.css .bp-choices / .bp-choice): lettered A/B/C
// options, single-select. A choice carries a small squircle key badge, a label,
// an optional one-line description of what picking it means, and a reveal check
// flush-right that RESTS as an outline ring (revealed on hover) and fills to a
// disc once the row is chosen.
//
// ★ A CHOSEN ROW IS GREEN (Bal, 2026-10-08: "make it green so that it reads as
// a confirmation"), on every brand, the neutral included: the row's edge and
// its pale fill, the badge and the check all take the semantic success green
// (a state, not a brand: the same reason the positive notification is green).
// Hover is untouched, the quiet neutral fill. The fill is the status tint in
// light and a mix of the green into the card in dark, where the light tint
// would glare.
//
// The check is the REAL <Checkmark> (base/checkmark.tsx), not a look-alike: it
// used to draw its own disc with a hand-picked 12px tick, which is why a chosen
// option's mark read smaller than every other circle-check on screen.
//
// ★ THE ROW KEEPS THE CHECK'S ROOM AT REST (Bal, 2026-10-15: "what I don't
// like is when it's one line and you hover over it, and it becomes two
// lines"). The check used to slide in from zero width on hover, which took
// 28px off the label, and a label that just fit on one line broke onto two
// the moment the pointer arrived, and snapped back when it left. The seat is
// now always there (20px + its gap), empty until hover; the check fades and
// scales into it, so nothing around it moves. A label is as wide on hover
// as at rest, and wraps the same.
//
// ============================ MULTI-SELECT (Bal, 2026-08-30) ================
// `multiple` turns the same rows into a CHECKLIST: the leading badge becomes a
// checkbox instead of a letter, several rows can be on at once, and the trailing
// reveal check is GONE. That last part is the whole reason this is a variant of
// this component rather than a second one — a row that carries a checkbox on the
// left AND a circle-check on the right is stating the same fact twice in two
// different marks, and it reads as a bug. One control, two behaviours:
//
//   single    a letter (or an icon) leads; a circle-check reveals on the right
//   multiple  a checkbox leads and IS the state; nothing on the right
//
// The checkbox is the real <Checkbox>'s box and tick (base/checkbox.tsx exports
// both), NOT a redraw: a Base UI Checkbox.Root cannot be nested inside the row's
// own <button>, so the look is shared and only the host element differs.
// ===========================================================================
const LETTERS = "ABCDEFGHIJ"

/** the leading badge's seat, in px. The letter and the checkbox share it so a
 *  single-select and a multi-select list line their labels up identically. */
const BADGE = 22

export type Choice = {
  value: string
  label: React.ReactNode
  /** what picking this one means, in AS FEW WORDS AS POSSIBLE ("Freezes data").
   *  It rides at the RIGHT END of the row, not under the label: these rows are
   *  one line each, and a second line under every label turned a two-option pick
   *  into a paragraph (Bal, 2026-08-27). The reveal check fades in to its right,
   *  in room the row keeps for it; it never gets a row of its own. */
  desc?: React.ReactNode
  /** the leading badge: a letter by default (A / B / C). An ICON instead when the
   *  options have a real symbol of their own — a camera for a snapshot, a live
   *  dot for a streaming board — which says more at a glance than a letter does.
   *  Ignored in `multiple` mode, where the badge is the checkbox. */
  icon?: IconName
  key?: string
  /** the option exists but can't be picked yet (a view a plan hasn't earned) */
  disabled?: boolean
  /** a row that is NOT an answer (the agent's "Type your own answer"): picked,
   *  it holds in the ink, never the confirmation green, and shows no check
   *  (Bal, 2026-10-13) */
  neutral?: boolean
}

type ChoicesProps = Omit<React.ComponentProps<"div">, "onChange"> & {
  options: Choice[]
  value?: string | null
  defaultValue?: string | null
  onValueChange?: (value: string) => void
  /** the checklist variant: a checkbox leads every row, many can be on, and the
   *  trailing reveal check is suppressed. Drive it with `values` /
   *  `onValuesChange`; `value` / `onValueChange` are ignored. */
  multiple?: boolean
  values?: string[]
  defaultValues?: string[]
  onValuesChange?: (values: string[]) => void
}

function Choices({
  options,
  value,
  defaultValue = null,
  onValueChange,
  multiple = false,
  values,
  defaultValues,
  onValuesChange,
  className,
  ...props
}: ChoicesProps) {
  const [internal, setInternal] = React.useState<string | null>(defaultValue)
  const [internalMulti, setInternalMulti] = React.useState<string[]>(defaultValues ?? [])
  const current = value !== undefined ? value : internal
  const currentMulti = values !== undefined ? values : internalMulti

  const pick = (v: string) => {
    if (multiple) {
      const next = currentMulti.includes(v) ? currentMulti.filter((x) => x !== v) : [...currentMulti, v]
      if (values === undefined) setInternalMulti(next)
      onValuesChange?.(next)
      return
    }
    if (value === undefined) setInternal(v)
    onValueChange?.(v)
  }

  return (
    <div data-slot="choices" data-multiple={multiple || undefined} className={cn("flex w-full flex-col gap-2", className)} {...props}>
      {options.map((opt, i) => {
        const selected = multiple ? currentMulti.includes(opt.value) : current === opt.value
        return (
          <button
            key={opt.value}
            type="button"
            role={multiple ? "checkbox" : undefined}
            aria-checked={multiple ? selected : undefined}
            data-selected={selected || undefined}
            disabled={opt.disabled}
            onClick={() => pick(opt.value)}
            className={cn(
              "group/choice flex w-full items-center gap-2 rounded-lg border px-3 py-2.5 text-left transition-[border-color,background]",
              /* the answer TAKEN stays at full strength when the list goes
                 quiet (Bal, 2026-10-11): only the rows not picked fade */
              "disabled:pointer-events-none",
              !selected && "disabled:opacity-45",
              selected && opt.neutral
                ? "border-foreground bg-[color-mix(in_oklab,var(--foreground)_5%,var(--card))]"
                : selected
                  ? "border-success bg-[var(--success-tint)] dark:bg-[color-mix(in_oklab,var(--success)_18%,var(--card))]"
                  : "border-border-strong bg-card hover:bg-[color-mix(in_oklab,var(--foreground)_4%,transparent)]"
            )}
          >
            {multiple ? (
              /* the real checkbox's box + tick, on a span because this row is
                 already a button (see the note at the top of the file) */
              <span
                data-checked={selected || undefined}
                className={cn(CHECKBOX_BOX_CLASS, "p-[3px] data-[checked]:border-success data-[checked]:bg-success")}
                style={{ width: BADGE, height: BADGE }}
              >
                <CheckboxTick checked={selected} box={BADGE} tone="success" />
              </span>
            ) : (
              <KeyBadge icon={opt.icon} selected={selected && !opt.neutral} tone="success" className={cn(selected && opt.neutral && "border-foreground text-foreground")}>
                {opt.key ?? LETTERS[i]}
              </KeyBadge>
            )}
            <span className="min-w-0 flex-1 text-base leading-5 font-semibold text-foreground">{opt.label}</span>
            {opt.desc != null && (
              <span className="shrink-0 text-xs leading-[1.45] font-normal text-muted-foreground">{opt.desc}</span>
            )}
            {!multiple && (
              /* the seat is laid out whether or not a check can show in it (a
                 chosen neutral row shows none), so every row's label has the
                 same room and no row reflows on a state change */
              <span
                className={cn(
                  "ml-2 flex w-5 shrink-0 items-center justify-center transition-[opacity,transform] duration-200 [transition-timing-function:var(--ease-emphasized)]",
                  selected && opt.neutral
                    ? "invisible"
                    : "scale-75 opacity-0 group-hover/choice:scale-100 group-hover/choice:opacity-100 group-data-[selected]/choice:scale-100 group-data-[selected]/choice:opacity-100"
                )}
                aria-hidden={!selected || undefined}
              >
                <Checkmark filled={selected} size={20} tone="success" />
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}

export { Choices }
export type { ChoicesProps }

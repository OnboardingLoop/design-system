import * as React from "react"

import { cn } from "@/lib/utils"
import { Icon } from "../base/icon"
import { Input } from "../base/input"
import { Button, SEND_ICON_SIDE } from "../base/button"

// Ported from the kit (kit/chat.css). Three chat-input parts:
//   Chatbar   — the compact input, mic + send nested in one box
//   Composer  — the field + a reveal-label Send button outside it
//   SuggestionChips / SuggestionChip — quick-reply chips

function Chatbar({
  placeholder = "Ask me anything…",
  className,
  ...props
}: React.ComponentProps<"div"> & { placeholder?: string }) {
  return (
    <div
      data-slot="chatbar"
      className={cn(
        "flex items-center gap-2 rounded-md border border-border-strong bg-card py-2 pr-2 pl-3.5 transition-colors focus-within:border-primary",
        className
      )}
      {...props}
    >
      <input
        placeholder={placeholder}
        className="min-w-0 flex-1 border-none bg-transparent text-base text-foreground outline-none placeholder:text-[color-mix(in_oklab,var(--muted-foreground)_55%,transparent)]"
      />
      <button
        type="button"
        aria-label="Voice"
        className="grid size-9 shrink-0 place-items-center rounded-sm text-muted-foreground transition-colors hover:bg-[color-mix(in_oklab,var(--foreground)_5%,transparent)]"
      >
        <Icon name="microphone" size={18} />
      </button>
      <button
        type="button"
        aria-label="Send"
        className="grid size-9 shrink-0 place-items-center rounded-sm border text-primary transition-transform hover:-translate-y-px"
        style={{ background: "var(--accent-tint)", borderColor: "color-mix(in srgb, var(--primary) 30%, white)" }}
      >
        <Icon name="send" size={18} />
      </button>
    </div>
  )
}

/* The field + a reveal-label Send button outside it.
 *
 * It has always been DECORATIVE — a shape in the styleguide with no value and
 * nowhere to send to — and that is still what you get if you pass nothing. The
 * Fit Check needed a REAL one for its opening question (2026-08-28), so the
 * live behaviour is additive: pass `onSubmit` and it becomes a working field
 * that submits on Enter and on the button, disables the button while empty, and
 * (with `autoFocus`) takes the caret when it mounts. `value`/`onValueChange`
 * make it controlled for a host that needs to read the draft.
 *
 * The alternative was a second composer in the web layer, which is how the
 * product's chrome and the site's chrome drift apart. */
function Composer({
  placeholder = "Follow up…",
  value,
  onValueChange,
  onSubmit,
  disabled,
  autoFocus,
  className,
  ...props
}: Omit<React.ComponentProps<"div">, "onSubmit"> & {
  placeholder?: string
  value?: string
  onValueChange?: (value: string) => void
  /** makes the composer live: called with the trimmed text on Enter or Send */
  onSubmit?: (value: string) => void
  disabled?: boolean
  autoFocus?: boolean
}) {
  const [internal, setInternal] = React.useState("")
  const current = value !== undefined ? value : internal
  const set = (v: string) => {
    if (value === undefined) setInternal(v)
    onValueChange?.(v)
  }
  const send = () => {
    const text = current.trim()
    if (!text || disabled || !onSubmit) return
    onSubmit(text)
    set("")
  }
  const live = !!onSubmit

  return (
    <div data-slot="composer" className={cn("flex items-center gap-2", className)} {...props}>
      {/* CONTROLLED ALWAYS, even when decorative. It used to bind `value` only
          in live mode, so a composer that STARTS decorative and later gains an
          `onSubmit` (the Fit Check's, which is locked until the optional
          upgrade) flipped uncontrolled to controlled and React warned. The
          field's behaviour is unchanged either way; only `onSubmit` decides
          whether Enter and the button do anything. */}
      <Input
        placeholder={placeholder}
        className="flex-1"
        value={current}
        disabled={disabled}
        autoFocus={autoFocus}
        onChange={(e: React.ChangeEvent<HTMLInputElement>) => set(e.target.value)}
        onKeyDown={(e: React.KeyboardEvent<HTMLInputElement>) => {
          if (live && e.key === "Enter") {
            e.preventDefault()
            send()
          }
        }}
      />
      <Button
        variant="secondary"
        size="icon"
        revealLabel="Send"
        revealIconSide={SEND_ICON_SIDE}
        aria-label="Send"
        className="bp-ico-host"
        {...(live ? { onClick: send, disabled: disabled || !current.trim() } : null)}
      >
        <Icon name="send" size={20} loop="fly" />
      </Button>
    </div>
  )
}

function SuggestionChips({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="suggestions"
      className={cn("flex flex-wrap justify-center gap-2", className)}
      {...props}
    />
  )
}

function SuggestionChip({ className, ...props }: React.ComponentProps<"button">) {
  return (
    <button
      type="button"
      data-slot="suggestion"
      className={cn(
        "inline-flex h-9 items-center rounded-md border border-border-strong bg-card px-3.5 text-sm font-semibold text-foreground transition-colors hover:bg-[color-mix(in_oklab,var(--foreground)_4%,transparent)]",
        className
      )}
      {...props}
    />
  )
}

export { Chatbar, Composer, SuggestionChips, SuggestionChip }

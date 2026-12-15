import * as React from "react"
import { Input as InputPrimitive } from "@base-ui/react/input"

import { cn } from "@/lib/utils"

// Ported to the kit's field control (kit/field.css .bp-field__input inside
// .bp-field__control): 34px, 14px text, 16px squircle, 14px pad, crisp border,
// accent focus (border -> primary + 3px accent-tint).
//
// THE FILLED VALUE READS AT 500, not 600 (Bal, 2026-10-07: "it seems really
// bold... it should be the same as the sample text but darker"): the
// placeholder is the muted ink at 400, the value is the foreground a step
// heavier, and nothing in a field shouts.
//
// THE ERROR STATE (Bal, 2026-10-07, the sign-in field): `aria-invalid` turns
// the border warning-orange, the focus ring the warning tint, and <InputError>
// under the field says what is wrong, in the same tone darkened for text. A
// host validates itself (`noValidate` on its form) and never lets the
// browser's own bubble ("Please fill out this field") show: it is not ours.
function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <InputPrimitive
      type={type}
      data-slot="input"
      className={cn(
        "h-[var(--ctl-h)] w-full min-w-0 rounded-lg border border-border-strong bg-card px-3.5 text-base text-foreground transition-[color,box-shadow,border-color] outline-none",
        /* THE PLACEHOLDER IS LIGHTER THAN TEXT (Bal, 2026-10-13: "a little dark
           ... make it lighter so that it's clear that it's not the real
           text"): the muted grey at 55%, mixed where it is worn so a skin's
           own grey follows; textarea, chat field, composer and menu search
           wear the same mix */
        "placeholder:text-[color-mix(in_oklab,var(--muted-foreground)_55%,transparent)] [&:not(:placeholder-shown)]:font-medium",
        "focus:border-primary focus:shadow-[0_0_0_3px_var(--accent-tint)]",
        "disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-45",
        "aria-invalid:border-[var(--warning)] aria-invalid:focus:border-[var(--warning)] aria-invalid:focus:shadow-[0_0_0_3px_var(--warning-tint)]",
        className
      )}
      {...props}
    />
  )
}

/** THE ERROR LINE under a field: small, in the warning tone darkened for
 *  text so it reads on the page, and announced (`role="alert"`). Give it an
 *  id and point the field's `aria-describedby` at it. */
function InputError({ className, ...props }: React.ComponentProps<"p">) {
  return (
    <p
      role="alert"
      data-slot="input-error"
      className={cn("m-0 text-sm leading-5 text-[color-mix(in_srgb,var(--warning)_72%,var(--foreground))]", className)}
      {...props}
    />
  )
}

export { Input, InputError }

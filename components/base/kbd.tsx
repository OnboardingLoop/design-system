import * as React from "react"

import { cn } from "@/lib/utils"

/** a key, drawn the way the launcher's ⌘K hint draws one (launcher.css,
 *  `.launcher__kbd, .bp-kbd`: one rule, so a key badge beside a hint reads
 *  the same as the one on the pill). Added 2026-10-21 for the Ideas deck's
 *  key hints. */
export function Kbd({ className, ...props }: React.ComponentProps<"kbd">) {
  return <kbd data-slot="kbd" className={cn("bp-kbd font-sans", className)} {...props} />
}

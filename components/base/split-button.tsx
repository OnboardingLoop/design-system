import * as React from "react"

import { cn } from "@/lib/utils"
import { Button, type ButtonProps } from "./button"
import { Icon, type IconName } from "./icon"

// A SPLIT BUTTON (2026-09-30): one pill, two presses. The words on the left
// are the main action; the glyph on the right is a second, smaller one that
// belongs to the same thing (Preview Page, and beside it the link to copy).
// Both halves are the house Button in the same variant and size, and the seam
// between them is a hairline in the button's own foreground, so the pair reads
// as one control rather than two buttons standing close.
//
// The inner corners are squared by CSS on the wrapper (kit.css .bp-split), not
// by the buttons: a Button never knows which side of a seam it is on. The main
// press keeps the primary's hover icon (`revealIcon`), like every other
// primary button (2026-09-30).
type SplitButtonProps = ButtonProps & {
  /** the glyph on the second press */
  icon: IconName
  /** what the second press is, for the screen reader and the title */
  iconLabel: string
  onIconClick?: (e: React.MouseEvent<HTMLButtonElement>) => void
}

function SplitButton({ icon, iconLabel, onIconClick, variant = "primary", size = "default", className, children, ...props }: SplitButtonProps) {
  return (
    <span data-slot="split-button" className={cn("bp-split inline-flex items-stretch", className)}>
      <Button variant={variant} size={size} className="bp-split__main" {...props}>
        {children}
      </Button>
      <Button
        type="button"
        variant={variant}
        size={size === "sm" ? "icon-sm" : size === "lg" ? "icon-lg" : "icon"}
        className="bp-split__side"
        aria-label={iconLabel}
        title={iconLabel}
        onClick={onIconClick}
      >
        <Icon name={icon} size={size === "sm" ? 16 : 18} />
      </Button>
    </span>
  )
}

export { SplitButton }
export type { SplitButtonProps }

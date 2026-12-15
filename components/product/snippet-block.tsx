import * as React from "react"

import { cn } from "@/lib/utils"
import { Icon } from "../base/icon"
import { Button } from "../base/button"

/* ============================================================================
   SnippetBlock — a piece of code somebody has to paste somewhere: the well
   (comment lines picked out), where-it-goes beside a Copy button under it, and
   nothing else.

   ★ PROMOTED OUT OF THE [client] DEMO 2026-09-13 (it was [client]'s),
   the day [client].com's MCP page wanted to hand over a server URL, a terminal
   command and a config file the same way the portal hands over its install
   snippets. Second consumer, so it moved here; the portal imports it back. Its
   styles moved with it, from the demo's stylesheet into kit.css (`.pv-snip*`).
   ========================================================================== */
export function SnippetBlock({
  code,
  caption,
  className,
  copyProps,
  ...rest
}: {
  code: string
  caption: React.ReactNode
  className?: string
  /** props for the Copy button — the DOM hook a host's coach points at */
  copyProps?: React.ComponentProps<"button">
} & React.ComponentProps<"div">) {
  const [copied, setCopied] = React.useState(false)
  const copy = () => {
    navigator.clipboard?.writeText(code).catch(() => {})
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1600)
  }
  return (
    <div {...rest} className={cn("pv-snip", className)}>
      <pre className="pv-snip__code">
        {code.split("\n").map((line, i) => (
          <span key={i} className={line.trimStart().startsWith("<!--") ? "pv-snip__comment" : undefined}>
            {line}
            {"\n"}
          </span>
        ))}
      </pre>
      <div className="pv-snip__meta">
        <span className="min-w-0 flex-1">{caption}</span>
        <Button size="sm" variant="secondary" onClick={copy} {...copyProps}>
          <Icon name={copied ? "check" : "copy"} size={16} />
          {copied ? "Copied" : "Copy"}
        </Button>
      </div>
    </div>
  )
}


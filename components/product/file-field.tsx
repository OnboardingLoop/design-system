import * as React from "react"

import { Icon, type IconName } from "../base/icon"

/* ============================================================================
   FileField: pick ONE file (promoted 2026-10-11 from the launcher's Add
   Context modal, on its second use: the map's step 3, the walkthrough
   video). Empty, a dashed well that says what to upload; picked, the file's
   row with its name, "Uploaded" in green and a way to take it off. The
   value is the file's name (`null` for none); the File itself is handed to
   `onFile` for a host that sends it somewhere.
   ========================================================================== */
type FileFieldProps = {
  /** the picked file's name, or null */
  value: string | null
  onChange: (name: string | null) => void
  /** the picked File, for a host that uploads it */
  onFile?: (file: File | null) => void
  /** the input's `accept` */
  accept?: string
  /** what the empty well says ("Upload a PDF or .md file") */
  placeholder: React.ReactNode
  /** the glyph on the picked file's row */
  icon?: IconName
}

function FileField({ value, onChange, onFile, accept, placeholder, icon = "file-text" }: FileFieldProps) {
  const input = React.useRef<HTMLInputElement>(null)
  /* cleared from outside (a form reset): the input forgets its file too, so
     the same one can be picked again */
  React.useEffect(() => {
    if (value == null && input.current) input.current.value = ""
  }, [value])
  return (
    <>
      <input
        ref={input}
        type="file"
        accept={accept}
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0] ?? null
          onChange(f?.name ?? null)
          onFile?.(f)
        }}
      />
      {value ? (
        <div data-slot="file-field" className="flex items-center gap-2 rounded-lg [corner-shape:superellipse(1.5)] border border-border-strong bg-card px-3 py-2 text-sm">
          <Icon name={icon} size={16} className="shrink-0 text-primary" />
          <span className="min-w-0 flex-1 truncate text-foreground">{value}</span>
          <span className="shrink-0 text-xs font-medium text-success">Uploaded</span>
          <button
            type="button"
            aria-label="Remove file"
            className="shrink-0 text-muted-foreground hover:text-foreground"
            onClick={() => {
              onChange(null)
              onFile?.(null)
            }}
          >
            <Icon name="x" size={14} />
          </button>
        </div>
      ) : (
        <button
          type="button"
          data-slot="file-field"
          onClick={() => input.current?.click()}
          className="flex items-center justify-center gap-2 rounded-lg [corner-shape:superellipse(1.5)] border border-dashed border-border-strong bg-card px-3 py-3 text-sm text-muted-foreground transition-colors hover:border-primary hover:text-foreground"
        >
          <Icon name="upload" size={16} />
          {placeholder}
        </button>
      )}
    </>
  )
}

export { FileField }
export type { FileFieldProps }

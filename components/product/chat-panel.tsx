"use client"

import * as React from "react"
import type { ThinkMark } from "./think-marks"

import { cn } from "@/lib/utils"
import { Icon } from "../base/icon"
import { Button, SEND_ICON_SIDE } from "../base/button"
import { IconButton } from "../base/icon-button"
import { Conversation, type ConversationHandle } from "./conversation"
import { ColumnHeader, ColumnTitle } from "./layout-column"
import { Dropdown, DropdownTrigger, DropdownContent, DropdownItem } from "./dropdown"
import { AttachChip, type Attachment } from "./attach-chip"

// The col-4 AI chat side panel: a header (title + Options menu + close) over the
// live <Conversation> (host-driven), with a follow-up composer footer. A thin,
// reusable shell — the SUBSTANCE is the shared conversation engine + the DS
// Button; the host drives turns and history through the forwarded apiRef, and
// owns what the agent says (kept out of the DS). Promoted from the starter's
// col-4 so every agent surface can dock a chat.
//
// THE HEADER IS OPTIONAL (2026-08-29). Pass no `title` and no `onClose` and the
// panel is just the thread over its composer. The site's Fit Check wanted the
// panel with nothing above the conversation — it is one page, so a panel title
// naming the page and an X that closes nothing were both chrome for a chrome's
// sake. Making the header conditional here is what stopped the site from
// growing its own copy of this panel.

export type ChatPanelOption = "save" | "unsave" | "rename" | "archive"

type ChatPanelProps = {
  agent: { avatar: string; name?: string; role?: string }
  /** the user's avatar as HTML; the guest (guest-avatar.tsx) when omitted.
   *  Forwarded to <Conversation> */
  userAvatar?: string
  /** the panel's header title. Omit it (with `onClose`) for a headerless panel:
   *  the thread runs straight to the top of whatever holds it. */
  title?: string
  /** show the "Un-save Chat" (filled bookmark) treatment instead of "Save Chat" */
  saved?: boolean
  onClose?: () => void
  onSend: (text: string) => void
  onOption?: (act: ChatPanelOption) => void
  /** the composer's placeholder ("Follow up…" by default) */
  placeholder?: string
  /** padding etc. for the thread's own scroller, forwarded to <Conversation> */
  chatClassName?: string
  /** staged card attachments shown as chips above the composer (host-owned) */
  attachments?: Attachment[]
  onRemoveAttachment?: (index: number) => void
  /** the ConversationHandle, forwarded so the host can drive turns + history */
  apiRef?: React.Ref<ConversationHandle>
  /** the attachment chips' glyph (see Conversation.attachIcon) */
  attachIcon?: "paperclip" | "pencil"
  /** the agent's thinking cadence, forwarded to <Conversation> (see
   *  ConvoOptions.thinkMs). Omit for the engine's own ~3s beat. */
  thinkMs?: number
  /** a block at the top of the thread: what the conversation is ABOUT (see
   *  Conversation.lead). The panel with a lead and no turns yet is the
   *  DETAIL state: the thing open, the composer under it, no conversation
   *  until something is typed. */
  lead?: React.ReactNode
  /** a block at the FOOT of the panel, over the composer (a step's Save
   *  button, the map app, 2026-10-15); nothing by default */
  foot?: React.ReactNode
  /** the thinking marks to cycle, one per turn (Conversation `thinkingCycle`) */
  thinkingCycle?: ThinkMark[]
  className?: string
}

function ChatPanel({ agent, userAvatar, title, saved, onClose, onSend, onOption, attachments = [], onRemoveAttachment, apiRef,
  attachIcon, thinkMs, thinkingCycle, lead, foot, placeholder = "Follow up…", chatClassName = "ws-chat__body", className }: ChatPanelProps) {
  const [text, setText] = React.useState("")
  const taRef = React.useRef<HTMLTextAreaElement>(null)
  const canSend = text.trim().length > 0 || attachments.length > 0

  // auto-grow the composer to <=3 lines, then scroll its own overflow
  React.useEffect(() => {
    const ta = taRef.current
    if (!ta) return
    if (!ta.value) {
      ta.style.height = "40px"
      return
    }
    ta.style.height = "auto"
    ta.style.height = Math.min(ta.scrollHeight, 80) + "px"
    ta.scrollTop = ta.scrollHeight
  }, [text])

  const submit = () => {
    const t = text.trim()
    if (!t && attachments.length === 0) return // allow send with attachments + no text
    setText("")
    onSend(t)
  }

  return (
    <div className={cn("flex h-full min-h-0 flex-col", className)}>
      {title || onClose ? (
      <ColumnHeader className="gap-2.5 pr-3 pl-5">
        <ColumnTitle as="h2">{title}</ColumnTitle>
        {onOption ? (
        <Dropdown>
          <DropdownTrigger className="bp-chev-host inline-flex h-8 shrink-0 items-center gap-1 rounded-[var(--ctl-radius)] [corner-shape:superellipse(1.5)] border border-border-strong bg-[linear-gradient(180deg,var(--ctl-face),var(--ctl-face-2))] pr-2 pl-2.5 text-sm font-medium text-[var(--ctl-ink)] shadow-[0_1px_2px_rgba(10,13,18,0.05)] outline-none transition-colors hover:border-[var(--ctl-line-hover)] data-[popup-open]:border-primary data-[popup-open]:shadow-[0_0_0_3px_var(--accent-tint)]">
            Options
            <Icon name="chevron-down" size={16} className="bp-chev text-muted-foreground" />
          </DropdownTrigger>
          <DropdownContent positionerClassName="z-[130]">
            <DropdownItem icon="bookmark" iconFilled={saved} onClick={() => onOption?.(saved ? "unsave" : "save")}>
              {saved ? "Un-save Chat" : "Save Chat"}
            </DropdownItem>
            <DropdownItem icon="pencil" onClick={() => onOption?.("rename")}>
              Rename
            </DropdownItem>
            <DropdownItem icon="archive" onClick={() => onOption?.("archive")}>
              Archive
            </DropdownItem>
          </DropdownContent>
        </Dropdown>
        ) : null}
        {onClose ? <IconButton icon="x" motion="rotate" onClick={onClose} aria-label="Close chat" /> : null}
      </ColumnHeader>
      ) : null}

      <Conversation
        apiRef={apiRef}
        avatar={agent.avatar}
        name={agent.name}
        role={agent.role}
        userName="You"
        userAvatar={userAvatar}
        attachIcon={attachIcon}
        thinking="bulb"
        thinkingCycle={thinkingCycle}
        thinkMs={thinkMs}
        lead={lead}
        className="min-h-0 flex-1"
        chatClassName={chatClassName}
      />

      <div className="ws-chat__foot">
        {foot && <div className="ws-chat__foot-block mb-3">{foot}</div>}
        {attachments.length > 0 && (
          <div className="mb-2 flex flex-col gap-1.5 pr-[54px]">
            {attachments.map((a, i) => (
              <AttachChip key={i} att={a} icon={attachIcon} className="bp-attach--field" onRemove={() => onRemoveAttachment?.(i)} />
            ))}
          </div>
        )}
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1 rounded-2xl [corner-shape:superellipse(1.5)] border border-border-strong bg-card transition-colors focus-within:border-primary">
            <textarea
              ref={taRef}
              rows={1}
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault()
                  submit()
                }
              }}
              placeholder={placeholder}
              className="block max-h-20 min-h-[40px] w-full resize-none bg-transparent px-3.5 py-2.5 text-base leading-5 text-foreground outline-none [scrollbar-width:none] placeholder:text-[color-mix(in_oklab,var(--muted-foreground)_55%,transparent)]"
            />
          </div>
          <Button
            variant="secondary"
            revealLabel="Send"
            revealIconSide={SEND_ICON_SIDE}
            aria-label="Send"
            disabled={!canSend}
            onClick={submit}
            className="ws-chat__send bp-ico-host"
          >
            <Icon name="send" size={20} loop="fly" />
          </Button>
        </div>
      </div>
    </div>
  )
}

export { ChatPanel }
export type { ChatPanelProps }

import React from 'react'
import './ChatBubble.css'

/** Gate 115 (G93). Who said it. */
export type ChatBubbleSide = 'sent' | 'received'

export interface ChatBubbleProps {
  /** `'sent'` is the user's message: primary fill, on-colour text, square
   *  bottom-RIGHT corner, hugs its text up to 75% of the thread and sits at
   *  the thread's end. `'received'` is Steward's answer: neutral tint, default
   *  text, square bottom-LEFT corner, the thread width less 20px. */
  side: ChatBubbleSide
  /** The message. Plain text takes body/sm; any composed content (a card of
   *  legend rows, a donut) sits in the bubble's column, 8px apart. */
  children: React.ReactNode
  id?: string
  className?: string
}

/**
 * ChatBubble — one message in a conversation thread.
 *
 * Figma: the `chat` component set authored inside the case-study section
 * `1266:14407` (`Type=Received` 1266:14416, `Type=Sent` 1266:14418) and its
 * instances / detached frames on 1266:14410–14412.
 *
 * NOT INTERACTIVE and NO ROLE of its own: a bubble is content. The consumer
 * puts the bubbles in a thread container (the MVP's `role="log"`), which owns
 * announcement and order. A bubble never takes focus.
 */
export function ChatBubble({ side, children, id, className }: ChatBubbleProps) {
  return (
    <div
      id={id}
      className={['mn-chat-bubble', `mn-chat-bubble--${side}`, 'type-body-sm', className]
        .filter(Boolean)
        .join(' ')}
    >
      {children}
    </div>
  )
}

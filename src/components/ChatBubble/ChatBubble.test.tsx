import { describe, it, expect } from 'vitest'
import { render } from '@testing-library/react'
import { axe } from 'jest-axe'
import { ChatBubble } from './ChatBubble'
import { readComponentCss, declaration } from '../../test/componentCss'
import { readGlobals, environment, resolveToken, relativeLuminance } from '../../test/tokenCss'

/* Gate 115 (v2.18.0, G93) — ChatBubble. casestudy_02 `chat` set (1266:14416
   Received, 1266:14418 Sent) and its uses on 1266:14410–14412. */

const RULES = readComponentCss('src/components/ChatBubble/ChatBubble.css')
const GLOBALS = readGlobals()
const contrast = (a: string, b: string) => {
  const [x, y] = [relativeLuminance(a)!, relativeLuminance(b)!]
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)
}
const tok = (sel: string, prop: string) => /^var\((--[\w-]+)\)$/.exec(declaration(RULES, sel, prop) ?? '')?.[1] ?? '(not a single token)'

describe('ChatBubble — markup', () => {
  it.each([
    ['sent', 'mn-chat-bubble mn-chat-bubble--sent type-body-sm'],
    ['received', 'mn-chat-bubble mn-chat-bubble--received type-body-sm'],
  ] as const)('composes side=%s', (side, cls) => {
    const { container } = render(<ChatBubble side={side}>Hi</ChatBubble>)
    expect(container.firstElementChild!.className).toBe(cls)
  })

  it('renders its children as given', () => {
    const { container } = render(
      <ChatBubble side="received">
        <p>Your biggest increases are:</p>
        <div className="probe-card">card</div>
      </ChatBubble>,
    )
    const root = container.firstElementChild!
    expect(root.children).toHaveLength(2)
    expect(root.children[0].tagName).toBe('P')
    expect(root.querySelector('.probe-card')).not.toBeNull()
  })

  it('appends className last and passes id through', () => {
    const { container } = render(<ChatBubble side="sent" id="m1" className="extra">Hi</ChatBubble>)
    expect(container.firstElementChild!.className).toBe('mn-chat-bubble mn-chat-bubble--sent type-body-sm extra')
    expect(container.firstElementChild).toHaveAttribute('id', 'm1')
  })

  it('is content: no role, no name, no live region, never focusable', () => {
    const { container } = render(<ChatBubble side="received">Hi</ChatBubble>)
    expect(
      container.querySelectorAll('[role], [aria-live], [aria-label], [aria-labelledby], [tabindex], button, a'),
    ).toHaveLength(0)
  })

  it('has no axe violations inside a role="log" thread', async () => {
    const { container } = render(
      <div role="log" aria-label="Conversation">
        <ChatBubble side="sent">Am I spending more than last month?</ChatBubble>
        <ChatBubble side="received">You spent 12% more than last month.</ChatBubble>
      </div>,
    )
    expect(await axe(container)).toHaveNoViolations()
  })
})

describe('ChatBubble — CSS', () => {
  it('binds Figma geometry: 12/16 padding, 8px radius, the subtlest shadow, 8px between children', () => {
    expect(declaration(RULES, '.mn-chat-bubble', 'padding')).toBe('var(--brand-scale-300) var(--brand-scale-400)')
    expect(declaration(RULES, '.mn-chat-bubble', 'border-radius')).toBe('var(--brand-scale-200)')
    expect(declaration(RULES, '.mn-chat-bubble', 'box-shadow')).toBe('var(--shadow-subtlest)')
    expect(declaration(RULES, '.mn-chat-bubble', 'gap')).toBe('var(--brand-scale-200)')
    expect(declaration(RULES, '.mn-chat-bubble', 'flex-direction')).toBe('column')
  })

  it('sent: primary fill, on-colour text, square bottom-right, hug to 75%, at the end', () => {
    expect(tok('.mn-chat-bubble--sent', 'background')).toBe('--mapped-surface-primary-default')
    expect(tok('.mn-chat-bubble--sent', 'color')).toBe('--mapped-text-on-color-body')
    expect(declaration(RULES, '.mn-chat-bubble--sent', 'border-bottom-right-radius')).toBe('0')
    expect(declaration(RULES, '.mn-chat-bubble--sent', 'border-bottom-left-radius')).toBeUndefined()
    expect(declaration(RULES, '.mn-chat-bubble--sent', 'width')).toBe('fit-content')
    expect(declaration(RULES, '.mn-chat-bubble--sent', 'max-width')).toBe('75%')
    expect(declaration(RULES, '.mn-chat-bubble--sent', 'margin-left')).toBe('auto')
  })

  it('received: neutral tint, default text, square bottom-left, the thread less 20px, at the start', () => {
    expect(tok('.mn-chat-bubble--received', 'background')).toBe('--mapped-surface-neutral-tint')
    expect(tok('.mn-chat-bubble--received', 'color')).toBe('--mapped-text-default-default')
    expect(declaration(RULES, '.mn-chat-bubble--received', 'border-bottom-left-radius')).toBe('0')
    expect(declaration(RULES, '.mn-chat-bubble--received', 'border-bottom-right-radius')).toBeUndefined()
    expect(declaration(RULES, '.mn-chat-bubble--received', 'width')).toBe('calc(100% - var(--brand-scale-500))')
    expect(declaration(RULES, '.mn-chat-bubble--received', 'margin-right')).toBe('auto')
  })

  it('keeps text at AA (4.5:1) on both fills in both themes', () => {
    for (const theme of ['light', 'dark'] as const) {
      const env = environment(GLOBALS, theme)
      for (const side of ['.mn-chat-bubble--sent', '.mn-chat-bubble--received'])
        expect(
          contrast(resolveToken(tok(side, 'color'), env), resolveToken(tok(side, 'background'), env)),
          `${theme} ${side}`,
        ).toBeGreaterThanOrEqual(4.5)
    }
  })
})

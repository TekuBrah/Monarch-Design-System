import { describe, it, expect, vi } from 'vitest'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { axe } from 'jest-axe'
import { useState } from 'react'
import { CodeInput } from './CodeInput'
import type { CodeInputProps } from './CodeInput'
import { readComponentCss } from '../../test/componentCss'
import type { CssRule } from '../../test/componentCss'

/* Gate 119 (v2.19.0), R119-1 — CodeInput.

   jsdom applies no CSS, so the rules are read statically from CodeInput.css,
   and the geometry, caret blink and paste are the Gate 119 browser record. */

const CSS = readComponentCss('src/components/CodeInput/CodeInput.css')
const rule = (rules: CssRule[], selector: string, context: string[] = []) =>
  rules.find(r => r.selectors.includes(selector) && r.context.join('|') === context.join('|'))

type HarnessProps = Partial<Omit<CodeInputProps, 'value' | 'onChange' | 'ariaLabel' | 'ariaLabelledBy'>> & {
  initial?: string
  spy?: (v: string) => void
}
function Harness({ initial = '', spy, ...rest }: HarnessProps) {
  const [value, setValue] = useState(initial)
  return (
    <CodeInput
      ariaLabel="Verification code"
      value={value}
      onChange={v => {
        setValue(v)
        spy?.(v)
      }}
      {...rest}
    />
  )
}

const input = () => screen.getByRole('textbox') as HTMLInputElement
const slots = (c: HTMLElement) => [...c.querySelectorAll('.mn-code-input__slot')] as HTMLElement[]
const activeIndex = (c: HTMLElement) => slots(c).findIndex(s => s.classList.contains('mn-code-input__slot--active'))

const paste = (el: HTMLElement, text: string) => {
  const e = new Event('paste', { bubbles: true, cancelable: true }) as Event & { clipboardData: unknown }
  e.clipboardData = { getData: () => text }
  act(() => {
    el.dispatchEvent(e)
  })
  return e
}
const beforeInput = (el: HTMLElement, inputType: string, data: string | null) => {
  const e = new InputEvent('beforeinput', { bubbles: true, cancelable: true, inputType, data })
  act(() => {
    el.dispatchEvent(e)
  })
  return e
}

describe('CodeInput — structure and name (R119-1)', () => {
  it('renders ONE native text input with the fixed attributes', () => {
    render(<Harness />)
    expect(screen.getAllByRole('textbox')).toHaveLength(1)
    const el = input()
    expect(el).toHaveAttribute('type', 'text')
    expect(el).toHaveAttribute('inputmode', 'numeric')
    expect(el).toHaveAttribute('autocomplete', 'one-time-code')
    expect(el).toHaveAttribute('pattern', '[0-9]*')
    expect(el).toHaveAttribute('maxlength', '6')
  })

  it('draws `length` slots, each aria-hidden, and maxLength follows it', () => {
    const six = render(<Harness />)
    expect(slots(six.container)).toHaveLength(6)
    six.unmount()
    const { container } = render(<Harness length={4} />)
    expect(slots(container)).toHaveLength(4)
    for (const s of slots(container)) expect(s).toHaveAttribute('aria-hidden', 'true')
    expect(input()).toHaveAttribute('maxlength', '4')
  })

  it('draws each digit in its slot and marks it filled', () => {
    const { container } = render(<Harness initial="123" />)
    expect(slots(container).map(s => s.textContent)).toEqual(['1', '2', '3', '', '', ''])
    expect(slots(container).map(s => s.classList.contains('mn-code-input__slot--filled'))).toEqual([true, true, true, false, false, false])
    expect(input()).toHaveValue('123')
  })

  it('is named by ariaLabel', () => {
    render(<Harness />)
    expect(screen.getByRole('textbox', { name: 'Verification code' })).toBeInTheDocument()
  })

  it('is named by ariaLabelledBy', () => {
    render(
      <>
        <h1 id="otp-title">Verify your phone</h1>
        <CodeInput ariaLabelledBy="otp-title" value="" onChange={() => {}} />
      </>,
    )
    const el = screen.getByRole('textbox', { name: 'Verify your phone' })
    expect(el).toHaveAttribute('aria-labelledby', 'otp-title')
    expect(el).not.toHaveAttribute('aria-label')
  })

  it('requires exactly one of ariaLabel and ariaLabelledBy (type-level)', () => {
    const noop = () => {}
    // @ts-expect-error — a code input with no accessible name
    const none = <CodeInput value="" onChange={noop} />
    // @ts-expect-error — two names at once
    const both = <CodeInput ariaLabel="Code" ariaLabelledBy="t" value="" onChange={noop} />
    expect([none, both]).toHaveLength(2)
  })

  it('keeps the digits out of the accessibility tree (the input carries the value)', () => {
    const { container } = render(<Harness initial="482" />)
    const row = container.querySelector('.mn-code-input__row')!
    for (const child of row.children) {
      if (child.tagName === 'INPUT') continue
      expect(child).toHaveAttribute('aria-hidden', 'true')
    }
    expect(screen.queryByText('4')).not.toBeNull()
    expect(screen.getByRole('textbox')).toHaveValue('482')
  })

  it('passes id, name and autoFocus to the input', () => {
    render(<Harness id="otp" name="otp" autoFocus />)
    const el = input()
    expect(el).toHaveAttribute('id', 'otp')
    expect(el).toHaveAttribute('name', 'otp')
    expect(el).toHaveFocus()
  })

  it.each([
    ['empty', {}],
    ['filled', { initial: '123456' }],
    ['helper', { helper: 'Resend code in 29s' }],
    ['error', { initial: '123456', error: 'That code didn’t match.', isInvalid: true }],
    ['disabled', { initial: '12', isDisabled: true }],
  ] as const)('has no axe violations: %s', async (_, props) => {
    const { container } = render(<Harness {...props} />)
    expect(await axe(container)).toHaveNoViolations()
  })
})

describe('CodeInput — messages (R119-1, R119-5)', () => {
  it('renders a helper FieldMessage and describes the input by it', () => {
    const { container } = render(<Harness id="otp" helper="Resend code in 29s" />)
    const line = container.querySelector('#otp-helper')!
    expect(line).toHaveClass('mn-field-message')
    expect(line).toHaveTextContent('Resend code in 29s')
    expect(input()).toHaveAttribute('aria-describedby', 'otp-helper')
    expect(input()).not.toHaveAttribute('aria-invalid')
  })

  it('error replaces helper and sets aria-invalid, but does not repaint the slots', () => {
    const { container } = render(<Harness id="otp" helper="h" error="That code didn’t match." />)
    expect(container.querySelector('#otp-helper')).toBeNull()
    expect(container.querySelector('#otp-error')).toHaveTextContent('That code didn’t match.')
    expect(input()).toHaveAttribute('aria-invalid', 'true')
    expect(input()).toHaveAttribute('aria-describedby', 'otp-error')
    expect(container.firstElementChild).not.toHaveClass('mn-code-input--invalid')
  })

  it('isInvalid paints every slot and sets aria-invalid, with no message', () => {
    const { container } = render(<Harness isInvalid />)
    expect(container.firstElementChild).toHaveClass('mn-code-input--invalid')
    expect(input()).toHaveAttribute('aria-invalid', 'true')
    expect(input()).not.toHaveAttribute('aria-describedby')
    expect(container.querySelector('.mn-field-message')).toBeNull()
  })

  it('keeps the caller’s ariaDescribedBy first, then the message line', () => {
    render(<Harness id="otp" ariaDescribedBy="sent-to" helper="Resend code in 29s" />)
    expect(input()).toHaveAttribute('aria-describedby', 'sent-to otp-helper')
  })

  it.each([[''], [null], [false]] as const)('renders no line for an absent message (%s)', value => {
    const { container } = render(<Harness helper={value} error={value} />)
    expect(container.querySelector('.mn-field-message')).toBeNull()
    expect(input()).not.toHaveAttribute('aria-describedby')
  })
})

describe('CodeInput — sanitising (R119-1)', () => {
  it('reports digits only on change', () => {
    const spy = vi.fn()
    render(<Harness spy={spy} />)
    fireEvent.change(input(), { target: { value: '1a2 b3' } })
    expect(spy).toHaveBeenLastCalledWith('123')
    expect(input()).toHaveValue('123')
  })

  it('reports at most `length` digits on change', () => {
    const spy = vi.fn()
    render(<Harness spy={spy} length={4} />)
    fireEvent.change(input(), { target: { value: '123456' } })
    expect(spy).toHaveBeenLastCalledWith('1234')
  })

  it('does not report a change that sanitises to the current value', () => {
    const spy = vi.fn()
    render(<Harness initial="12" spy={spy} />)
    fireEvent.change(input(), { target: { value: '12x' } })
    expect(spy).not.toHaveBeenCalled()
  })

  it('a pasted complete code REPLACES the value, spaces and dashes stripped', () => {
    const spy = vi.fn()
    render(<Harness initial="9" spy={spy} />)
    const e = paste(input(), '123 456')
    expect(e.defaultPrevented).toBe(true)
    expect(spy).toHaveBeenLastCalledWith('123456')
  })

  it('a pasted code longer than `length` replaces and is cut to `length`', () => {
    const spy = vi.fn()
    render(<Harness initial="12" spy={spy} />)
    paste(input(), '9876543210')
    expect(spy).toHaveBeenLastCalledWith('987654')
  })

  it('a shorter paste is added at the end', () => {
    const spy = vi.fn()
    render(<Harness initial="1" spy={spy} />)
    paste(input(), '2-3')
    expect(spy).toHaveBeenLastCalledWith('123')
  })

  it('a short code with separators is added, not substituted (its DIGITS decide)', () => {
    const spy = vi.fn()
    render(<Harness initial="12" spy={spy} />)
    paste(input(), '3-4-5-6')
    expect(spy).toHaveBeenLastCalledWith('123456')
  })

  it('a paste with no digits changes nothing', () => {
    const spy = vi.fn()
    render(<Harness initial="1" spy={spy} />)
    const e = paste(input(), 'abc')
    expect(e.defaultPrevented).toBe(true)
    expect(spy).not.toHaveBeenCalled()
  })

  it('beforeinput: a multi-character insertion is cancelled and committed as digits', () => {
    const spy = vi.fn()
    render(<Harness spy={spy} />)
    const e = beforeInput(input(), 'insertText', '123 456')
    expect(e.defaultPrevented).toBe(true)
    expect(spy).toHaveBeenLastCalledWith('123456')
  })

  it('beforeinput: a non-digit keystroke is cancelled and changes nothing', () => {
    const spy = vi.fn()
    render(<Harness initial="1" spy={spy} />)
    const e = beforeInput(input(), 'insertText', 'a')
    expect(e.defaultPrevented).toBe(true)
    expect(spy).not.toHaveBeenCalled()
  })

  it('beforeinput: a plain digit within `length` is left to the input', () => {
    const spy = vi.fn()
    render(<Harness initial="1" spy={spy} />)
    const e = beforeInput(input(), 'insertText', '2')
    expect(e.defaultPrevented).toBe(false)
    expect(spy).not.toHaveBeenCalled()
  })

  it('beforeinput: insertReplacementText (SMS autofill) replaces the value', () => {
    const spy = vi.fn()
    render(<Harness initial="12" spy={spy} />)
    const e = beforeInput(input(), 'insertReplacementText', '654 321')
    expect(e.defaultPrevented).toBe(true)
    expect(spy).toHaveBeenLastCalledWith('654321')
  })

  it('beforeinput: an all-digit insertReplacementText over a part-filled code replaces it, and completes once', () => {
    const spy = vi.fn()
    const done = vi.fn()
    render(<Harness initial="12" spy={spy} onComplete={done} />)
    const e = beforeInput(input(), 'insertReplacementText', '654321')
    expect(e.defaultPrevented).toBe(true)
    expect(spy).toHaveBeenLastCalledWith('654321')
    expect(done).toHaveBeenCalledTimes(1)
    expect(done).toHaveBeenCalledWith('654321')
  })

  it.each([
    ['insertFromPaste', '1 2'],
    ['deleteContentBackward', null],
  ] as const)('beforeinput: %s is left alone', (inputType, data) => {
    const spy = vi.fn()
    render(<Harness initial="1" spy={spy} />)
    const e = beforeInput(input(), inputType, data)
    expect(e.defaultPrevented).toBe(false)
    expect(spy).not.toHaveBeenCalled()
  })
})

describe('CodeInput — onComplete (R119-1)', () => {
  it('fires once, with the code, on the change that fills the last slot', () => {
    const done = vi.fn()
    render(<Harness initial="12345" onComplete={done} />)
    fireEvent.change(input(), { target: { value: '123456' } })
    expect(done).toHaveBeenCalledTimes(1)
    expect(done).toHaveBeenCalledWith('123456')
  })

  it('never fires on a render, or a re-render, that merely shows a full value', () => {
    const done = vi.fn()
    const { rerender } = render(<CodeInput ariaLabel="Code" value="123456" onChange={() => {}} onComplete={done} />)
    rerender(<CodeInput ariaLabel="Code" value="123456" onChange={() => {}} onComplete={done} />)
    expect(done).not.toHaveBeenCalled()
  })

  it('does not fire when a full value is replaced by another full value', () => {
    const done = vi.fn()
    render(<Harness initial="123456" onComplete={done} />)
    paste(input(), '654321')
    expect(done).not.toHaveBeenCalled()
  })

  it('fires again after a digit is deleted and the code is completed again', () => {
    const done = vi.fn()
    render(<Harness initial="123456" onComplete={done} />)
    fireEvent.change(input(), { target: { value: '12345' } })
    fireEvent.change(input(), { target: { value: '123459' } })
    expect(done).toHaveBeenCalledTimes(1)
    expect(done).toHaveBeenCalledWith('123459')
  })

  it('a completing paste fires it once', () => {
    const done = vi.fn()
    render(<Harness onComplete={done} />)
    paste(input(), '123 456')
    expect(done).toHaveBeenCalledTimes(1)
  })
})

describe('CodeInput — end-only caret and the active slot (R119-1)', () => {
  it('moves the caret to the end on focus, click, keyup and select', () => {
    render(<Harness initial="1234" />)
    const el = input()
    const reset = () => el.setSelectionRange(0, 0)
    const atEnd = () => [el.selectionStart, el.selectionEnd]
    reset()
    fireEvent.focus(el)
    expect(atEnd()).toEqual([4, 4])
    reset()
    fireEvent.click(el)
    expect(atEnd()).toEqual([4, 4])
    reset()
    fireEvent.keyUp(el, { key: 'ArrowLeft' })
    expect(atEnd()).toEqual([4, 4])
    el.setSelectionRange(0, 4)
    act(() => {
      el.dispatchEvent(new Event('select'))
    })
    expect(atEnd()).toEqual([4, 4])
  })

  it('shows no active slot until the input has focus', () => {
    const { container } = render(<Harness initial="12" />)
    expect(activeIndex(container)).toBe(-1)
    expect(container.querySelector('.mn-code-input__caret')).toBeNull()
  })

  it('marks the next empty slot active, with the caret, while focused', () => {
    const { container } = render(<Harness initial="12" />)
    fireEvent.focus(input())
    expect(activeIndex(container)).toBe(2)
    expect(container.querySelectorAll('.mn-code-input__caret')).toHaveLength(1)
    expect(slots(container)[2].querySelector('.mn-code-input__caret')).not.toBeNull()
    expect(container.firstElementChild).toHaveClass('mn-code-input--focused')
    fireEvent.blur(input())
    expect(activeIndex(container)).toBe(-1)
  })

  it('keeps the LAST slot active once the code is full, so focus stays visible', () => {
    const { container } = render(<Harness initial="123456" isInvalid />)
    fireEvent.focus(input())
    expect(activeIndex(container)).toBe(5)
    expect(slots(container)[5].querySelector('.mn-code-input__caret')).not.toBeNull()
  })

  it('is disabled with no active slot', () => {
    const { container } = render(<Harness initial="12" isDisabled />)
    expect(input()).toBeDisabled()
    expect(container.firstElementChild).toHaveClass('mn-code-input--disabled')
    fireEvent.focus(input())
    expect(activeIndex(container)).toBe(-1)
  })
})

describe('CodeInput — CSS (R119-1, R119-7)', () => {
  it('draws a 58px slot (the FAIL-LOUD literal) with a constant 1px border', () => {
    const slot = rule(CSS, '.mn-code-input__slot')!
    expect(slot.decls.get('height')).toBe('58px')
    expect(slot.decls.get('flex')).toBe('1 1 0')
    expect(slot.decls.get('border')).toBe('var(--brand-scale-25) solid var(--mapped-border-subtlest-default)')
    for (const r of CSS) {
      if (r.selectors.some(s => s.includes('mn-code-input'))) expect(r.decls.has('border-width')).toBe(false)
    }
  })

  it('draws active as border + 1px inset, guarded so it never outranks invalid or disabled', () => {
    const active = rule(CSS, '.mn-code-input:not(.mn-code-input--disabled):not(.mn-code-input--invalid) .mn-code-input__slot--active')!
    expect(active.decls.get('border-color')).toBe('var(--mapped-border-primary-default)')
    expect(active.decls.get('box-shadow')).toBe('inset 0 0 0 var(--brand-scale-25) var(--mapped-border-primary-default)')
  })

  it('draws invalid on every slot with the error border + 1px inset', () => {
    const invalid = rule(CSS, '.mn-code-input--invalid .mn-code-input__slot')!
    expect(invalid.decls.get('border-color')).toBe('var(--mapped-border-error-default)')
    expect(invalid.decls.get('box-shadow')).toBe('inset 0 0 0 var(--brand-scale-25) var(--mapped-border-error-default)')
  })

  it('draws no inset shadow on a disabled slot, so disabled + invalid shows no error shadow', () => {
    const invalid = rule(CSS, '.mn-code-input--invalid .mn-code-input__slot')!
    const disabled = rule(CSS, '.mn-code-input--disabled .mn-code-input__slot')!
    expect(disabled.decls.get('box-shadow')).toBe('none')
    // Equal specificity: the disabled rule wins only by coming later.
    expect(CSS.indexOf(disabled)).toBeGreaterThan(CSS.indexOf(invalid))
  })

  it('blinks the caret only under prefers-reduced-motion: no-preference', () => {
    const animated = CSS.filter(r => r.decls.has('animation'))
    expect(animated).toHaveLength(1)
    expect(animated[0].selectors).toEqual(['.mn-code-input__caret'])
    expect(animated[0].context).toEqual(['@media (prefers-reduced-motion: no-preference)'])
  })

  it('keeps the real input invisible, caret-less and over the whole row', () => {
    const el = rule(CSS, '.mn-code-input__input')!
    expect(el.decls.get('position')).toBe('absolute')
    expect(el.decls.get('inset')).toBe('0')
    expect(el.decls.get('opacity')).toBe('0')
    expect(el.decls.get('caret-color')).toBe('transparent')
    expect(rule(CSS, '.mn-code-input__row')!.decls.get('position')).toBe('relative')
  })

  it('fills its container and has no hover rule (none drawn)', () => {
    expect(rule(CSS, '.mn-code-input')!.decls.get('width')).toBe('100%')
    expect(CSS.some(r => r.selectors.some(s => s.includes(':hover')))).toBe(false)
  })
})

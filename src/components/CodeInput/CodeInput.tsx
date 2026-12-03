import { useEffect, useId, useRef, useState } from 'react'
import type { ClipboardEvent, ReactNode } from 'react'
import { FieldMessage } from '../FieldMessage'
import { isPresent } from '../FormField/FormFieldContext'
import './CodeInput.css'

/* Gate 119 (R119-1). A one-time code, PIN or verification code: `length`
   digit slots over ONE native `<input>`. Figma draws it only in `_07` Verify
   Your Phone (`891:8186`, a raw row of six `Select / OTP` frames) and only
   filled; there is no DS component in either library.

   Why one input, not one per digit: the OS keyboard, SMS autofill
   (`autocomplete="one-time-code"`), paste and a screen reader all act on a
   single text field, so the code is announced and edited as one value. The
   input covers the whole row (`opacity: 0`), so a tap anywhere lands on it;
   the slots are `aria-hidden` drawings of its value.

   Editing is END-ONLY (F8 = A): the caret is forced to the end, so the active
   slot is always `min(value.length, length - 1)` and Backspace deletes the
   last digit natively. Editing a middle digit is not supported. */

// End-only editing: wherever a click, a selection or an arrow key puts the
// caret, it goes back to the end.
const toEnd = (el: HTMLInputElement) => {
  const end = el.value.length
  if (el.selectionStart !== end || el.selectionEnd !== end) el.setSelectionRange(end, end)
}

type CodeInputName =
  | { /** The accessible name. */ ariaLabel: string; ariaLabelledBy?: undefined }
  | { /** The id of a visible element that names the code, e.g. the screen's `<h1>`. */ ariaLabelledBy: string; ariaLabel?: undefined }

export type CodeInputProps = CodeInputName & {
  /** Controlled value: digits only. */
  value: string
  /** Receives the SANITISED value: digits only, at most `length`. */
  onChange: (value: string) => void
  /** Fires once, when a change takes the value from fewer than `length`
   *  digits to `length`. Never on a render that merely shows a full value. */
  onComplete?: (value: string) => void
  /** Number of slots. Default 6. */
  length?: number
  /** A `FieldMessage tone="error"` line below the row. Sets `aria-invalid` and
   *  replaces `helper`. Does not repaint the slots: pass `isInvalid` as well
   *  (Field's split, R102-9). */
  error?: ReactNode
  /** A `FieldMessage tone="helper"` line below the row. Hidden while `error`
   *  shows. */
  helper?: ReactNode
  /** Ids of descriptions the caller renders elsewhere. Kept FIRST in
   *  `aria-describedby`, then the message line (R102-10 order). */
  ariaDescribedBy?: string
  isDisabled?: boolean
  /** Paints every slot with the error border, with or without a message. */
  isInvalid?: boolean
  id?: string
  name?: string
  autoFocus?: boolean
}

export function CodeInput({
  value,
  onChange,
  onComplete,
  length = 6,
  error,
  helper,
  ariaDescribedBy,
  isDisabled = false,
  isInvalid = false,
  id,
  name,
  autoFocus,
  ariaLabel,
  ariaLabelledBy,
}: CodeInputProps) {
  const autoId = useId()
  const inputId = id ?? autoId
  const inputRef = useRef<HTMLInputElement>(null)
  const [isFocused, setIsFocused] = useState(false)

  const tone = isPresent(error) ? 'error' : isPresent(helper) ? 'helper' : undefined
  const messageId = tone && `${inputId}-${tone}`
  const describedBy = [ariaDescribedBy, messageId].filter(Boolean).join(' ') || undefined

  const sanitise = (raw: string) => raw.replace(/\D/g, '').slice(0, length)

  // The latest value and callbacks, read by the native listener below without
  // re-binding it on every render (the G31 pattern).
  const latest = useRef({ value, onChange, onComplete, length })
  latest.current = { value, onChange, onComplete, length }

  // One path for every change: sanitise, report, and fire `onComplete` on the
  // transition to `length` only.
  const commit = (next: string) => {
    const { value: current, onChange: change, onComplete: complete, length: n } = latest.current
    if (next === current) return
    change(next)
    if (next.length === n && current.length < n) complete?.(next)
  }
  const commitRef = useRef(commit)
  commitRef.current = commit

  // `maxLength` truncates inserted text BEFORE any change handler sees it, so
  // "123 456" would land as "123 45". `beforeinput` sees the whole insertion
  // (typing, IME, SMS autofill's insertReplacementText), so a non-digit is
  // stripped there. A native listener, because React's `onBeforeInput` is
  // not the DOM `beforeinput` event and carries no `inputType`. Paste is
  // handled by `onPaste` below, so `insertFromPaste` is left to it.
  useEffect(() => {
    const input = inputRef.current
    if (!input) return
    const onBeforeInput = (e: InputEvent) => {
      if (!e.inputType.startsWith('insert') || e.inputType === 'insertFromPaste') return
      const data = e.data
      if (data == null) return
      const { value: current, length: n } = latest.current
      const digits = data.replace(/\D/g, '')
      if (digits === data && current.length + data.length <= n) return // a plain digit: let the input take it
      e.preventDefault()
      const next = e.inputType === 'insertReplacementText' ? digits : current + digits
      commitRef.current(next.slice(0, n))
    }
    // A selection (select-all, Shift+Arrow, a drag) is collapsed to the end.
    // A native `select` listener: React's `onSelect` does not see a
    // programmatic `select()` (measured in Chromium).
    const onSelect = () => toEnd(input)
    input.addEventListener('beforeinput', onBeforeInput)
    input.addEventListener('select', onSelect)
    return () => {
      input.removeEventListener('beforeinput', onBeforeInput)
      input.removeEventListener('select', onSelect)
    }
  }, [])

  // A complete code (at least `length` digits) REPLACES the value; a shorter
  // paste is added at the end, where the caret always is.
  const handlePaste = (e: ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault()
    const digits = e.clipboardData.getData('text').replace(/\D/g, '')
    if (!digits) return
    commit(sanitise(digits.length >= length ? digits : value + digits))
  }

  const chars = value.slice(0, length)
  const active = Math.min(chars.length, length - 1)
  const showActive = isFocused && !isDisabled

  const className = [
    'mn-code-input',
    isInvalid && 'mn-code-input--invalid',
    isDisabled && 'mn-code-input--disabled',
    showActive && 'mn-code-input--focused',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <div className={className}>
      <div className="mn-code-input__row">
        {Array.from({ length }, (_, i) => {
          const char = chars[i]
          const isActive = showActive && i === active
          return (
            <span
              key={i}
              className={[
                'mn-code-input__slot',
                'type-body-m-medium',
                char !== undefined && 'mn-code-input__slot--filled',
                isActive && 'mn-code-input__slot--active',
              ]
                .filter(Boolean)
                .join(' ')}
              aria-hidden="true"
            >
              {char}
              {isActive && <span className="mn-code-input__caret" />}
            </span>
          )
        })}
        <input
          ref={inputRef}
          id={inputId}
          name={name}
          className="mn-code-input__input type-body-m"
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9]*"
          maxLength={length}
          value={value}
          disabled={isDisabled}
          autoFocus={autoFocus}
          aria-label={ariaLabel}
          aria-labelledby={ariaLabelledBy}
          aria-invalid={isInvalid || tone === 'error' || undefined}
          aria-describedby={describedBy}
          onChange={e => commit(sanitise(e.target.value))}
          onPaste={handlePaste}
          onFocus={e => {
            setIsFocused(true)
            toEnd(e.currentTarget)
          }}
          onBlur={() => setIsFocused(false)}
          onClick={e => toEnd(e.currentTarget)}
          onKeyUp={e => toEnd(e.currentTarget)}
        />
      </div>
      {tone && (
        <FieldMessage tone={tone} id={messageId}>
          {tone === 'error' ? error : helper}
        </FieldMessage>
      )}
    </div>
  )
}

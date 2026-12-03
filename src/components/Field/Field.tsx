import React, { useId } from 'react'
import { useFormFieldContext, isPresent } from '../FormField/FormFieldContext'
import { FieldMessage } from '../FieldMessage'
import { Icon } from '../Icon'
import type { IconName } from '../Icon'
import './Field.css'

export type FieldAppearance = 'standard' | 'subtle'

/* Gate 119 (R119-4). The trailing slot holds EITHER a decorative node
   (`trailingIcon`) OR one DS-drawn action (`trailingAction`), never both: a
   union type, the HeaderBg precedent (Gate 86). Omitting `trailingAction`
   renders exactly what v2.18.0 rendered. */
type FieldTrailing =
  | { trailingIcon?: React.ReactNode; trailingAction?: undefined }
  | {
      /** Gate 119 (R119-4). A real `<button type="button">` in the trailing
       *  slot, in place of the decorative span and with the span's own
       *  classes, so the glyph sits where Figma draws it (`_08`'s 20px
       *  `<element>` Size M). The DS renders `icon` at `size="m"`.
       *
       *  `label` is the button's accessible name and should stay CONSTANT
       *  ("Show password"). Pass `isPressed` to make it a toggle: the button
       *  then carries `aria-pressed`. Never change the name AND pass
       *  `isPressed` ("Hide password, pressed" reads as a double negative).
       *  Without `isPressed` it is a plain action with no `aria-pressed`.
       *
       *  The button is disabled with the field. `isCompact` has no trailing
       *  slot and ignores it. The hit area is 44 × 44 (out of flow). KEYBOARD
       *  focus on the button keeps the field's resting border (no typing
       *  border); a pointer press still lights `:focus-within`, which is G103. */
      trailingAction: {
        icon: IconName
        label: string
        onClick: () => void
        isPressed?: boolean
      }
      trailingIcon?: undefined
    }

interface FieldBaseProps {
  appearance?: FieldAppearance
  /** Visible floating label inside the field. Maps to Figma `Label=True`. */
  label?: string
  placeholder?: string
  value?: string
  defaultValue?: string
  onChange?: (value: string) => void
  leadingIcon?: React.ReactNode
  /** Figma `Is compact` — square, icon-only field (no text/label). */
  isCompact?: boolean
  isDisabled?: boolean
  isInvalid?: boolean
  isRequired?: boolean
  id?: string
  name?: string
  type?: string
  /** Accessible name when no visible `label` is provided. */
  ariaLabel?: string
  /** Showcase only — forces a visual state without interaction. */
  previewState?: 'hover' | 'focus'
  /** `'fixed'` (default) keeps the Figma component box: `width: 240px`.
   *  `'fill'` takes the field to 100% of its container, so a consumer can size
   *  it from the column instead of overriding DS rules from the app. Same
   *  shape as `CardBalance.sizing` / `CardFeaturesAndEducation.sizing`.
   *
   *  `isCompact` OUTRANKS this: compact is a square icon-only box, and
   *  `.mn-field--compact { width: auto }` is declared AFTER `--fill` at equal
   *  specificity, so `isCompact sizing="fill"` stays square. See Field.css. */
  sizing?: 'fixed' | 'fill'
  /** Gate 102 (R102-1). An error line rendered below the box with
   *  `FieldMessage tone="error"`. While present it sets `aria-invalid="true"`
   *  on the input and adds the line's id to `aria-describedby`. It REPLACES
   *  `helper` (one line at a time, the Material convention).
   *
   *  It does not repaint the box: pass `isInvalid` as well for the red border,
   *  exactly as inside a `FormField` (the DS `Input` draws its error line beside
   *  a Field at `Is Invalid=False`).
   *
   *  IGNORED INSIDE A `FormField` (R102-2): the wrapper owns the row's messages
   *  there, so the Field renders neither line and wires only the wrapper's ids.
   *  Ignored by `isCompact`, which has no input to describe. */
  error?: React.ReactNode
  /** Gate 102 (R102-1). A neutral line below the box (`FieldMessage
   *  tone="helper"`), linked through `aria-describedby`. Hidden while `error`
   *  is present. Ignored inside a `FormField` and by `isCompact`. */
  helper?: React.ReactNode
  /** Gate 102 (R102-1). The id(s) of description(s) the caller renders
   *  elsewhere. Kept FIRST in the input's `aria-describedby`, followed by the
   *  Field's own message line, or by the FormField's message ids inside one. */
  ariaDescribedBy?: string
  /** Passed to the `<input>`, e.g. `'numeric'` for an account number. */
  inputMode?: React.HTMLAttributes<HTMLInputElement>['inputMode']
  /** Passed to the `<input>`. */
  maxLength?: number
  /** Passed to the `<input>`. */
  autoComplete?: string
  /** Gate 119 (R119-3). A value the user can read, select and copy but not
   *  change: native `readOnly` on the `<input>`, so it stays in the Tab order,
   *  is announced as read-only, and `onChange` never fires. Undrawn in Figma:
   *  no hover tint, no typing border or glow, a keyboard-only focus ring
   *  around the box, and a `--mapped-surface-subtlest-default` fill (F2 = B).
   *  NOT `isDisabled`, which leaves the Tab order and greys the value out.
   *  Ignored by `isCompact` (no input). */
  isReadOnly?: boolean
}

export type FieldProps = FieldBaseProps & FieldTrailing

export function Field({
  appearance = 'standard',
  label,
  placeholder,
  value,
  defaultValue,
  onChange,
  leadingIcon,
  trailingIcon,
  isCompact = false,
  isDisabled = false,
  isInvalid = false,
  isRequired = false,
  id,
  name,
  type = 'text',
  ariaLabel,
  previewState,
  sizing = 'fixed',
  error,
  helper,
  ariaDescribedBy,
  inputMode,
  maxLength,
  autoComplete,
  isReadOnly = false,
  trailingAction,
}: FieldProps) {
  const autoId = useId()
  const inputId = id ?? autoId
  // Gate 91: inside a FormField (R91D-7) the wrapper's label names the input
  // and its messages describe it, so the floating `label` is not rendered and
  // the input is wired to the wrapper instead. Outside one this is `null` and
  // every expression below reduces to its v2.9.0 value (R91D-8, hash-pinned
  // in Field.formField.test.tsx). The compact branch has no input to wire and
  // ignores it.
  const formField = useFormFieldContext()
  const showLabel = !!label && !formField

  // Gate 102 (R102-1, R102-2): the Field's OWN message line, only outside a
  // FormField. One line at a time; the error replaces the helper. Its id is
  // derived from the input's id, so no hook is added and no generated id moves.
  // The compact branch below returns before any of this is used.
  const ownTone = formField ? undefined : isPresent(error) ? 'error' : isPresent(helper) ? 'helper' : undefined
  const ownMessageId = ownTone && `${inputId}-${ownTone}`
  const describedBy = [ariaDescribedBy, formField ? formField.describedBy : ownMessageId].filter(Boolean).join(' ') || undefined

  const className = [
    'mn-field',
    `mn-field--${appearance}`,
    showLabel && !isCompact && 'mn-field--labeled',
    isCompact && 'mn-field--compact',
    isDisabled && 'mn-field--disabled',
    isInvalid && 'mn-field--invalid',
    previewState && `mn-field--${previewState}`,
    sizing === 'fill' && 'mn-field--fill',
    // Gate 119 (R119-3): last, so every v2.18.0 class string is unchanged
    // when the prop is off; never on compact, which has no input.
    isReadOnly && !isCompact && 'mn-field--readonly',
  ]
    .filter(Boolean)
    .join(' ')

  // Compact: square, icon-only. No text input or label per Figma source.
  // role="img" + aria-label on the outer box gives it a real accessible name —
  // the icon itself stays aria-hidden so it isn't announced twice.
  if (isCompact) {
    return (
      <div
        className={className}
        data-preview={previewState}
        role={ariaLabel ? 'img' : undefined}
        aria-label={ariaLabel}
      >
        <span className="mn-field__icon" aria-hidden="true">
          {leadingIcon}
        </span>
      </div>
    )
  }

  const box = (
    <div className={className} data-preview={previewState}>
      <div className="mn-field__main">
        {leadingIcon && <span className="mn-field__icon">{leadingIcon}</span>}
        <div className="mn-field__stack">
          {showLabel && (
            <label htmlFor={inputId} className="mn-field__label type-body-caption">
              {label}
              {isRequired && <span className="mn-field__required"> *</span>}
            </label>
          )}
          <input
            id={inputId}
            name={name}
            type={type}
            className="mn-field__input type-body-m"
            placeholder={placeholder}
            value={value}
            defaultValue={defaultValue}
            disabled={isDisabled}
            readOnly={isReadOnly}
            required={isRequired}
            aria-required={isRequired || undefined}
            aria-invalid={isInvalid || formField?.hasError || ownTone === 'error' || undefined}
            aria-label={label || formField ? undefined : ariaLabel}
            aria-labelledby={formField?.labelId}
            aria-describedby={describedBy}
            inputMode={inputMode}
            maxLength={maxLength}
            autoComplete={autoComplete}
            onChange={e => onChange?.(e.target.value)}
          />
        </div>
      </div>
      {trailingAction ? (
        <button
          type="button"
          className="mn-field__icon mn-field__action"
          aria-label={trailingAction.label}
          aria-pressed={trailingAction.isPressed}
          disabled={isDisabled}
          onClick={trailingAction.onClick}
        >
          <Icon name={trailingAction.icon} size="m" />
        </button>
      ) : (
        trailingIcon && <span className="mn-field__icon">{trailingIcon}</span>
      )}
    </div>
  )

  // No message line: the box alone, exactly as v2.13.0 rendered it (R102-4).
  if (!ownTone) return box

  // The wrapper exists only while a line shows. It is the DS `Input`'s
  // `Frame 441` without the label: the box, then the line, gap Scale/100.
  return (
    <div className={['mn-field-group', sizing === 'fill' && 'mn-field-group--fill'].filter(Boolean).join(' ')}>
      {box}
      <FieldMessage tone={ownTone} id={ownMessageId}>
        {ownTone === 'error' ? error : helper}
      </FieldMessage>
    </div>
  )
}

import { describe, it, expect, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { renderToStaticMarkup } from 'react-dom/server'
import { axe } from 'jest-axe'
import { createHash } from 'node:crypto'
import { cloneElement } from 'react'
import type { ReactElement } from 'react'
import { Field } from './Field'
import { Icon } from '../Icon'
import { FIELD_CASES } from '../../test/formControlCases'
import { V2_18_0_FIELD_SHA256 } from '../../test/gate119Cases'
import { readComponentCss } from '../../test/componentCss'
import type { CssRule } from '../../test/componentCss'

/* Gate 119 (v2.19.0), R119-4 — `trailingAction`.

   Figma `_08` draws the password field's eye at the trailing `<element>` Size
   M (20px). jsdom applies no CSS, so the hit area and focus rules are read
   statically; their geometry and the resting border under keyboard focus are
   the browser record. */

const CSS = readComponentCss('src/components/Field/Field.css')
const sha = (html: string) => createHash('sha256').update(html).digest('hex')
const rule = (rules: CssRule[], selector: string) => rules.find(r => r.selectors.includes(selector) && r.context.length === 0)
const markup = (el: ReactElement, props: object) => renderToStaticMarkup(cloneElement(el as ReactElement<object>, props))

const noop = () => {}
const reveal = (props: { isPressed?: boolean; onClick?: () => void } = {}) => ({
  icon: 'visibility_off' as const,
  label: 'Show password',
  onClick: props.onClick ?? noop,
  ...('isPressed' in props ? { isPressed: props.isPressed } : {}),
})

describe('Field trailingAction — every v2.18.0 render is unchanged (R119-4)', () => {
  it('pins every FIELD_CASES case', () => {
    expect(FIELD_CASES.map(([name]) => name)).toEqual(Object.keys(V2_18_0_FIELD_SHA256))
  })

  it.each(FIELD_CASES.map(([name, el]) => [name, el] as const))('%s, trailingAction={undefined}', (name, el) => {
    expect(sha(markup(el, { trailingAction: undefined }))).toBe(V2_18_0_FIELD_SHA256[name])
  })

  it.each(FIELD_CASES.filter(([, el]) => (el.props as { isCompact?: boolean }).isCompact))(
    'a compact Field ignores trailingAction: %s',
    (name, el) => {
      expect(sha(markup(el, { trailingAction: reveal() }))).toBe(V2_18_0_FIELD_SHA256[name])
    },
  )
})

describe('Field trailingAction — behaviour (R119-4)', () => {
  it('renders a type="button" in the trailing slot, with the span’s classes', () => {
    const { container } = render(<Field label="Password" type="password" trailingAction={reveal()} />)
    const button = screen.getByRole('button', { name: 'Show password' })
    expect(button).toHaveAttribute('type', 'button')
    expect(button).toHaveClass('mn-field__icon', 'mn-field__action')
    expect(container.querySelector('.mn-field')!.lastElementChild).toBe(button)
    expect(container.querySelectorAll('span.mn-field__icon')).toHaveLength(0)
  })

  it('draws the glyph with Icon at size m', () => {
    render(<Field ariaLabel="Password" trailingAction={reveal()} />)
    const button = screen.getByRole('button')
    expect(button.innerHTML).toBe(renderToStaticMarkup(<Icon name="visibility_off" size="m" />))
  })

  it('is a toggle with aria-pressed only when isPressed is passed', () => {
    const { rerender } = render(<Field ariaLabel="Password" trailingAction={reveal({ isPressed: false })} />)
    expect(screen.getByRole('button')).toHaveAttribute('aria-pressed', 'false')
    rerender(<Field ariaLabel="Password" trailingAction={reveal({ isPressed: true })} />)
    expect(screen.getByRole('button', { name: 'Show password', pressed: true })).toBeInTheDocument()
    rerender(<Field ariaLabel="Merchant" trailingAction={{ icon: 'add', label: 'Add merchant', onClick: noop }} />)
    expect(screen.getByRole('button', { name: 'Add merchant' })).not.toHaveAttribute('aria-pressed')
  })

  it('calls onClick, and does not submit an enclosing form', () => {
    const onClick = vi.fn()
    const onSubmit = vi.fn((e: { preventDefault: () => void }) => e.preventDefault())
    render(
      <form onSubmit={onSubmit}>
        <Field ariaLabel="Password" trailingAction={reveal({ onClick })} />
      </form>,
    )
    fireEvent.click(screen.getByRole('button'))
    expect(onClick).toHaveBeenCalledTimes(1)
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('is disabled with the field', () => {
    const onClick = vi.fn()
    render(<Field ariaLabel="Password" isDisabled trailingAction={reveal({ onClick })} />)
    const button = screen.getByRole('button')
    expect(button).toBeDisabled()
    fireEvent.click(button)
    expect(onClick).not.toHaveBeenCalled()
  })

  it('works beside isReadOnly, isInvalid and a message line', () => {
    const { container } = render(
      <Field id="pw" label="Password" isReadOnly isInvalid error="At least 8 characters." trailingAction={reveal({ isPressed: false })} />,
    )
    expect(screen.getByRole('button', { name: 'Show password' })).toBeEnabled()
    expect(screen.getByRole('textbox', { name: 'Password' })).toHaveAttribute('aria-describedby', 'pw-error')
    expect(container.querySelector('.mn-field')).toHaveClass('mn-field--invalid', 'mn-field--readonly')
  })

  it('rejects trailingIcon beside trailingAction (type-level)', () => {
    const both = (
      // @ts-expect-error — the slot holds one or the other
      <Field ariaLabel="Password" trailingIcon={<Icon name="add" size="m" />} trailingAction={reveal()} />
    )
    expect(both).toBeTruthy()
  })

  it('has no axe violations as a toggle and as a plain action', async () => {
    const { container } = render(
      <>
        <Field label="Password" type="password" trailingAction={reveal({ isPressed: false })} />
        <Field label="Merchant" trailingAction={{ icon: 'add', label: 'Add merchant', onClick: noop }} />
      </>,
    )
    expect(await axe(container)).toHaveNoViolations()
  })
})

describe('Field trailingAction — CSS (R119-4)', () => {
  it('strips the UA button chrome and anchors the hit area', () => {
    const action = rule(CSS, '.mn-field__action')!
    expect(action.decls.get('position')).toBe('relative')
    expect(action.decls.get('padding')).toBe('0')
    expect(action.decls.get('border')).toBe('none')
    expect(action.decls.get('background')).toBe('none')
  })

  it('reaches 44 × 44 with a 12px out-of-flow outset (20 + 2 × 12)', () => {
    const hit = rule(CSS, '.mn-field__action::after')!
    expect(hit.decls.get('position')).toBe('absolute')
    expect(hit.decls.get('inset')).toBe('calc(-1 * var(--brand-scale-300))')
  })

  it('shows the not-allowed cursor on a disabled field’s action', () => {
    expect(rule(CSS, '.mn-field--disabled .mn-field__action')?.decls.get('cursor')).toBe('not-allowed')
  })

  it('has its own keyboard ring', () => {
    const ring = rule(CSS, '.mn-field__action:focus-visible')!
    expect(ring.decls.get('outline')).toBe('var(--brand-scale-50) solid var(--mapped-border-primary-default)')
  })

  it('restores each resting border and drops the glow while the action has keyboard focus', () => {
    const plain = rule(CSS, '.mn-field:not(.mn-field--disabled):not(.mn-field--invalid):has(.mn-field__action:focus-visible)')!
    expect(plain.decls.get('border-color')).toBe('var(--mapped-border-subtlest-default)')
    expect(plain.decls.get('border-width')).toBe('var(--brand-scale-25)')
    expect(rule(CSS, '.mn-field--subtle:not(.mn-field--disabled):not(.mn-field--invalid):has(.mn-field__action:focus-visible)')!.decls.get('border-color')).toBe('transparent')
    const invalid = rule(CSS, '.mn-field--invalid:not(.mn-field--disabled):has(.mn-field__action:focus-visible)')!
    expect(invalid.decls.get('border-color')).toBe('var(--mapped-border-error-default)')
    expect(invalid.decls.get('border-width')).toBe('var(--brand-scale-50)')
    expect(rule(CSS, '.mn-field:not(.mn-field--disabled):has(.mn-field__action:focus-visible)::after')!.decls.get('content')).toBe('none')
  })

  it('does not edit :focus-within (G103)', () => {
    const glow = rule(CSS, '.mn-field:not(.mn-field--disabled):focus-within::after')!
    expect(glow.selectors).toEqual(['.mn-field:not(.mn-field--disabled):focus-within::after', '.mn-field.field--focus:not(.mn-field--disabled)::after'])
    expect(glow.decls.get('content')).toBe("''")
    expect(CSS.filter(r => r.selectors.some(s => s.endsWith(':focus-within'))).every(r => !r.selectors.some(s => s.includes('mn-field__action')))).toBe(true)
  })
})

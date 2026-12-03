import { describe, it, expect, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { renderToStaticMarkup } from 'react-dom/server'
import { axe } from 'jest-axe'
import { createHash } from 'node:crypto'
import { cloneElement } from 'react'
import type { ReactElement } from 'react'
import { Field } from './Field'
import { FIELD_CASES } from '../../test/formControlCases'
import { V2_18_0_FIELD_SHA256 } from '../../test/gate119Cases'
import { readComponentCss } from '../../test/componentCss'
import type { CssRule } from '../../test/componentCss'

/* Gate 119 (v2.19.0), R119-3 — `isReadOnly`.

   Undrawn in Figma. jsdom applies no CSS, so the rules are read statically;
   hover, focus ring and the absent typing border are the browser record. */

const CSS = readComponentCss('src/components/Field/Field.css')
const sha = (html: string) => createHash('sha256').update(html).digest('hex')
const rule = (rules: CssRule[], selector: string, context: string[] = []) =>
  rules.find(r => r.selectors.includes(selector) && r.context.join('|') === context.join('|'))
const markup = (el: ReactElement, props: object) => renderToStaticMarkup(cloneElement(el as ReactElement<object>, props))

describe('Field isReadOnly — every v2.18.0 render is unchanged (R119-3)', () => {
  it('pins every FIELD_CASES case', () => {
    expect(FIELD_CASES.map(([name]) => name)).toEqual(Object.keys(V2_18_0_FIELD_SHA256))
  })

  it.each(FIELD_CASES.flatMap(([name, el]) => [
    [name, 'omitted', el, {}],
    [name, 'isReadOnly={false}', el, { isReadOnly: false }],
  ] as const))('%s, %s', (name, _how, el, props) => {
    expect(sha(markup(el, props))).toBe(V2_18_0_FIELD_SHA256[name])
  })

  it.each(FIELD_CASES.filter(([, el]) => (el.props as { isCompact?: boolean }).isCompact))(
    'a compact Field ignores isReadOnly: %s',
    (name, el) => {
      expect(sha(markup(el, { isReadOnly: true }))).toBe(V2_18_0_FIELD_SHA256[name])
    },
  )
})

describe('Field isReadOnly — behaviour (R119-3)', () => {
  it('sets native readOnly and the modifier, last in the class list', () => {
    const { container } = render(<Field label="Name" defaultValue="Margaret Tan" isReadOnly />)
    expect(screen.getByRole('textbox', { name: 'Name' })).toHaveAttribute('readonly')
    expect(container.firstElementChild!.className.split(' ').pop()).toBe('mn-field--readonly')
  })

  it('stays focusable and enabled: it is not isDisabled', () => {
    const { container } = render(<Field label="Name" defaultValue="Margaret Tan" isReadOnly />)
    const input = screen.getByRole('textbox')
    expect(input).toBeEnabled()
    expect(input.tabIndex).toBe(0)
    input.focus()
    expect(input).toHaveFocus()
    expect(container.firstElementChild).not.toHaveClass('mn-field--disabled')
  })

  it('keeps the value readable and selectable', () => {
    render(<Field label="Name" value="Margaret Tan" onChange={() => {}} isReadOnly />)
    const input = screen.getByRole('textbox') as HTMLInputElement
    expect(input).toHaveValue('Margaret Tan')
    input.setSelectionRange(0, 8)
    expect(input.value.slice(input.selectionStart!, input.selectionEnd!)).toBe('Margaret')
  })

  it('composes with isDisabled, isInvalid and a message line', () => {
    const disabled = render(<Field label="Name" isReadOnly isDisabled />)
    expect(screen.getByRole('textbox')).toBeDisabled()
    disabled.unmount()
    const { container } = render(<Field id="ic" label="IC Number" defaultValue="900101-14-5678" isReadOnly isInvalid error="Already registered." />)
    const input = screen.getByRole('textbox')
    expect(input).toHaveAttribute('readonly')
    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(input).toHaveAttribute('aria-describedby', 'ic-error')
    expect(container.querySelector('.mn-field')).toHaveClass('mn-field--invalid', 'mn-field--readonly')
  })

  it('wires onChange through untouched (the browser blocks the edit)', () => {
    const onChange = vi.fn()
    render(<Field label="Name" value="A" onChange={onChange} isReadOnly />)
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'B' } })
    expect(onChange).toHaveBeenCalledWith('B')
  })

  it('has no axe violations, standard and subtle', async () => {
    const { container } = render(
      <>
        <Field label="Name" defaultValue="Margaret Tan" isReadOnly />
        <Field appearance="subtle" label="Gender" defaultValue="Female" isReadOnly />
      </>,
    )
    expect(await axe(container)).toHaveNoViolations()
  })
})

describe('Field isReadOnly — CSS (R119-3)', () => {
  it('fills with subtlest, guarded so disabled keeps its own fill', () => {
    const fill = rule(CSS, '.mn-field--readonly:not(.mn-field--disabled)')!
    expect(fill.decls.get('background')).toBe('var(--mapped-surface-subtlest-default)')
  })

  it('shows a default cursor and no caret', () => {
    expect(rule(CSS, '.mn-field--readonly .mn-field__input')!.decls.get('cursor')).toBe('default')
    expect(rule(CSS, '.mn-field--readonly .mn-field__label')!.decls.get('cursor')).toBe('default')
    expect(CSS.some(r => r.selectors.includes('.mn-field--readonly .mn-field__input') && r.decls.get('caret-color') === 'transparent')).toBe(true)
  })

  it('restates the resting fill and border on hover, inside the hover media query', () => {
    const hover = rule(
      CSS,
      '.mn-field--readonly.mn-field--standard:not(.mn-field--disabled):not(.mn-field--invalid):hover:not(:focus-within)',
      ['@media (hover: hover)'],
    )!
    expect(hover.decls.get('background')).toBe('var(--mapped-surface-subtlest-default)')
    expect(hover.decls.get('border-color')).toBe('var(--mapped-border-subtlest-default)')
    const forced = rule(CSS, '.mn-field--readonly.mn-field--standard.mn-field--hover:not(.mn-field--disabled):not(.mn-field--invalid)')!
    expect(forced.decls.get('background')).toBe('var(--mapped-surface-subtlest-default)')
  })

  it('draws no typing border and no glow while focused; invalid keeps its 2px error border', () => {
    const plain = rule(CSS, '.mn-field.mn-field--readonly:not(.mn-field--disabled):not(.mn-field--invalid):focus-within')!
    expect(plain.decls.get('border-color')).toBe('var(--mapped-border-subtlest-default)')
    expect(plain.decls.get('border-width')).toBe('var(--brand-scale-25)')
    expect(rule(CSS, '.mn-field.mn-field--readonly.mn-field--subtle:not(.mn-field--disabled):not(.mn-field--invalid):focus-within')!.decls.get('border-color')).toBe('transparent')
    const invalid = rule(CSS, '.mn-field.mn-field--readonly.mn-field--invalid:not(.mn-field--disabled):focus-within')!
    expect(invalid.decls.get('border-color')).toBe('var(--mapped-border-error-default)')
    expect(invalid.decls.get('border-width')).toBe('var(--brand-scale-50)')
    expect(rule(CSS, '.mn-field.mn-field--readonly:not(.mn-field--disabled):focus-within::after')!.decls.get('content')).toBe('none')
  })

  it('rings the box under :focus-visible on the input', () => {
    const ring = rule(CSS, '.mn-field--readonly:not(.mn-field--disabled):has(.mn-field__input:focus-visible)')!
    expect(ring.decls.get('outline')).toBe('var(--brand-scale-50) solid var(--mapped-border-primary-default)')
    expect(ring.decls.get('outline-offset')).toBe('var(--brand-scale-50)')
  })

  it('leaves the v2.18.0 typing rule as it was', () => {
    const typing = rule(CSS, '.mn-field:not(.mn-field--disabled):focus-within')!
    expect(typing.selectors).toEqual(['.mn-field:not(.mn-field--disabled):focus-within', '.mn-field.field--focus:not(.mn-field--disabled)'])
    expect(typing.decls.get('border-color')).toBe('var(--mapped-border-primary-default)')
    expect(typing.decls.get('border-width')).toBe('var(--brand-scale-50)')
  })
})

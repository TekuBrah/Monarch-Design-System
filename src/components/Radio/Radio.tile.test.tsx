import { describe, it, expect, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { renderToStaticMarkup } from 'react-dom/server'
import { axe } from 'jest-axe'
import { createHash } from 'node:crypto'
import { cloneElement } from 'react'
import type { ReactElement } from 'react'
import { Radio } from './Radio'
import { RADIO_CASES, V2_18_0_RADIO_SHA256 } from '../../test/gate119Cases'
import { readComponentCss } from '../../test/componentCss'
import type { CssRule } from '../../test/componentCss'

/* Gate 119 (v2.19.0), R119-2 / R119-6 — `layout="tile"` and `media`.

   Figma `_09` Contrast/Theme (`892:8481` / `8508` / `8495`, 86 × 187.39):
   the app's artwork, then the control above a caption label, centred, with a
   4px `border/primary/default` ring ON the artwork when selected. jsdom
   applies no CSS, so the rules are read statically; geometry, the ring and
   arrow-key movement are the browser record. */

const CSS = readComponentCss('src/components/Radio/Radio.css')
const sha = (html: string) => createHash('sha256').update(html).digest('hex')
const rule = (rules: CssRule[], selector: string) => rules.find(r => r.selectors.includes(selector) && r.context.length === 0)
const markup = (el: ReactElement, props: object) => renderToStaticMarkup(cloneElement(el as ReactElement<object>, props))
const art = <span data-testid="art" style={{ display: 'block', width: 86, height: 135 }} />

const tile = (props = {}) => <Radio layout="tile" name="theme" value="standard" label="Standard" media={art} {...props} />

describe('Radio tile — every v2.18.0 render is unchanged (R119-2)', () => {
  it('pins every RADIO_CASES case', () => {
    expect(RADIO_CASES.map(([name]) => name)).toEqual(Object.keys(V2_18_0_RADIO_SHA256))
  })

  it.each(RADIO_CASES.flatMap(([name, el]) => [
    [name, 'omitted', el, {}],
    [name, 'media ignored outside tile', el, { media: art }],
  ] as const))('%s, %s', (name, _how, el, props) => {
    expect(sha(markup(el, props))).toBe(V2_18_0_RADIO_SHA256[name])
  })
})

describe('Radio tile — markup and behaviour (R119-2)', () => {
  it('renders one label: [media] then [input, control, label]', () => {
    const { container } = render(tile())
    const root = container.firstElementChild as HTMLElement
    expect(root.tagName).toBe('LABEL')
    expect(root).toHaveClass('mn-radio', 'mn-radio--tile')
    expect([...root.children].map(c => c.className)).toEqual(['mn-radio__media', 'mn-radio__tile-text'])
    const text = root.lastElementChild!
    expect([...text.children].map(c => c.className.split(' ')[0])).toEqual(['mn-radio__input', 'mn-radio__icon-wrap', 'mn-radio__tile-label'])
  })

  it('hides the media from assistive technology and names the radio by its label', () => {
    const { container } = render(tile())
    expect(container.querySelector('.mn-radio__media')).toHaveAttribute('aria-hidden', 'true')
    expect(container.querySelector('.mn-radio__media')).toContainElement(screen.getByTestId('art'))
    expect(screen.getByRole('radio', { name: 'Standard' })).toBeInTheDocument()
  })

  it('switches the label to semibold, and adds --checked, only when checked', () => {
    const { container, rerender } = render(tile())
    const label = () => container.querySelector('.mn-radio__tile-label')!
    expect(label()).toHaveClass('type-body-caption')
    expect(label()).not.toHaveClass('type-body-caption-semibold')
    expect(container.firstElementChild).not.toHaveClass('mn-radio--checked')
    rerender(tile({ isChecked: true }))
    expect(label()).toHaveClass('type-body-caption-semibold')
    expect(container.firstElementChild).toHaveClass('mn-radio--checked')
    expect(screen.getByRole('radio')).toBeChecked()
  })

  it('emits --checked in the tile branch only', () => {
    for (const layout of ['inline', 'row'] as const) {
      const { container, unmount } = render(<Radio layout={layout} label="Card" isChecked />)
      expect(container.querySelector('.mn-radio--checked')).toBeNull()
      unmount()
    }
  })

  it('ignores description and trailingLabel', () => {
    const { container } = render(tile({ description: '60+ Min', trailingLabel: 'RM 4.60' }))
    expect(container.textContent).toBe('Standard')
    expect(container.querySelector('.mn-radio__description, .mn-radio__trailing')).toBeNull()
  })

  it('renders no media wrapper without media', () => {
    const { container } = render(<Radio layout="tile" label="No media" />)
    expect(container.querySelector('.mn-radio__media')).toBeNull()
    expect(screen.getByRole('radio', { name: 'No media' })).toBeInTheDocument()
  })

  it('reports a pick through onChange, from a press anywhere on the tile', () => {
    const onChange = vi.fn()
    render(tile({ onChange }))
    fireEvent.click(screen.getByTestId('art'))
    expect(onChange).toHaveBeenCalledWith(true)
  })

  it('carries disabled, invalid and required as inline does', () => {
    const { container } = render(tile({ isDisabled: true, isInvalid: true, isRequired: true }))
    const radio = screen.getByRole('radio')
    expect(radio).toBeDisabled()
    expect(radio).toHaveAttribute('aria-invalid', 'true')
    expect(radio).toBeRequired()
    expect(container.firstElementChild).toHaveClass('mn-radio--disabled', 'mn-radio--invalid')
    expect(container.querySelector('.mn-radio__required')).toHaveTextContent('*')
  })

  it('has no axe violations as a radiogroup of three tiles', async () => {
    const { container } = render(
      <div role="radiogroup" aria-label="Contrast/Theme">
        {tile({ isChecked: true, onChange: () => {} })}
        {tile({ value: 'dimmed', label: 'Dimmed', onChange: () => {} })}
        {tile({ value: 'high', label: 'High Contrast', onChange: () => {} })}
      </div>,
    )
    expect(await axe(container)).toHaveNoViolations()
  })
})

describe('Radio tile — CSS (R119-2, R119-6)', () => {
  it('stacks the tile in a column with Scale/200 between media and control', () => {
    const t = rule(CSS, '.mn-radio--tile')!
    expect(t.decls.get('flex-direction')).toBe('column')
    expect(t.decls.get('gap')).toBe('var(--brand-scale-200)')
    expect(t.decls.has('background')).toBe(false)
    expect(t.decls.has('border')).toBe(false)
    expect(t.decls.has('padding')).toBe(false)
  })

  it('draws the selection ring as a 4px primary overlay on the media', () => {
    const ring = rule(CSS, '.mn-radio--tile.mn-radio--checked .mn-radio__media::after')!
    expect(ring.decls.get('border')).toBe('var(--brand-scale-100) solid var(--mapped-border-primary-default)')
    expect(ring.decls.get('inset')).toBe('0')
    expect(ring.decls.get('pointer-events')).toBe('none')
    expect(rule(CSS, '.mn-radio__media')!.decls.get('overflow')).toBe('hidden')
  })

  it('turns the ring to the disabled token on a checked, disabled tile (R119-11)', () => {
    const ring = rule(CSS, '.mn-radio--tile.mn-radio--checked.mn-radio--disabled .mn-radio__media::after')
    expect(ring?.decls.get('border-color')).toBe('var(--mapped-icon-disabled-default)')
  })

  it('colours the label subtlest at rest and primary when checked (G101: shipped as drawn)', () => {
    expect(rule(CSS, '.mn-radio__tile-label')!.decls.get('color')).toBe('var(--mapped-text-subtlest-subtlest)')
    expect(rule(CSS, '.mn-radio--tile.mn-radio--checked .mn-radio__tile-label')!.decls.get('color')).toBe('var(--mapped-text-primary-default)')
  })

  it('rings the whole tile under :focus-visible on the input, and suppresses the atom’s own ring', () => {
    const ring = rule(CSS, '.mn-radio--tile:has(.mn-radio__input:focus-visible)')!
    expect(ring.decls.get('outline')).toBe('var(--brand-scale-50) solid var(--mapped-border-primary-default)')
    expect(ring.decls.get('outline-offset')).toBe('var(--brand-scale-50)')
    expect(rule(CSS, '.mn-radio--tile .mn-radio__input:focus-visible + .mn-radio__icon-wrap')!.decls.get('outline')).toBe('none')
  })

  it('has no tile hover or pressed rule (none drawn)', () => {
    const tileRules = CSS.filter(r => r.selectors.some(s => s.includes('mn-radio--tile')))
    expect(tileRules.length).toBeGreaterThan(0)
    expect(tileRules.some(r => r.selectors.some(s => s.includes(':hover') || s.includes(':active')))).toBe(false)
  })
})

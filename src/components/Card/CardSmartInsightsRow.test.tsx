import { describe, it, expect, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { axe } from 'jest-axe'
import { CardSmartInsightsRow } from './CardSmartInsightsRow'
import type { CardSmartInsightsRowProps } from './CardSmartInsightsRow'
import { ProgressIcon } from '../ProgressIcon'
import { Icon } from '../Icon'
import { readComponentCss, declaration } from '../../test/componentCss'

/* Gate 108 (v2.16.0, R108-3 / R108-4 / R108-5). jsdom applies no CSS, so token
   bindings are read from the stylesheet (src/test/componentCss.ts) and
   structure from the markup. Heights (58 for both variants) are the browser
   measurement in the Gate 108 report. */

const R = 'mn-card-smart-insights-row'
const leading = <ProgressIcon icon={<Icon name="savings" size="l" />} value={3} max={6} />
const base = { leading, title: 'Set Up Auto-Save Goal', caption: '3 of 6 completed' }
const css = () => readComponentCss('src/components/Card/CardSmartInsightsRow.css')
const root = (c: HTMLElement) => c.firstChild as HTMLElement

describe('CardSmartInsightsRow', () => {
  it('renders the title and caption', () => {
    render(<CardSmartInsightsRow {...base} />)
    expect(screen.getByText('Set Up Auto-Save Goal')).toBeInTheDocument()
    expect(screen.getByText('3 of 6 completed')).toBeInTheDocument()
  })

  it('default variant classes', () => {
    const { container } = render(<CardSmartInsightsRow {...base} />)
    expect(root(container)).toHaveClass(R, `${R}--default`)
    expect(root(container)).not.toHaveClass(`${R}--green`)
  })

  it('green variant classes', () => {
    const { container } = render(<CardSmartInsightsRow {...base} variant="green" />)
    expect(root(container)).toHaveClass(R, `${R}--green`)
    expect(root(container)).not.toHaveClass(`${R}--default`)
  })

  it('puts the leading slot first in a 40px wrapper', () => {
    const { container } = render(<CardSmartInsightsRow {...base} />)
    const slot = root(container).firstElementChild as HTMLElement
    expect(slot).toHaveClass(`${R}__leading`)
    expect(slot.querySelector('.mn-progress-icon')).not.toBeNull()
    const rules = css()
    expect(declaration(rules, `.${R}__leading`, 'width')).toBe('var(--brand-scale-1000)')
    expect(declaration(rules, `.${R}__leading`, 'height')).toBe('var(--brand-scale-1000)')
    expect(declaration(rules, `.${R}__leading`, 'display')).toBe('flex')
  })

  it('renders a decorative chevron after the caption', () => {
    const { container } = render(<CardSmartInsightsRow {...base} />)
    const group = container.querySelector(`.${R}__caption-group`) as HTMLElement
    expect(group.children).toHaveLength(2)
    expect(group.children[0]).toHaveTextContent('3 of 6 completed')
    const chev = group.children[1]
    expect(chev).toHaveAttribute('aria-hidden', 'true')
    expect(chev.querySelector('.mn-element-wrapper--s svg')).not.toBeNull()
  })

  it('with a link, the link is the only control and the root is a div', () => {
    const { container } = render(<CardSmartInsightsRow {...base} linkLabel="Set up now" onLinkClick={() => {}} />)
    expect(root(container).nodeName).toBe('DIV')
    expect(screen.queryByRole('button')).toBeNull()
    const links = screen.getAllByRole('link')
    expect(links).toHaveLength(1)
    expect(links[0]).toHaveTextContent('Set up now')
    // The existing Link, size `m` (12px, type-body-caption), with no icons.
    expect(links[0].querySelector('.type-body-caption')).toHaveTextContent('Set up now')
    expect(links[0].querySelector('.mn-link__icon')).toBeNull()
  })

  it('fires onLinkClick without following the href', () => {
    const onLinkClick = vi.fn()
    render(<CardSmartInsightsRow {...base} linkLabel="Set up now" onLinkClick={onLinkClick} />)
    const notPrevented = fireEvent.click(screen.getByRole('link'))
    expect(onLinkClick).toHaveBeenCalledTimes(1)
    expect(notPrevented).toBe(false)
  })

  it('onClick without a link makes the root a button', () => {
    const { container } = render(<CardSmartInsightsRow {...base} onClick={() => {}} />)
    expect(root(container).nodeName).toBe('BUTTON')
    expect(screen.getByRole('button')).toHaveAttribute('type', 'button')
    expect(screen.queryByRole('link')).toBeNull()
  })

  it('fires onClick on the root button', () => {
    const onClick = vi.fn()
    render(<CardSmartInsightsRow {...base} onClick={onClick} />)
    fireEvent.click(screen.getByRole('button'))
    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it('with neither it is a plain div with no control', () => {
    const { container } = render(<CardSmartInsightsRow {...base} />)
    expect(root(container).nodeName).toBe('DIV')
    expect(screen.queryByRole('button')).toBeNull()
    expect(screen.queryByRole('link')).toBeNull()
  })

  it('with a link the chevron is aria-hidden and nothing nests a button', () => {
    const { container } = render(<CardSmartInsightsRow {...base} linkLabel="Set up now" />)
    expect(container.querySelectorAll('button')).toHaveLength(0)
    expect(container.querySelector(`.${R}__chevron`)).toHaveAttribute('aria-hidden', 'true')
    expect(container.querySelectorAll('a')).toHaveLength(1)
  })

  it('green ignores linkLabel', () => {
    const { container } = render(
      <CardSmartInsightsRow {...base} variant="green" linkLabel="Set up now" onLinkClick={() => {}} />,
    )
    expect(screen.queryByRole('link')).toBeNull()
    expect(container.textContent).not.toContain('Set up now')
  })

  it('green with onClick is a button', () => {
    const { container } = render(<CardSmartInsightsRow {...base} variant="green" onClick={() => {}} />)
    expect(root(container).nodeName).toBe('BUTTON')
  })

  it('link and onClick are exclusive in the type', () => {
    // Compiled by `tsc -b`: each directive is an error if the union ever allows both.
    const noop = () => {}
    // @ts-expect-error — a row-wide onClick cannot sit beside a link
    const a = <CardSmartInsightsRow {...base} linkLabel="Set up now" onClick={noop} />
    // @ts-expect-error — onLinkClick needs a linkLabel
    const b = <CardSmartInsightsRow {...base} onLinkClick={noop} />
    expect([a, b]).toHaveLength(2)
  })

  // The runtime half of the exclusivity (R108-5). The type forbids this
  // combination, so only a JS caller (or a cast) can reach it; the source guards
  // it with `onClick && !hasLink`, and nothing else renders it.
  it('a link wins over onClick at runtime: the root stays a div and nothing nests a button', () => {
    const onClick = vi.fn()
    const both = { ...base, linkLabel: 'Set up now', onClick } as unknown as CardSmartInsightsRowProps
    const { container } = render(<CardSmartInsightsRow {...both} />)
    expect(root(container).nodeName).toBe('DIV')
    expect(container.querySelectorAll('button')).toHaveLength(0)
    expect(screen.getAllByRole('link')).toHaveLength(1)
    fireEvent.click(root(container))
    expect(onClick).not.toHaveBeenCalled()
  })

  it('appends className', () => {
    const { container } = render(<CardSmartInsightsRow {...base} className="extra" />)
    expect(root(container).className).toBe(`${R} ${R}--default extra`)
  })

  it('caption type: 400 default, 500 green', () => {
    const { container, rerender } = render(<CardSmartInsightsRow {...base} />)
    const cap = () => container.querySelector(`.${R}__caption`) as HTMLElement
    expect(cap()).toHaveClass('type-body-caption')
    expect(cap()).not.toHaveClass('type-body-caption-medium')
    rerender(<CardSmartInsightsRow {...base} variant="green" />)
    expect(cap()).toHaveClass('type-body-caption-medium')
    expect(cap()).not.toHaveClass('type-body-caption')
    expect(container.querySelector(`.${R}__title`)).toHaveClass('type-body-sm-semibold')
  })

  it('default tokens', () => {
    const rules = css()
    const sel = `.${R}--default`
    expect(declaration(rules, sel, 'background')).toBe('var(--mapped-surface-elevation-default)')
    expect(declaration(rules, sel, 'border-color')).toBe('var(--mapped-border-default)')
    expect(declaration(rules, `.${R}__title`, 'color')).toBe('var(--mapped-text-default-default)')
    expect(declaration(rules, `.${R}__caption`, 'color')).toBe('var(--mapped-text-subtle-default)')
    expect(declaration(rules, `.${R}__chevron`, 'color')).toBe('var(--mapped-icon-subtle-default)')
    expect(declaration(rules, `.${R}__caption-group`, 'gap')).toBe('var(--brand-scale-50)')
  })

  it('green tokens', () => {
    const rules = css()
    expect(declaration(rules, `.${R}--green`, 'background')).toBe('var(--brand-green-500)')
    // The structural border, bound to the fill, is what keeps both variants one height.
    expect(declaration(rules, `.${R}--green`, 'border-color')).toBe('var(--brand-green-500)')
    const heading = css().find(r => r.selectors.includes(`.${R}--green .${R}__title`))
    expect(heading?.selectors).toContain(`.${R}--green .${R}__caption`)
    expect(heading?.decls.get('color')).toBe('var(--mapped-text-on-color-heading)')
    const chev = css().find(r => r.selectors.includes(`.${R}--green .${R}__chevron`))
    expect(chev?.decls.get('color')).toBe('var(--mapped-icon-primary-on-color)')
    // The bare glyph in the leading slot is white (Figma's raw #ffffff), via currentColor.
    expect(declaration(rules, `.${R}--green .${R}__leading`, 'color')).toBe('var(--mapped-icon-primary-on-color)')
  })

  it('both variants carry the same border width, so one height', () => {
    const rules = css()
    expect(declaration(rules, `.${R}`, 'border')).toBe('var(--brand-scale-25) solid transparent')
    // Neither variant overrides the width: only border-color changes per variant.
    for (const v of ['default', 'green']) {
      expect(declaration(rules, `.${R}--${v}`, 'border')).toBeUndefined()
      expect(declaration(rules, `.${R}--${v}`, 'border-width')).toBeUndefined()
      expect(declaration(rules, `.${R}--${v}`, 'padding')).toBeUndefined()
    }
  })

  it('lays out as a flex row at the Figma gap with a clipped title', () => {
    const rules = css()
    expect(declaration(rules, `.${R}`, 'display')).toBe('flex')
    expect(declaration(rules, `.${R}`, 'align-items')).toBe('flex-start')
    expect(declaration(rules, `.${R}`, 'gap')).toBe('var(--brand-scale-300)')
    expect(declaration(rules, `.${R}`, 'padding')).toBe('var(--brand-scale-200)')
    expect(declaration(rules, `.${R}`, 'border-radius')).toBe('var(--brand-scale-200)')
    expect(declaration(rules, `.${R}__body`, 'min-width')).toBe('0')
    expect(declaration(rules, `.${R}__title`, 'white-space')).toBe('nowrap')
    expect(declaration(rules, `.${R}__title`, 'text-overflow')).toBe('ellipsis')
    expect(declaration(rules, `.${R}__meta`, 'justify-content')).toBe('space-between')
  })

  it('shows the focus ring on the root button', () => {
    const rules = css()
    const sel = `button.${R}:focus-visible`
    expect(declaration(rules, sel, 'outline')).toBe('var(--brand-scale-50) solid var(--mapped-border-primary-default)')
    expect(declaration(rules, sel, 'outline-offset')).toBe('var(--brand-scale-50)')
  })

  it('has no axe violations (default, with a link)', async () => {
    const { container } = render(
      <CardSmartInsightsRow {...base} linkLabel="Set up now" onLinkClick={() => {}} />,
    )
    expect(await axe(container)).toHaveNoViolations()
  })

  it('has no axe violations (green, as a button)', async () => {
    const { container } = render(<CardSmartInsightsRow {...base} variant="green" onClick={() => {}} />)
    expect(await axe(container)).toHaveNoViolations()
  })
})

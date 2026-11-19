import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { axe } from 'jest-axe'
import { ProgressIcon } from './ProgressIcon'
import { Icon } from '../Icon'
import { readComponentCss, declaration } from '../../test/componentCss'

/* Gate 108 (v2.16.0, R108-6). jsdom applies no CSS, so every paint and geometry
   claim that lives in the stylesheet is read from it statically
   (src/test/componentCss.ts); the dash values are SVG attributes and are read
   from the markup. */

const CIRC = 2 * Math.PI * 18
const glyph = <Icon name="savings" size="l" />
const arcOf = (container: HTMLElement) => container.querySelector('circle.mn-progress-icon__arc')
const dashOf = (container: HTMLElement) => {
  const a = arcOf(container)
  const [len, gap] = (a?.getAttribute('stroke-dasharray') ?? '').split(' ').map(Number)
  return { len, gap }
}
const css = () => readComponentCss('src/components/ProgressIcon/ProgressIcon.css')

describe('ProgressIcon', () => {
  it('renders a 40px square root with a 0 0 40 40 viewBox', () => {
    const { container } = render(<ProgressIcon icon={glyph} value={3} max={6} />)
    const root = container.firstChild as HTMLElement
    expect(root).toHaveClass('mn-progress-icon')
    expect(root.querySelector('svg')).toHaveAttribute('viewBox', '0 0 40 40')
    const rules = css()
    expect(declaration(rules, '.mn-progress-icon', 'width')).toBe('var(--brand-scale-1000)')
    expect(declaration(rules, '.mn-progress-icon', 'height')).toBe('var(--brand-scale-1000)')
  })

  it('draws the track and arc circles at r 18, centred', () => {
    const { container } = render(<ProgressIcon icon={glyph} value={3} max={6} />)
    for (const c of [container.querySelector('.mn-progress-icon__track'), arcOf(container)]) {
      expect(c).not.toBeNull()
      expect(c).toHaveAttribute('r', '18')
      expect(c).toHaveAttribute('cx', '20')
      expect(c).toHaveAttribute('cy', '20')
      expect(c).toHaveAttribute('fill', 'none')
    }
  })

  it('draws 3 of 6 as half the circumference', () => {
    const { container } = render(<ProgressIcon icon={glyph} value={3} max={6} />)
    const { len, gap } = dashOf(container)
    expect(len).toBeCloseTo(CIRC / 2, 3)
    expect(gap).toBeCloseTo(CIRC, 3)
  })

  it('draws 6 of 6 as the full circumference', () => {
    const { container } = render(<ProgressIcon icon={glyph} value={6} max={6} />)
    expect(dashOf(container).len).toBeCloseTo(CIRC, 3)
  })

  it('omits the arc at 0', () => {
    const { container } = render(<ProgressIcon icon={glyph} value={0} max={6} />)
    expect(arcOf(container)).toBeNull()
    expect(container.querySelector('.mn-progress-icon__track')).not.toBeNull()
  })

  it('clamps a value above max to max', () => {
    const { container } = render(<ProgressIcon icon={glyph} value={9} max={6} ariaLabel="Tasks" />)
    expect(dashOf(container).len).toBeCloseTo(CIRC, 3)
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '6')
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuetext', '6 of 6')
  })

  it('clamps a negative value to 0', () => {
    const { container } = render(<ProgressIcon icon={glyph} value={-2} max={6} ariaLabel="Tasks" />)
    expect(arcOf(container)).toBeNull()
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '0')
  })

  it('renders an empty ring when max is zero', () => {
    const { container } = render(<ProgressIcon icon={glyph} value={3} max={0} />)
    expect(arcOf(container)).toBeNull()
    expect(container.innerHTML).not.toMatch(/NaN|Infinity/)
  })

  it('renders an empty ring when max is negative', () => {
    const { container } = render(<ProgressIcon icon={glyph} value={3} max={-4} />)
    expect(arcOf(container)).toBeNull()
    expect(container.innerHTML).not.toMatch(/NaN|Infinity/)
  })

  it("rotates the arc to start at 12 o'clock", () => {
    const { container } = render(<ProgressIcon icon={glyph} value={3} max={6} />)
    expect(arcOf(container)).toHaveAttribute('transform', 'rotate(-90 20 20)')
  })

  it('paints track and arc with their tokens, butt ends, scale-100 stroke', () => {
    const rules = css()
    expect(declaration(rules, '.mn-progress-icon__track', 'stroke')).toBe('var(--mapped-surface-subtle-default)')
    expect(declaration(rules, '.mn-progress-icon__track', 'stroke-width')).toBe('var(--brand-scale-100)')
    expect(declaration(rules, '.mn-progress-icon__arc', 'stroke')).toBe('var(--brand-green-400)')
    expect(declaration(rules, '.mn-progress-icon__arc', 'stroke-width')).toBe('var(--brand-scale-100)')
    expect(declaration(rules, '.mn-progress-icon__arc', 'stroke-linecap')).toBe('butt')
  })

  it('sizes the box and tints the glyph from tokens', () => {
    const rules = css()
    expect(declaration(rules, '.mn-progress-icon', 'color')).toBe('var(--mapped-icon-subtle-default)')
    // THE WRAPPER RULE: the glyph's wrapper is a flex box, not an inline context.
    expect(declaration(rules, '.mn-progress-icon__glyph', 'display')).toBe('flex')
    expect(declaration(rules, '.mn-progress-icon__glyph', 'align-items')).toBe('center')
  })

  it('carries no inline style attribute', () => {
    const { container } = render(<ProgressIcon icon={glyph} value={3} max={6} ariaLabel="Tasks" />)
    expect(container.querySelectorAll('[style]')).toHaveLength(0)
  })

  it('with ariaLabel is a named progressbar with min, max, now and valuetext', () => {
    render(<ProgressIcon icon={glyph} value={3} max={6} ariaLabel="Tasks completed" />)
    const bar = screen.getByRole('progressbar', { name: 'Tasks completed' })
    expect(bar).toHaveAttribute('aria-valuemin', '0')
    expect(bar).toHaveAttribute('aria-valuemax', '6')
    expect(bar).toHaveAttribute('aria-valuenow', '3')
    expect(bar).toHaveAttribute('aria-valuetext', '3 of 6')
    expect(bar).not.toHaveAttribute('aria-hidden')
  })

  it('without ariaLabel is decorative', () => {
    const { container } = render(<ProgressIcon icon={glyph} value={3} max={6} />)
    const root = container.firstChild as HTMLElement
    expect(root).toHaveAttribute('aria-hidden', 'true')
    expect(root).not.toHaveAttribute('role')
    expect(root).not.toHaveAttribute('aria-valuenow')
    expect(screen.queryByRole('progressbar')).toBeNull()
  })

  it('renders the icon slot inside the ring', () => {
    const { container } = render(<ProgressIcon icon={glyph} value={3} max={6} />)
    const slot = container.querySelector('.mn-progress-icon__glyph')
    expect(slot?.querySelector('.mn-element-wrapper--l svg')).not.toBeNull()
  })

  it('has no axe violations when named', async () => {
    const { container } = render(<ProgressIcon icon={glyph} value={3} max={6} ariaLabel="Tasks completed" />)
    expect(await axe(container)).toHaveNoViolations()
  })

  it('has no axe violations when decorative', async () => {
    const { container } = render(<ProgressIcon icon={glyph} value={0} max={6} />)
    expect(await axe(container)).toHaveNoViolations()
  })
})

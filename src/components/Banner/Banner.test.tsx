import { describe, it, expect } from 'vitest'
import { render } from '@testing-library/react'
import { axe } from 'jest-axe'
import { Banner } from './Banner'
import { readComponentCss, declaration } from '../../test/componentCss'
import { readGlobals, environment, resolveToken, relativeLuminance } from '../../test/tokenCss'

/* Gate 102 (v2.14.0, proposed R102-8) — Banner mirrors the case-study block
   `Frame 341` (801:4359): surface/error/default, text/on-color/heading in
   header/h6, centred, 16px vertical padding, 8px radius, 24px between the two
   paragraphs. jsdom applies no stylesheet, so bindings are read from
   Banner.css and resolved through globals.css in both themes. */

const RULES = readComponentCss('src/components/Banner/Banner.css')
const GLOBALS = readGlobals()
const FILL = '--mapped-surface-error-default'
const TEXT = '--mapped-text-on-color-heading'
/* The token a declaration binds, read from Banner.css: `var(--x)` -> `--x`. */
const bound = (property: string) => /^var\((--[\w-]+)\)$/.exec(declaration(RULES, '.mn-banner--error', property) ?? '')?.[1] ?? '(not a single token)'
const contrast = (a: string, b: string) => {
  const [x, y] = [relativeLuminance(a)!, relativeLuminance(b)!]
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)
}

describe('Banner', () => {
  it('renders the title and the description as two paragraphs in header/h6', () => {
    const { container } = render(<Banner tone="error" title="Warning" description="High-Risk Transfer" />)
    const ps = container.querySelectorAll('p')
    expect([...ps].map(p => p.textContent)).toEqual(['Warning', 'High-Risk Transfer'])
    expect(ps[0].className).toBe('mn-banner__title type-header-h6')
    expect(ps[1].className).toBe('mn-banner__description type-header-h6')
  })

  it('renders no description paragraph when it is omitted', () => {
    const { container } = render(<Banner tone="error" title="High-Risk Transfer" />)
    expect(container.querySelectorAll('p')).toHaveLength(1)
    expect(container.querySelector('.mn-banner__description')).toBeNull()
  })

  it('applies the tone modifier, then className', () => {
    const { container } = render(<Banner tone="error" title="Warning" className="extra" />)
    expect(container.firstElementChild!.className).toBe('mn-banner mn-banner--error extra')
  })

  it('passes id through to the root', () => {
    const { container } = render(<Banner tone="error" title="Warning" id="risk" />)
    expect(container.firstElementChild).toHaveAttribute('id', 'risk')
  })

  it('is static content: no role, no live region, nothing focusable', () => {
    const { container } = render(<Banner tone="error" title="Warning" description="High-Risk Transfer" />)
    expect(container.querySelectorAll('[role], [aria-live], [aria-atomic], [tabindex], button, a')).toHaveLength(0)
  })

  /* Added after Phase A's mutation B10 survived the whole file: an aria-label
     on the role-less root passes axe here, so the absence is asserted directly.
     The words are the content; a name on a generic div is prohibited ARIA. */
  it('carries no accessible name of its own', () => {
    const { container } = render(<Banner tone="error" title="Warning" description="High-Risk Transfer" />)
    expect(container.querySelectorAll('[aria-label], [aria-labelledby], [aria-describedby]')).toHaveLength(0)
  })

  it('binds the error fill and the on-colour heading text', () => {
    expect(declaration(RULES, '.mn-banner--error', 'background')).toBe(`var(${FILL})`)
    expect(declaration(RULES, '.mn-banner--error', 'color')).toBe(`var(${TEXT})`)
  })

  it('binds tokens that resolve to the same colour in both themes', () => {
    const light = environment(GLOBALS, 'light')
    const dark = environment(GLOBALS, 'dark')
    for (const token of [bound('background'), bound('color')]) {
      expect(resolveToken(token, light)).toMatch(/^#[0-9a-f]{6}$/)
      expect(resolveToken(token, dark)).toBe(resolveToken(token, light))
    }
  })

  it('keeps its text at AA (4.5:1) on its fill in both themes', () => {
    for (const theme of ['light', 'dark'] as const) {
      const env = environment(GLOBALS, theme)
      expect(contrast(resolveToken(bound('color'), env), resolveToken(bound('background'), env))).toBeGreaterThanOrEqual(4.5)
    }
  })

  it('lays out as Figma draws it: centred, 16px padding, 8px radius, 24px between paragraphs', () => {
    expect(declaration(RULES, '.mn-banner', 'display')).toBe('flex')
    expect(declaration(RULES, '.mn-banner', 'flex-direction')).toBe('column')
    expect(declaration(RULES, '.mn-banner', 'align-items')).toBe('center')
    expect(declaration(RULES, '.mn-banner', 'text-align')).toBe('center')
    expect(declaration(RULES, '.mn-banner', 'padding')).toBe('var(--brand-scale-400)')
    expect(declaration(RULES, '.mn-banner', 'border-radius')).toBe('var(--brand-scale-200)')
    expect(declaration(RULES, '.mn-banner', 'gap')).toBe('var(--brand-scale-600)')
  })

  it('has no axe violations', async () => {
    const { container } = render(<Banner tone="error" title="Warning" description="High-Risk Transfer" />)
    expect(await axe(container)).toHaveNoViolations()
  })
})

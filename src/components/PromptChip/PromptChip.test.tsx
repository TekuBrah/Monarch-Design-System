import { describe, it, expect, vi } from 'vitest'
import { render, fireEvent } from '@testing-library/react'
import { renderToStaticMarkup } from 'react-dom/server'
import { axe } from 'jest-axe'
import { PromptChip } from './PromptChip'
import { readComponentCss, declaration } from '../../test/componentCss'
import { readGlobals, environment, resolveToken, relativeLuminance } from '../../test/tokenCss'

/* Gate 115 (v2.18.0, G92) — PromptChip. casestudy_02 `chips_prompt` (main
   1087:11908): tinted (1266:14409) and outline (1266:14410). jsdom applies no
   stylesheet, so bindings are read from PromptChip.css and resolved through
   globals.css in both themes. */

const RULES = readComponentCss('src/components/PromptChip/PromptChip.css')
const GLOBALS = readGlobals()
const contrast = (a: string, b: string) => {
  const [x, y] = [relativeLuminance(a)!, relativeLuminance(b)!]
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)
}
const tok = (sel: string, prop: string) => /^var\((--[\w-]+)\)$/.exec(declaration(RULES, sel, prop) ?? '')?.[1] ?? '(not a single token)'
const LABEL = 'Am I spending more than last month?'

describe('PromptChip — markup', () => {
  it('is a plain button named by its label', () => {
    const { getByRole } = render(<PromptChip label={LABEL} />)
    const b = getByRole('button', { name: LABEL })
    expect(b).toHaveAttribute('type', 'button')
    expect(b).not.toHaveAttribute('aria-pressed')
    expect(b.querySelectorAll('button')).toHaveLength(0)
  })

  it('renders the label in one body/sm span', () => {
    const { container } = render(<PromptChip label={LABEL} />)
    const spans = container.querySelectorAll('button > span')
    expect(spans).toHaveLength(1)
    expect(spans[0].className).toBe('mn-prompt-chip__label type-body-sm')
    expect(spans[0].textContent).toBe(LABEL)
  })

  it('defaults to tinted, blue, hug', () => {
    const { container } = render(<PromptChip label={LABEL} />)
    expect(container.firstElementChild!.className).toBe('mn-prompt-chip mn-prompt-chip--tinted mn-prompt-chip--blue')
  })

  it.each([
    ['tinted', 'blue', 'hug', 'mn-prompt-chip mn-prompt-chip--tinted mn-prompt-chip--blue'],
    ['tinted', 'green', 'hug', 'mn-prompt-chip mn-prompt-chip--tinted mn-prompt-chip--green'],
    ['tinted', 'blue', 'fill', 'mn-prompt-chip mn-prompt-chip--tinted mn-prompt-chip--blue mn-prompt-chip--fill'],
    ['tinted', 'green', 'fill', 'mn-prompt-chip mn-prompt-chip--tinted mn-prompt-chip--green mn-prompt-chip--fill'],
    ['outline', 'blue', 'hug', 'mn-prompt-chip mn-prompt-chip--outline'],
    ['outline', 'blue', 'fill', 'mn-prompt-chip mn-prompt-chip--outline mn-prompt-chip--fill'],
  ] as const)('composes variant=%s tint=%s sizing=%s', (variant, tint, sizing, cls) => {
    const { container } = render(<PromptChip label={LABEL} variant={variant} tint={tint} sizing={sizing} />)
    expect(container.firstElementChild!.className).toBe(cls)
  })

  it('ignores tint on outline: identical markup whatever tint says', () => {
    const a = renderToStaticMarkup(<PromptChip label={LABEL} variant="outline" tint="blue" />)
    const b = renderToStaticMarkup(<PromptChip label={LABEL} variant="outline" tint="green" />)
    const c = renderToStaticMarkup(<PromptChip label={LABEL} variant="outline" />)
    expect(a).toBe(c)
    expect(b).toBe(c)
  })

  it('appends className last and passes id through', () => {
    const { container } = render(<PromptChip label={LABEL} id="q1" className="extra" />)
    expect(container.firstElementChild!.className).toBe('mn-prompt-chip mn-prompt-chip--tinted mn-prompt-chip--blue extra')
    expect(container.firstElementChild).toHaveAttribute('id', 'q1')
  })

  it('calls onClick once per activation', () => {
    const onClick = vi.fn()
    const { getByRole } = render(<PromptChip label={LABEL} onClick={onClick} />)
    fireEvent.click(getByRole('button'))
    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it.each([['tinted'], ['outline']] as const)('has no axe violations (%s)', async variant => {
    const { container } = render(<PromptChip label={LABEL} variant={variant} />)
    expect(await axe(container)).toHaveNoViolations()
  })
})

describe('PromptChip — CSS', () => {
  it('binds Figma geometry: 4/12 padding, 1px border, 8px radius, 4px gap', () => {
    expect(declaration(RULES, '.mn-prompt-chip', 'padding')).toBe('var(--brand-scale-100) var(--brand-scale-300)')
    expect(declaration(RULES, '.mn-prompt-chip', 'border')).toBe('var(--brand-scale-25) solid transparent')
    expect(declaration(RULES, '.mn-prompt-chip', 'border-radius')).toBe('var(--brand-scale-200)')
    expect(declaration(RULES, '.mn-prompt-chip', 'gap')).toBe('var(--brand-scale-100)')
  })

  it('lets the label wrap and caps a hug chip at its container', () => {
    expect(declaration(RULES, '.mn-prompt-chip', 'max-width')).toBe('100%')
    expect(declaration(RULES, '.mn-prompt-chip__label', 'overflow-wrap')).toBe('anywhere')
    const nowrap = RULES.filter(r => r.decls.get('white-space') === 'nowrap')
    expect(nowrap).toHaveLength(0)
  })

  it('fill takes the full width, after the base rule', () => {
    expect(declaration(RULES, '.mn-prompt-chip--fill', 'width')).toBe('100%')
    const i = (s: string) => RULES.findIndex(r => r.selectors.includes(s))
    expect(i('.mn-prompt-chip--fill')).toBeGreaterThan(i('.mn-prompt-chip'))
  })

  it('tinted binds border/default and default text; blue and green bind the new tints', () => {
    expect(tok('.mn-prompt-chip--tinted', 'border-color')).toBe('--mapped-border-default')
    expect(tok('.mn-prompt-chip--tinted', 'color')).toBe('--mapped-text-default-default')
    expect(tok('.mn-prompt-chip--tinted.mn-prompt-chip--blue', 'background')).toBe('--mapped-surface-primary-tint')
    expect(tok('.mn-prompt-chip--tinted.mn-prompt-chip--green', 'background')).toBe('--mapped-surface-success-tint')
  })

  it('outline binds the primary border and text and no fill', () => {
    expect(tok('.mn-prompt-chip--outline', 'border-color')).toBe('--mapped-border-primary-default')
    expect(tok('.mn-prompt-chip--outline', 'color')).toBe('--mapped-text-primary-default')
    expect(declaration(RULES, '.mn-prompt-chip--outline', 'background')).toBe('transparent')
  })

  it('draws the DS keyboard ring on :focus-visible', () => {
    expect(declaration(RULES, '.mn-prompt-chip:focus-visible', 'outline')).toBe(
      'var(--brand-scale-50) solid var(--mapped-border-primary-default)',
    )
    expect(declaration(RULES, '.mn-prompt-chip:focus-visible', 'outline-offset')).toBe('var(--brand-scale-50)')
  })

  it('adds no undrawn hover or pressed state (fork F6)', () => {
    expect(RULES.filter(r => r.selectors.some(s => /:hover|:active/.test(s)))).toHaveLength(0)
  })

  it('keeps every text colour at AA (4.5:1) on its fill in both themes', () => {
    for (const theme of ['light', 'dark'] as const) {
      const env = environment(GLOBALS, theme)
      const text = resolveToken(tok('.mn-prompt-chip--tinted', 'color'), env)
      for (const sel of ['.mn-prompt-chip--tinted.mn-prompt-chip--blue', '.mn-prompt-chip--tinted.mn-prompt-chip--green'])
        expect(contrast(text, resolveToken(tok(sel, 'background'), env)), `${theme} ${sel}`).toBeGreaterThanOrEqual(4.5)
      const panel = resolveToken('--mapped-surface-elevation-default', env)
      expect(contrast(resolveToken(tok('.mn-prompt-chip--outline', 'color'), env), panel)).toBeGreaterThanOrEqual(4.5)
      expect(contrast(resolveToken(tok('.mn-prompt-chip--outline', 'border-color'), env), panel)).toBeGreaterThanOrEqual(3)
    }
  })
})

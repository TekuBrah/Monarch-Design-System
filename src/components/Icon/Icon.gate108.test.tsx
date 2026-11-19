import { describe, it, expect } from 'vitest'
import { render } from '@testing-library/react'
import { renderToStaticMarkup } from 'react-dom/server'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { Icon } from './Icon'
import type { IconName, IconProps } from './Icon'
import { ICONS } from './icons'
import { readComponentCss, declaration } from '../../test/componentCss'
import { readGlobals, environment, resolveToken } from '../../test/tokenCss'

/* Gate 108 (v2.16.0, R108-1 and R108-10): ten Flow 2 glyphs and the `xxl` size.

   R108-1: all ten are imported as Material ROUND, the registry's one style
   (Gate 73 G46), although Figma draws five of them in another style. The test
   reads each glyph's own file from the package and compares geometry, so a key
   pointed at the wrong style (or the wrong glyph) fails by name.

   R108-10: every feature tile draws a 40px glyph. ElementWrapper has carried
   `xxl` (40, --brand-scale-1000) since v1.0; Icon now maps to it, the Gate 104
   `xxxl` shape. jsdom applies no CSS, so the 40px is proved statically. */

const TEN: IconName[] = [
  'savings', 'insights', 'assessment', 'flag', 'manage_accounts',
  'security', 'switch_account', 'tips_and_updates', 'emoji_events', 'smart_display',
]

const markup = (p: IconProps) => renderToStaticMarkup(<Icon {...p} />)
const pathsOf = (svg: string) => [...svg.matchAll(/\sd="([^"]+)"/g)].map(m => m[1])

describe('Icon: the ten Gate 108 glyphs', () => {
  it.each(TEN)('registers %s as the Round package glyph', name => {
    expect(name in ICONS).toBe(true)
    const file = readFileSync(
      resolve(process.cwd(), 'node_modules/@material-design-icons/svg/round', `${name}.svg`),
      'utf8',
    )
    const want = pathsOf(file)
    expect(want.length).toBeGreaterThan(0)
    const { container } = render(<Icon name={name} />)
    const svg = container.querySelector('svg')
    expect(svg).toHaveAttribute('fill', 'currentColor')
    expect(svg).toHaveAttribute('aria-hidden', 'true')
    expect(pathsOf(container.innerHTML)).toEqual(want)
  })
})

describe('Icon size xxl (Gate 108)', () => {
  it('renders size xxl through ElementWrapper xxl', () => {
    const { container } = render(<Icon name="savings" size="xxl" />)
    const wrapper = container.firstChild as HTMLElement
    expect(wrapper).toHaveClass('mn-element-wrapper')
    expect(wrapper).toHaveClass('mn-element-wrapper--xxl')
    expect(wrapper).not.toHaveClass('mn-element-wrapper--xxxl')
    expect(wrapper.getAttribute('style')).toBeNull()
  })

  it('resolves xxl to 40px square in both themes', () => {
    const rules = readComponentCss('src/components/ElementWrapper/ElementWrapper.css')
    const w = declaration(rules, '.mn-element-wrapper--xxl', 'width')
    const h = declaration(rules, '.mn-element-wrapper--xxl', 'height')
    expect([w, h]).toEqual(['var(--brand-scale-1000)', 'var(--brand-scale-1000)'])
    const blocks = readGlobals()
    for (const theme of ['light', 'dark'] as const) {
      expect(resolveToken('--brand-scale-1000', environment(blocks, theme))).toBe('40px')
    }
  })

  it('renders every registry glyph at xxl exactly as at l, bar the wrapper modifier', () => {
    const names = Object.keys(ICONS) as IconName[]
    expect(names).toHaveLength(121)
    const differ = names.filter(name => {
      const big = markup({ name, size: 'xxl' })
      return !big.includes('mn-element-wrapper--xxl')
        || big.replace('mn-element-wrapper--xxl', 'mn-element-wrapper--l') !== markup({ name, size: 'l' })
    })
    expect(differ).toEqual([])
  })
})

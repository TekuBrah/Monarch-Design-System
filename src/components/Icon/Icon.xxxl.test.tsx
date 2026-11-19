import { describe, it, expect } from 'vitest'
import { render } from '@testing-library/react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createHash } from 'node:crypto'
import { axe } from 'jest-axe'
import { Icon } from './Icon'
import type { IconName, IconProps } from './Icon'
import { ICONS } from './icons'
import { readComponentCss, declaration } from '../../test/componentCss'
import { readGlobals, environment, resolveToken } from '../../test/tokenCss'

/* Gate 104 (v2.15.0, Decision 39 = D): Icon gains `xxxl`, 56px.

   Figma draws this step: the <element> set (DS file, node 46:920) has
   `Size=XXXL 56` (178:6041), and the high-risk transfer alert puts the
   `warning` glyph in it at 801:4357 and 801:4531 (casestudy_02), bound to
   `icon/error/default`. The name is Figma's and ElementWrapper's, which has
   carried `xxxl` since v1.0; Icon simply did not map to it.

   jsdom applies no CSS, so the 56px is proved statically: the wrapper's
   modifier class here, and its declaration resolved through globals.css. The
   rendered size is the browser measurement in the Gate 104 report. */

const sha = (s: string) => createHash('sha256').update(s).digest('hex')
const markup = (p: IconProps) => renderToStaticMarkup(<Icon {...p} />)
const NAMES = Object.keys(ICONS) as IconName[]

// v2.14.0 sha256 of renderToStaticMarkup, captured from the v2.14.0 build
// before the first source edit. The existing sizes must not move.
const V2140: [string, IconProps, string][] = [
  ['add (size omitted)', { name: 'add' }, 'b017618ebe3b792e55a9f928388dec317ffaf0c68d13a357012834b993a9e1a1'],
  ['add xs', { name: 'add', size: 'xs' }, 'd783084b9df0314e8c42105b3b15ae597b89ef1a0f8bcec8944567e5a4d57160'],
  ['add s', { name: 'add', size: 's' }, 'e8cc474e85b8aea7dcdb8c1d8d1264f2558cc6c95bb39941757782c0ef48b83e'],
  ['add m', { name: 'add', size: 'm' }, 'b017618ebe3b792e55a9f928388dec317ffaf0c68d13a357012834b993a9e1a1'],
  ['add l', { name: 'add', size: 'l' }, '84d751d3654ce003feb554536f9cc2e4096f178711156491aef1652952167ad1'],
  ['add xl', { name: 'add', size: 'xl' }, 'eb6acddf7c21b25747ef0ef42723afb5d74ec36b622b8e611b8812a54f17f14a'],
  ['warning l', { name: 'warning', size: 'l' }, '5578f49a1835e3b9bf3954d0d5eb2ae37e523be29c5e3f7795cfc65ae47f5565'],
  ['logo_monarch xl', { name: 'logo_monarch', size: 'xl' }, '8f954132dda787f3870cb76a7a570f5ff93cbfbcf82a353c1beab9911146d4c0'],
]

describe('Icon size xxxl (Gate 104)', () => {
  it('renders size xxxl through ElementWrapper xxxl', () => {
    const { container } = render(<Icon name="warning" size="xxxl" />)
    const wrapper = container.firstChild as HTMLElement
    expect(wrapper).toHaveClass('mn-element-wrapper')
    expect(wrapper).toHaveClass('mn-element-wrapper--xxxl')
    expect(wrapper.getAttribute('style')).toBeNull()
  })

  it('resolves xxxl to 56px square in both themes', () => {
    const rules = readComponentCss('src/components/ElementWrapper/ElementWrapper.css')
    const w = declaration(rules, '.mn-element-wrapper--xxxl', 'width')
    const h = declaration(rules, '.mn-element-wrapper--xxxl', 'height')
    expect([w, h]).toEqual(['var(--brand-scale-1200)', 'var(--brand-scale-1200)'])
    const blocks = readGlobals()
    for (const theme of ['light', 'dark'] as const) {
      expect(resolveToken('--brand-scale-1200', environment(blocks, theme))).toBe('56px')
    }
  })

  it('renders every registry glyph at xxxl exactly as at l, bar the wrapper modifier', () => {
    expect(NAMES).toHaveLength(121)
    const differ = NAMES.filter(name => {
      const big = markup({ name, size: 'xxxl' })
      return !big.includes('mn-element-wrapper--xxxl')
        || big.replace('mn-element-wrapper--xxxl', 'mn-element-wrapper--l') !== markup({ name, size: 'l' })
    })
    expect(differ).toEqual([])
  })

  it('draws the alert glyph: warning at xxxl, filled with currentColor', () => {
    const { container } = render(
      <span style={{ color: 'var(--mapped-icon-error-default)' }}>
        <Icon name="warning" size="xxxl" />
      </span>,
    )
    const svg = container.querySelector('.mn-element-wrapper--xxxl > svg')
    expect(svg).not.toBeNull()
    expect(svg).toHaveAttribute('fill', 'currentColor')
    expect(svg).toHaveAttribute('aria-hidden', 'true')
    expect(svg!.querySelector('path')).not.toBeNull()
  })

  it('has the alert colour token to inherit, declared in both themes', () => {
    const blocks = readGlobals()
    const light = resolveToken('--mapped-icon-error-default', environment(blocks, 'light'))
    const dark = resolveToken('--mapped-icon-error-default', environment(blocks, 'dark'))
    expect(light).toMatch(/^#[0-9a-f]{6}$/i)
    expect(dark).toMatch(/^#[0-9a-f]{6}$/i)
  })

  it.each(V2140)('keeps %s byte-identical to v2.14.0', (_n, props, hash) => {
    expect(sha(markup(props))).toBe(hash)
  })

  it('has no axe violations at xxxl', async () => {
    const { container } = render(<Icon name="warning" size="xxxl" />)
    expect(await axe(container)).toHaveNoViolations()
  })
})

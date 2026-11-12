import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createHash } from 'node:crypto'
import { axe } from 'jest-axe'
import { Avatar } from './Avatar'
import type { AvatarProps } from './Avatar'
import { readComponentCss, declaration } from '../../test/componentCss'
import { readGlobals, environment, resolveToken } from '../../test/tokenCss'

/* Gate 104 (v2.15.0, Decision 39 = D): Avatar gains `xl`, 56px.

   Figma has NO Avatar variant at 56: the DS sets (103:3084 placeholder,
   103:3094 initials) stop at `Size=L 40`. The high-risk transfer alert draws
   its recipient by scaling the `Size=L 40` placeholder (102:3010) into the
   <element> `Size=XXXL 56` slot (casestudy_02 801:4611). So `xl` is undrawn DS
   work, named to continue the s / m / l scale, and its inner values are
   proposed (R104-n in the Gate 104 report):
   - placeholder glyph: Icon `xl`, 32px. Avatar passes its size key to Icon as
     every size already does (l 40 -> Icon l 24).
   - initials: `type-body-lg-semibold`, 20px / 600, the body scale's next
     semibold step after l's 16px.

   jsdom applies no CSS, so sizes are proved statically through the
   stylesheets; the rendered geometry is the browser measurement. */

const sha = (s: string) => createHash('sha256').update(s).digest('hex')
const markup = (p: AvatarProps) => renderToStaticMarkup(<Avatar {...p} />)

// v2.14.0 sha256 of renderToStaticMarkup, captured from the v2.14.0 build
// before the first source edit. The existing sizes must not move.
const V2140: [string, AvatarProps, string][] = [
  ['(size omitted) photo', { src: '/x.png', alt: 'Ada Lovelace' }, '2e8d4c0110e669fbaec5f942348bf974920521ec2de50124eb3253581054fe3a'],
  ['(size omitted) initials from name', { name: 'Ada Lovelace' }, '773831a5d5cd32048fa6cc8275c86628cea12bb981f784209f41c125ec635163'],
  ['(size omitted) explicit initials', { initials: 'MG' }, 'b24f73d572268d139e6c7da98057585e021d11f1501effb57d3130c8d79b094c'],
  ['(size omitted) placeholder', {}, '5ef88626b8bf96758502026b4f68d22be9179a4b1adbafaa5c623940969759e6'],
  ['s photo', { size: 's', src: '/x.png', alt: 'Ada Lovelace' }, 'fde64c4771b0f2734cc5f31397a27a69e46e222ab3c7f92b0cc02d4388100c60'],
  ['s initials from name', { size: 's', name: 'Ada Lovelace' }, '189f8856c5e36eb8423b12c7b5e2bd934a2cef91ed160aead8645e9010ee9f5e'],
  ['s explicit initials', { size: 's', initials: 'MG' }, 'd0fe97099eba70b26d9a4f30cf45ae3e877b73852275cc7fb25515394176c080'],
  ['s placeholder', { size: 's' }, 'b6f96b1f0875416400e06a64d0eb335bec4ed9b287431a7fb3993746b3c04fe3'],
  ['m photo', { size: 'm', src: '/x.png', alt: 'Ada Lovelace' }, '2e8d4c0110e669fbaec5f942348bf974920521ec2de50124eb3253581054fe3a'],
  ['m initials from name', { size: 'm', name: 'Ada Lovelace' }, '773831a5d5cd32048fa6cc8275c86628cea12bb981f784209f41c125ec635163'],
  ['m explicit initials', { size: 'm', initials: 'MG' }, 'b24f73d572268d139e6c7da98057585e021d11f1501effb57d3130c8d79b094c'],
  ['m placeholder', { size: 'm' }, '5ef88626b8bf96758502026b4f68d22be9179a4b1adbafaa5c623940969759e6'],
  ['l photo', { size: 'l', src: '/x.png', alt: 'Ada Lovelace' }, '81134a2c73037075348f4903478777080206fc7dd4c8130ec816a43079dec2bb'],
  ['l initials from name', { size: 'l', name: 'Ada Lovelace' }, '687f724b9ad705c594a3a7a74c9aa6fdd9bca5f95204f2304678bc84a1352dc7'],
  ['l explicit initials', { size: 'l', initials: 'MG' }, '5a0e48f6abcd7137c1008db3de17c14c7fdff3a2de97a483151b328f230d784f'],
  ['l placeholder', { size: 'l' }, 'bc475320af267699fd0cfd4cb14a9455d67bb09190472f40d1d94f9b510a50c2'],
]

const KINDS: [string, AvatarProps, string][] = [
  ['photo', { src: '/x.png', alt: 'Ada Lovelace' }, 'mn-avatar--photo'],
  ['initials', { name: 'Ada Lovelace' }, 'mn-avatar--initials'],
  ['placeholder', {}, 'mn-avatar--placeholder'],
]

describe('Avatar size xl (Gate 104)', () => {
  it.each(KINDS)('renders the %s kind at xl', (_k, props, kindClass) => {
    const { container } = render(<Avatar {...props} size="xl" />)
    const root = container.firstChild as HTMLElement
    expect(root.className).toBe(`mn-avatar ${kindClass} mn-avatar--xl`)
  })

  it('resolves xl to a 56px square in both themes', () => {
    const rules = readComponentCss('src/components/Avatar/Avatar.css')
    const w = declaration(rules, '.mn-avatar--xl', 'width')
    const h = declaration(rules, '.mn-avatar--xl', 'height')
    expect([w, h]).toEqual(['var(--brand-scale-1200)', 'var(--brand-scale-1200)'])
    const blocks = readGlobals()
    for (const theme of ['light', 'dark'] as const) {
      expect(resolveToken('--brand-scale-1200', environment(blocks, theme))).toBe('56px')
    }
  })

  it('fills the 56px circle with the photo at xl', () => {
    render(<Avatar size="xl" src="/x.png" alt="Ada Lovelace" />)
    const img = screen.getByRole('img', { name: 'Ada Lovelace' })
    expect(img).toHaveAttribute('src', '/x.png')
    expect(img.parentElement).toHaveClass('mn-avatar--xl')
  })

  it('sets the initials in type-body-lg-semibold (20px / 600) at xl', () => {
    render(<Avatar size="xl" name="Ada Lovelace" />)
    const label = screen.getByText('AL')
    expect(label.className).toBe('mn-avatar__label type-body-lg-semibold')
    const type = readComponentCss('src/styles/typography.css')
    expect(declaration(type, '.type-body-lg-semibold', 'font-size')).toBe('20px')
    expect(declaration(type, '.type-body-lg-semibold', 'font-weight')).toBe('600')
  })

  it('draws the placeholder silhouette through Icon xl (32px) at xl', () => {
    const { container } = render(<Avatar size="xl" />)
    const glyph = container.querySelector('.mn-avatar--placeholder > .mn-element-wrapper')
    expect(glyph).toHaveClass('mn-element-wrapper--xl')
    expect(glyph!.querySelector('svg')).toHaveAttribute('fill', 'currentColor')
    const rules = readComponentCss('src/components/ElementWrapper/ElementWrapper.css')
    expect(declaration(rules, '.mn-element-wrapper--xl', 'width')).toBe('var(--brand-scale-800)')
    expect(resolveToken('--brand-scale-800', environment(readGlobals(), 'light'))).toBe('32px')
  })

  it.each(V2140)('keeps %s byte-identical to v2.14.0', (_n, props, hash) => {
    expect(sha(markup(props))).toBe(hash)
  })

  it.each(KINDS)('has no axe violations for the %s kind at xl', async (_k, props) => {
    const { container } = render(<Avatar {...props} size="xl" />)
    expect(await axe(container)).toHaveNoViolations()
  })
})

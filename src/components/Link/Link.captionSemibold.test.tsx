import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createHash } from 'node:crypto'
import { axe } from 'jest-axe'
import { Link } from './Link'
import type { LinkProps } from './Link'
import { readComponentCss, declaration } from '../../test/componentCss'

/* Gate 104 (v2.15.0, option L1, ruling required): `size="m"` +
   `weight="semibold"` renders body/caption-semibold (12px / 600).

   Source: the high-risk alert's explainer link, casestudy_02 895:8555, binds
   body/caption-semibold + text/primary/default. It is a raw text node beside
   a hidden ❖ Link instance (895:8523); the DS Link set (73:128) draws Size=S
   and Size=M and no weight axis. Until v2.14.0 this combination was
   documented as weight-invariant (it rendered body/caption), so this is the
   one Gate 104 change that moves an existing render path. */

const sha = (s: string) => createHash('sha256').update(s).digest('hex')
const markup = (p: LinkProps) => renderToStaticMarkup(<Link {...p} />)

// v2.14.0 sha256 of renderToStaticMarkup, from the v2.14.0 build. Every path
// except m + semibold must not move.
const V2140: [string, LinkProps, string][] = [
  ['s (weight omitted)', { label: 'Open', size: 's' }, 'dbed99d2fba0c302ea4efa0495da4630a1e0f989d1d2c0bd5ac203f7d9692a5c'],
  ['s regular', { label: 'Open', size: 's', weight: 'regular' }, 'dbed99d2fba0c302ea4efa0495da4630a1e0f989d1d2c0bd5ac203f7d9692a5c'],
  ['s semibold', { label: 'Open', size: 's', weight: 'semibold' }, 'a953eea7d785bc46d4c680b0df93c9c2dd49393b17eceb2f89870d5dec433610'],
  ['m (weight omitted)', { label: 'Open', size: 'm' }, '27b74da19e11d64bd3b8c9304571a39405451f98d584d57d2def62ec5529138a'],
  ['m regular', { label: 'Open', size: 'm', weight: 'regular' }, '27b74da19e11d64bd3b8c9304571a39405451f98d584d57d2def62ec5529138a'],
  ['(all defaults)', {}, 'bd0f9df4658b1b647b2c5097dc8e24ac82df5b368e0037ec1a942d94da85171e'],
]

describe('Link size m + weight semibold (Gate 104)', () => {
  it('renders type-body-caption-semibold', () => {
    render(<Link label="How does Monarch detect this ?" size="m" weight="semibold" iconBefore={null} iconAfter={null} />)
    expect(screen.getByText('How does Monarch detect this ?').className).toBe('type-body-caption-semibold')
  })

  it('resolves to 12px / 600 on the caption line height', () => {
    const type = readComponentCss('src/styles/typography.css')
    expect(declaration(type, '.type-body-caption-semibold', 'font-weight')).toBe('600')
    expect(declaration(type, '.type-body-caption-semibold', 'font-size')).toBe(declaration(type, '.type-body-caption', 'font-size'))
    expect(declaration(type, '.type-body-caption-semibold', 'line-height')).toBe(declaration(type, '.type-body-caption', 'line-height'))
  })

  it('changes nothing but the label class against m + regular', () => {
    const semibold = markup({ label: 'Open', size: 'm', weight: 'semibold' })
    expect(semibold).toContain('class="type-body-caption-semibold"')
    expect(semibold.replace('class="type-body-caption-semibold"', 'class="type-body-caption"'))
      .toBe(markup({ label: 'Open', size: 'm', weight: 'regular' }))
  })

  it.each(V2140)('keeps %s byte-identical to v2.14.0', (_n, props, hash) => {
    expect(sha(markup(props))).toBe(hash)
  })

  it('has no axe violations at m + semibold', async () => {
    const { container } = render(<Link label="Open" size="m" weight="semibold" />)
    expect(await axe(container)).toHaveNoViolations()
  })
})

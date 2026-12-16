import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { renderToStaticMarkup } from 'react-dom/server'
import { axe } from 'jest-axe'
import { createHash } from 'node:crypto'
import type { ReactElement } from 'react'
import { HeaderBg } from './HeaderBg'
import type { HeaderBgProps, HeaderBgVariant } from './HeaderBg'
import { StatusBar } from '../StatusBar'
import { readComponentCss, declaration } from '../../test/componentCss'

/* Gate 126 (v2.21.0), MVP R125-1 … R125-4 — `statusBar`.

   HeaderBg used to render the DS `StatusBar` (Figma's drawn 44px 9:41 row)
   with no way to remove it. `statusBar="system"` renders no status row and
   pads the content by the platform's top inset plus `--brand-scale-200` (the
   gap that sat below the drawn row). The default, `'fake'`, is the v2.20.0
   markup byte for byte. jsdom applies no CSS, so the padding rule is read
   from the stylesheet; the rendered heights (68 at inset 0, 115 at a 47px
   inset) were measured in Chromium in Gate 126 Phase A. */

const CSS = readComponentCss('src/components/Header/HeaderBg.css')
const sha = (html: string) => createHash('sha256').update(html).digest('hex')
const noop = () => {}
const BG = <div style={{ width: '100%', height: '100%' }} />
const SYSTEM = 'mn-header-bg--system-status-bar'

/* sha256 of renderToStaticMarkup for each case, captured from v2.20.0 (a census
   copy of `ddd0364`) under vitest, before the first source edit of Gate 126. */
const V2_20_0: [string, ReactElement, string][] = [
  ['default', <HeaderBg background={BG} />, '4deaae2cb13c6772ca441e257afbbe0f22cfcfe60f2d8d31e073333f2fa57fe9'],
  ['default, search', <HeaderBg variant="default" background={BG} greeting="Hi" searchValue="" onSearchChange={noop} />, '24a4f8af87094189b8501cdaeb6705c3a145948a7200d1b9d6a2209482a3ce64'],
  ['default, time', <HeaderBg variant="default" background={BG} statusBarTime="10:41" />, '1bbfa1743ce341ae308c1254e1b7514ef5e470aef6cfbceb0473111f9c7ae30b'],
  ['noSearchBar', <HeaderBg variant="noSearchBar" background={BG} greeting="Hi, Margaret 👋" avatarName="Margaret" statusBarTime="9:41" />, '2164d6aef3ecb81d9de10ce37daa57bebeec83e58c3d1d80be8abd3f65404472'],
  ['noSearchBar, tap', <HeaderBg variant="noSearchBar" background={BG} greeting="Hi, Margaret 👋" onAvatarClick={noop} avatarAriaLabel="Settings" />, 'a12d754dca7d5be66bdad817504f29143e081b97589c190cbd691276df329127'],
  ['noSearchBar, empty greeting', <HeaderBg variant="noSearchBar" background={BG} greeting="" />, '608a13de71d7747599a11f9e8e184d4669bb2707cfb91aad5cdb48f3610535d0'],
  ['compact', <HeaderBg variant="compact" background={BG} title="Finance" />, '9efa64b22983ff489b9aaa37eee968f11a1b19172d6f2274bddcd8e4dfbe3502'],
  ['compact, tap, no dot', <HeaderBg variant="compact" background={BG} title="Finance" hasNotification={false} onAvatarClick={noop} avatarAriaLabel="Settings" />, 'fc156d893d5c3857188bfce973d50aecbc920c895b9552d35ebc52fd726d88cd'],
  ['compact, empty title, className', <HeaderBg variant="compact" background={BG} title="" className="probe" />, '6b37fbe965ec798b75f5db24bc40bc525725671559d69458fa7f78a9613e7482'],
  ['Home shape: noSearchBar, greeting heading, photo, tap', <HeaderBg variant="noSearchBar" background={BG} greeting="Hi, Margaret 👋" headingTarget="greeting" avatarName="Margaret" avatarSrc="/media/photo.jpg" statusBarTime="9:41" hasNotification onAvatarClick={noop} avatarAriaLabel="Settings" />, 'da4b0c5dc48d8146b565e3ced19d971655f71c0179aa9e74c309952628f181d1'],
  ['Finance shape: compact, title heading, photo, tap', <HeaderBg variant="compact" background={BG} title="Finance" headingTarget="title" avatarName="Margaret" avatarSrc="/media/photo.jpg" statusBarTime="9:41" hasNotification onAvatarClick={noop} avatarAriaLabel="Settings" />, '0a0d2ac18ce17cf9bca96343ad03a15aa0adfacfb3a70cb749bbed9c43f99552'],
  ['default, greeting heading, search, className', <HeaderBg variant="default" background={BG} greeting="Hello" headingTarget="greeting" searchValue="abc" onSearchChange={noop} className="probe" />, '1e0c1531064a8deb162d2fb3f65e6c4c5cc60148231be1ae5e2ff7b4b7904d39'],
]

type Mode = 'fake' | 'system'
const VARIANTS: (HeaderBgVariant | undefined)[] = ['default', 'noSearchBar', 'compact', undefined]
const TARGETS = ['none', 'title', 'greeting'] as const

const withMode = (el: ReactElement, statusBar: Mode | undefined, extra: { statusBarTime?: string } = {}) =>
  <HeaderBg {...(el.props as HeaderBgProps)} {...extra} statusBar={statusBar} />

/** What a "system" render must be, derived from its fake twin: the drawn row
 *  removed, and the modifier added after the compact class (if any) and before
 *  a consumer className. Nothing else may differ. */
const toSystem = (fake: string, time: string) => {
  const row = renderToStaticMarkup(<StatusBar mode="Dark" time={time} />)
  expect(fake.split(row)).toHaveLength(2)
  return fake.replace(row, '').replace(/<header class="([^"]*)"/, (_, cls: string) => {
    const list = cls.split(' ')
    list.splice(list.includes('mn-header-bg--compact') ? 2 : 1, 0, SYSTEM)
    return `<header class="${list.join(' ')}"`
  })
}

const rulesNaming = (fragment: string) => CSS.filter(r => r.selectors.some(s => s.includes(fragment)))

describe('HeaderBg statusBar (Gate 126)', () => {
  it('renders every pinned path exactly as v2.20.0 did, with statusBar omitted, "fake" or undefined', () => {
    for (const [name, element, hash] of V2_20_0) {
      expect(`${name}: ${sha(renderToStaticMarkup(element))}`).toBe(`${name}: ${hash}`)
      expect(`${name} fake: ${sha(renderToStaticMarkup(withMode(element, 'fake')))}`).toBe(`${name} fake: ${hash}`)
      expect(`${name} undefined: ${sha(renderToStaticMarkup(withMode(element, undefined)))}`).toBe(`${name} undefined: ${hash}`)
    }
  })

  it('"system" renders no status row in any variant, heading target or avatar mode', () => {
    for (const variant of VARIANTS)
      for (const headingTarget of TARGETS)
        for (const tap of [{}, { onAvatarClick: noop, avatarAriaLabel: 'Settings' }] as const) {
          const { container, unmount } = render(<HeaderBg variant={variant} background={BG} headingTarget={headingTarget} {...tap} statusBar="system" />)
          expect(`${variant} ${headingTarget}: ${container.querySelectorAll('.mn-status-bar').length}`).toBe(`${variant} ${headingTarget}: 0`)
          expect(container.querySelector('.mn-header-bg__content')).not.toBeNull()
          unmount()
        }
  })

  it('adds the modifier class under "system" only, on the header root', () => {
    for (const variant of VARIANTS)
      for (const statusBar of [undefined, 'fake', 'system'] as const) {
        const { container, unmount } = render(<HeaderBg variant={variant} background={BG} statusBar={statusBar} />)
        const root = container.firstElementChild as HTMLElement
        expect(root.tagName).toBe('HEADER')
        expect(`${variant} ${statusBar}: ${root.classList.contains(SYSTEM)}`).toBe(`${variant} ${statusBar}: ${statusBar === 'system'}`)
        expect(container.querySelectorAll(`.${SYSTEM}`)).toHaveLength(statusBar === 'system' ? 1 : 0)
        expect(container.querySelectorAll('.mn-status-bar')).toHaveLength(statusBar === 'system' ? 0 : 1)
        unmount()
      }
  })

  it('"system" changes nothing else: its markup is the fake render without the status row, plus the modifier class', () => {
    for (const [name, element] of V2_20_0) {
      const time = (element.props as HeaderBgProps).statusBarTime ?? '09:30'
      const fake = renderToStaticMarkup(element)
      const system = renderToStaticMarkup(withMode(element, 'system'))
      expect(`${name}: ${system}`).toBe(`${name}: ${toSystem(fake, time)}`)
    }
  })

  it('ignores statusBarTime under "system"', () => {
    for (const variant of VARIANTS) {
      const el = <HeaderBg variant={variant} background={BG} statusBar="system" />
      const bare = renderToStaticMarkup(el)
      for (const statusBarTime of ['12:00', '9:41', '09:30', undefined]) {
        const html = renderToStaticMarkup(withMode(el, 'system', { statusBarTime }))
        expect(`${variant} ${statusBarTime}: ${html}`).toBe(`${variant} ${statusBarTime}: ${bare}`)
      }
      expect(bare).not.toContain('12:00')
      expect(bare).not.toContain('09:30')
    }
  })

  it('pads the content by the platform inset plus the 8px row gap, under "system" only', () => {
    const rules = rulesNaming(SYSTEM)
    expect(rules).toHaveLength(1)
    expect(rules[0].context).toEqual([])
    expect(rules[0].selectors).toEqual([`.${SYSTEM} .mn-header-bg__content`])
    expect([...rules[0].decls.entries()]).toEqual([
      ['padding-top', 'calc(env(safe-area-inset-top, 0px) + var(--brand-scale-200))'],
    ])
    // The 8px is the gap that sat between the drawn row and the first row.
    expect(declaration(CSS, '.mn-header-bg__content', 'gap')).toBe('var(--brand-scale-200)')
    // The default content has no top padding of its own: StatusBar's still sets it.
    expect(declaration(CSS, '.mn-header-bg__content', 'padding-top')).toBeUndefined()
    expect(declaration(CSS, '.mn-header-bg__content', 'padding')).toBeUndefined()
  })

  it('leaves the background filling the header from its top edge under "system"', () => {
    expect(declaration(CSS, '.mn-header-bg__background', 'position')).toBe('absolute')
    expect(declaration(CSS, '.mn-header-bg__background', 'inset')).toBe('0')
    expect(declaration(CSS, '.mn-header-bg__scrim', 'inset')).toBe('0')
    // No rule moves the root, the background or the scrim in either mode.
    for (const part of ['.mn-header-bg__background', '.mn-header-bg__scrim'])
      expect(rulesNaming(part).flatMap(r => r.selectors).filter(s => s.includes(SYSTEM))).toEqual([])
    for (const prop of ['padding', 'padding-top', 'margin', 'margin-top', 'top', 'inset', 'height', 'min-height'])
      expect(`${prop}: ${declaration(CSS, '.mn-header-bg', prop)}`).toBe(`${prop}: undefined`)
    const { container } = render(<HeaderBg variant="noSearchBar" background={<div data-testid="art" />} statusBar="system" />)
    const root = container.firstElementChild as HTMLElement
    expect(root.firstElementChild).toHaveClass('mn-header-bg__background')
    expect(root.firstElementChild?.querySelector('[data-testid="art"]')).not.toBeNull()
  })

  it('has no axe violations under "system" in each variant, and keeps every control and the heading in the accessibility tree', async () => {
    for (const variant of VARIANTS) {
      const { container, unmount } = render(
        <HeaderBg variant={variant} background={BG} headingTarget={variant === 'compact' ? 'title' : 'greeting'} onAvatarClick={noop} avatarAriaLabel="Settings" statusBar="system" />,
      )
      expect(await axe(container)).toHaveNoViolations()
      // Role queries skip aria-hidden subtrees, which axe in jsdom did not flag (Gate 126 A, M17).
      expect(screen.queryAllByRole('heading', { level: 1 })).toHaveLength(1)
      expect(screen.queryAllByRole('button', { name: 'Settings' })).toHaveLength(1)
      expect(screen.queryAllByRole('button', { name: 'Notifications' })).toHaveLength(1)
      expect(screen.queryAllByRole('textbox')).toHaveLength(variant === 'default' || variant === undefined ? 1 : 0)
      unmount()
    }
  })

  // Compiled by `tsc -b` (tsconfig.app.json includes src): if either value ever
  // type-checks, its directive is unused and the typecheck fails.
  it('accepts only "fake" and "system", at compile time', () => {
    // @ts-expect-error a value outside the union
    const other = <HeaderBg background={BG} statusBar="none" />
    // @ts-expect-error a boolean is not a mode
    const flag = <HeaderBg background={BG} statusBar />
    const fake = <HeaderBg background={BG} statusBar="fake" />
    const system = <HeaderBg background={BG} statusBar="system" />
    expect([other, flag, fake, system]).toHaveLength(4)
  })
})

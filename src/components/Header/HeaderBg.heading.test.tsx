import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { renderToStaticMarkup } from 'react-dom/server'
import { axe } from 'jest-axe'
import { createHash } from 'node:crypto'
import type { ReactElement } from 'react'
import { HeaderBg } from './HeaderBg'
import type { HeaderBgProps, HeaderBgVariant } from './HeaderBg'
import { readComponentCss, declaration } from '../../test/componentCss'

/* Gate 124 (v2.20.0), MVP R123-2 / R123-3 — `headingTarget`.

   HeaderBg shows one of two texts: the greeting (`default` / `noSearchBar`) or
   the title (`compact`). `headingTarget` names which of them becomes the
   screen's `<h1 tabIndex={-1}>`. The default, `'none'`, is the v2.19.0 markup
   byte for byte. At most one heading is ever rendered. jsdom applies no CSS, so
   the margin and the focus rule are read from the stylesheet; the rendered
   result was measured in Chromium in Gate 124 Phase A. */

const CSS = readComponentCss('src/components/Header/HeaderBg.css')
const sha = (html: string) => createHash('sha256').update(html).digest('hex')
const noop = () => {}
const BG = <div style={{ width: '100%', height: '100%' }} />

/* sha256 of renderToStaticMarkup for each case, captured from v2.19.0 (a census
   copy of `dd9802a`) under vitest, before the first source edit of Gate 124. */
const V2_19_0: [string, ReactElement, string][] = [
  ['default', <HeaderBg background={BG} />, '4deaae2cb13c6772ca441e257afbbe0f22cfcfe60f2d8d31e073333f2fa57fe9'],
  ['default, search', <HeaderBg variant="default" background={BG} greeting="Hi" searchValue="" onSearchChange={noop} />, '24a4f8af87094189b8501cdaeb6705c3a145948a7200d1b9d6a2209482a3ce64'],
  ['noSearchBar', <HeaderBg variant="noSearchBar" background={BG} greeting="Hi, Margaret 👋" avatarName="Margaret" statusBarTime="9:41" />, '2164d6aef3ecb81d9de10ce37daa57bebeec83e58c3d1d80be8abd3f65404472'],
  ['noSearchBar, tap', <HeaderBg variant="noSearchBar" background={BG} greeting="Hi, Margaret 👋" onAvatarClick={noop} avatarAriaLabel="Settings" />, 'a12d754dca7d5be66bdad817504f29143e081b97589c190cbd691276df329127'],
  ['compact', <HeaderBg variant="compact" background={BG} title="Finance" />, '9efa64b22983ff489b9aaa37eee968f11a1b19172d6f2274bddcd8e4dfbe3502'],
  ['compact, tap, no dot', <HeaderBg variant="compact" background={BG} title="Finance" hasNotification={false} onAvatarClick={noop} avatarAriaLabel="Settings" />, 'fc156d893d5c3857188bfce973d50aecbc920c895b9552d35ebc52fd726d88cd'],
  ['noSearchBar, empty greeting', <HeaderBg variant="noSearchBar" background={BG} greeting="" />, '608a13de71d7747599a11f9e8e184d4669bb2707cfb91aad5cdb48f3610535d0'],
  ['compact, empty title', <HeaderBg variant="compact" background={BG} title="" className="probe" />, '6b37fbe965ec798b75f5db24bc40bc525725671559d69458fa7f78a9613e7482'],
]

type Target = 'none' | 'title' | 'greeting'
const VARIANTS: (HeaderBgVariant | undefined)[] = ['default', 'noSearchBar', 'compact', undefined]
const TARGETS: (Target | undefined)[] = ['none', 'title', 'greeting', undefined]

const withTarget = (el: ReactElement, headingTarget: Target | undefined) =>
  <HeaderBg {...(el.props as HeaderBgProps)} headingTarget={headingTarget} />

/** The span twin of a heading render: swap the tag back and drop the tabindex. */
const unheading = (html: string) => html.replace(/<h1 (class="[^"]*") tabindex="-1">([\s\S]*?)<\/h1>/g, '<span $1>$2</span>')

/** Which text the props make a heading, or null. */
const expected = (variant: HeaderBgVariant | undefined, target: Target | undefined, text: { greeting?: string; title?: string }) => {
  const compact = variant === 'compact'
  if (compact && target === 'title' && (text.title ?? 'Finance')) return 'title'
  if (!compact && target === 'greeting' && (text.greeting ?? 'Hi, Margaret👋')) return 'greeting'
  return null
}

describe('HeaderBg headingTarget (Gate 124)', () => {
  it('renders every pinned path exactly as v2.19.0 did, with headingTarget omitted, "none" or undefined', () => {
    for (const [name, element, hash] of V2_19_0) {
      expect(`${name}: ${sha(renderToStaticMarkup(element))}`).toBe(`${name}: ${hash}`)
      expect(`${name} none: ${sha(renderToStaticMarkup(withTarget(element, 'none')))}`).toBe(`${name} none: ${hash}`)
      expect(`${name} undefined: ${sha(renderToStaticMarkup(withTarget(element, undefined)))}`).toBe(`${name} undefined: ${hash}`)
    }
  })

  it('renders no heading by default', () => {
    const { container } = render(<HeaderBg variant="noSearchBar" background={BG} />)
    expect(container.querySelector('h1, h2, h3, h4, h5, h6')).toBeNull()
  })

  it('"greeting" makes the greeting the one <h1 tabindex="-1"> in default and noSearchBar', () => {
    for (const variant of ['default', 'noSearchBar'] as const) {
      const { container, unmount } = render(<HeaderBg variant={variant} background={BG} greeting="Hi, Margaret 👋" headingTarget="greeting" />)
      const h1s = container.querySelectorAll('h1')
      expect(h1s).toHaveLength(1)
      expect(h1s[0]).toHaveAttribute('tabindex', '-1')
      expect(h1s[0].className).toBe('mn-header-bg__greeting type-header-h6')
      expect(h1s[0].textContent).toBe('Hi, Margaret 👋')
      expect(screen.getByRole('heading', { level: 1 })).toHaveAccessibleName('Hi, Margaret 👋')
      unmount()
    }
  })

  it('"title" makes the compact title the one <h1 tabindex="-1">', () => {
    const { container } = render(<HeaderBg variant="compact" background={BG} title="Finance" headingTarget="title" />)
    const h1s = container.querySelectorAll('h1')
    expect(h1s).toHaveLength(1)
    expect(h1s[0]).toHaveAttribute('tabindex', '-1')
    expect(h1s[0].className).toBe('mn-header-bg__title type-body-m-semibold')
    expect(h1s[0].textContent).toBe('Finance')
  })

  it('never renders two headings: every variant x target x text renders the expected heading or none', () => {
    const texts = [{}, { greeting: 'Hello', title: 'Plans' }, { greeting: '' }, { title: '' }, { greeting: '', title: '' }]
    for (const variant of VARIANTS)
      for (const target of TARGETS)
        for (const text of texts) {
          const el = <HeaderBg variant={variant} background={BG} {...text} headingTarget={target} />
          const html = renderToStaticMarkup(el)
          const h1s = html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/g) ?? []
          const want = expected(variant, target, text)
          const label = `${variant} ${target} ${JSON.stringify(text)}`
          expect(`${label}: ${h1s.length}`).toBe(`${label}: ${want ? 1 : 0}`)
          if (want) expect(`${label}: ${h1s[0]}`).toContain(`mn-header-bg__${want} `)
          const twin = renderToStaticMarkup(<HeaderBg variant={variant} background={BG} {...text} />)
          expect(`${label}: ${unheading(html) === twin}`).toBe(`${label}: true`)
        }
  })

  it('names a target the variant does not render, and nothing becomes a heading', () => {
    expect(renderToStaticMarkup(<HeaderBg variant="compact" background={BG} headingTarget="greeting" />))
      .toBe(renderToStaticMarkup(<HeaderBg variant="compact" background={BG} />))
    expect(renderToStaticMarkup(<HeaderBg variant="noSearchBar" background={BG} headingTarget="title" />))
      .toBe(renderToStaticMarkup(<HeaderBg variant="noSearchBar" background={BG} />))
  })

  it('holds the text only: the avatar, the notification button and the search field stay outside the heading', () => {
    const { container } = render(
      <HeaderBg variant="default" background={BG} greeting="Hi" onAvatarClick={noop} avatarAriaLabel="Settings" searchValue="" onSearchChange={noop} headingTarget="greeting" />,
    )
    const h1 = container.querySelector('h1') as HTMLElement
    expect(h1.children).toHaveLength(0)
    expect(h1.textContent).toBe('Hi')
    for (const sel of ['.mn-header-bg__avatar', '.mn-header-bg__notify', '.mn-header-bg__search', '.mn-status-bar']) {
      const el = container.querySelector(sel) as HTMLElement
      expect(el).not.toBeNull()
      expect(h1.contains(el)).toBe(false)
    }
  })

  it('is focusable by script and never in the Tab order', () => {
    const { container } = render(<HeaderBg variant="compact" background={BG} title="Finance" onAvatarClick={noop} avatarAriaLabel="Settings" headingTarget="title" />)
    const h1 = container.querySelector('h1') as HTMLElement
    expect(h1.tabIndex).toBe(-1)
    h1.focus()
    expect(document.activeElement).toBe(h1)
    const tabbable = [...container.querySelectorAll<HTMLElement>('a[href], button, input, [tabindex]')].filter(e => e.tabIndex >= 0)
    expect(tabbable).not.toContain(h1)
  })

  it('removes the heading margin and draws no focus outline on either text, and changes nothing else', () => {
    for (const cls of ['.mn-header-bg__greeting', '.mn-header-bg__title']) {
      expect(declaration(CSS, cls, 'margin')).toBe('0')
      expect(declaration(CSS, `${cls}:focus`, 'outline')).toBe('none')
    }
    const focusRules = CSS.filter(r => r.selectors.some(s => /^\.mn-header-bg__(greeting|title):focus/.test(s)))
    expect(focusRules).toHaveLength(1)
    expect(focusRules[0].selectors).toEqual(['.mn-header-bg__greeting:focus', '.mn-header-bg__title:focus'])
    expect([...focusRules[0].decls.keys()]).toEqual(['outline'])
    // The rings stay on the two controls.
    expect(declaration(CSS, '.mn-header-bg__notify:focus-visible', 'outline')).toBe('var(--brand-scale-50) solid var(--mapped-border-primary-default)')
    expect(declaration(CSS, '.mn-header-bg__avatar:focus-visible', 'outline')).toBe('var(--brand-scale-50) solid var(--mapped-border-primary-default)')
  })

  it('has no axe violations as a heading, in each variant', async () => {
    const cases: [HeaderBgVariant, Target][] = [['default', 'greeting'], ['noSearchBar', 'greeting'], ['compact', 'title']]
    for (const [variant, target] of cases) {
      const { container, unmount } = render(
        <HeaderBg variant={variant} background={BG} onAvatarClick={noop} avatarAriaLabel="Settings" searchValue="" onSearchChange={noop} headingTarget={target} />,
      )
      expect(await axe(container)).toHaveNoViolations()
      unmount()
    }
  })
})

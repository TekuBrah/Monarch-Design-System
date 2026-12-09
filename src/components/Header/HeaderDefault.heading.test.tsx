import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { renderToStaticMarkup } from 'react-dom/server'
import { axe } from 'jest-axe'
import { createHash } from 'node:crypto'
import type { ReactElement } from 'react'
import { HeaderDefault } from './HeaderDefault'
import { readComponentCss, declaration } from '../../test/componentCss'

/* Gate 124 (v2.20.0), MVP R123-2 / R123-3 — `titleAs`.

   The MVP moves focus to each screen's visible title on a route change, so the
   title has to be a heading that script can focus. `titleAs="h1"` renders it
   as `<h1 tabIndex={-1}>`; the default, `'span'`, is the v2.19.0 markup byte
   for byte (R91D-8 / R93D-10: no default render changes). jsdom applies no CSS
   (`vitest.config.ts` sets no `test.css`), so the margin and the focus rule
   are read from the stylesheet; the rendered result was measured in Chromium
   in Gate 124 Phase A. */

const CSS = readComponentCss('src/components/Header/HeaderDefault.css')
const sha = (html: string) => createHash('sha256').update(html).digest('hex')
const noop = () => {}

/* sha256 of renderToStaticMarkup for each case, captured from v2.19.0 (a census
   copy of `dd9802a`) under vitest, before the first source edit of Gate 124. */
const V2_19_0: [string, ReactElement, string][] = [
  ['title', <HeaderDefault title="Transfer" />, '1d097af2bc55936c6c0e5f2c22506293c6c81603cc75c53df8fad098cf07db46'],
  ['title, no subtitle', <HeaderDefault title="Settings" hasSubtitle={false} onBack={noop} />, 'fac9ab3f676266f4310292570fe5e6b9b01d6fed9c44e9f9e68f73c88754038d'],
  ['title, subtitle', <HeaderDefault title="Select Token" subtitle="Enter Transfer Details" hasSubtitle onBack={noop} />, 'd974ccf767d1d58e49ac02105c48c7b9ceb86f7826e8e179a8a4d7ac21ef56a5'],
  ['title, action', <HeaderDefault title="Groceries" hasSubtitle={false} actionLabel="Edit" onAction={noop} onBack={noop} />, 'de4d90f11576b6a936e9c97d4349d9ac59f303f67e094b8e8700375516b26304'],
  ['title, accent', <HeaderDefault title="Send" titleAccent="Ethereum" hasSubtitle={false} onBack={noop} />, '079171653c8acb91bca36ccb9db65fe45b19c27da61a343abb6ae65cb6d7d47b'],
  ['title, accent, subtitle, action', <HeaderDefault title="Send" titleAccent="Ethereum" subtitle="Subtitle" actionLabel="Cancel" />, '2c3114ccf46e37cf6c760c4645e8d7098b0505b0f360dc0615e214ad9b9ea587'],
  ['stepper', <HeaderDefault isProgressStepper hasSubtitle={false} currentStep={2} totalSteps={6} actionLabel="Skip" onAction={noop} />, 'c9f5aeb0693dc9918a9de1b36259042b620a20127d7a2a6ce02b18eb3714ad29'],
  ['stepper, subtitle', <HeaderDefault subtitle="Subtitle" hasSubtitle isProgressStepper currentStep={1} totalSteps={7} />, 'b6febd4dbe69b7f1c7b6ad462b124bb96dc00aa5d44ee4bd7a648e2916155507'],
  ['empty title', <HeaderDefault title="" hasSubtitle={false} />, '4f0b7449ce0cb0295c4e0b1568123654cdf6ead2dc994d00676b39b6367e6911'],
  ['className', <HeaderDefault title="Title" className="probe" />, '3d20e6d6c70705a5f8cf806af0498bd096d4eb86a184aa38fbeea8092449d5ec'],
  ['every default', <HeaderDefault />, '7374470d026ad1f444dbd28e347528788418fb73d1537a2b249ac9fdb720eb26'],
]

/** The same props with `titleAs` set (or explicitly undefined). */
const withTitleAs = (el: ReactElement, titleAs: 'span' | 'h1' | undefined) =>
  <HeaderDefault {...(el.props as object)} titleAs={titleAs} />

/** The span twin of a heading render: swap the tag back and drop the tabindex. */
const unheading = (html: string) => html.replace(/<h1 (class="[^"]*") tabindex="-1">([\s\S]*?)<\/h1>/g, '<span $1>$2</span>')

const heading = (container: HTMLElement) => container.querySelector('h1') as HTMLElement

describe('HeaderDefault titleAs (Gate 124)', () => {
  it('renders every pinned path exactly as v2.19.0 did, with titleAs omitted, "span" or undefined', () => {
    for (const [name, element, hash] of V2_19_0) {
      expect(`${name}: ${sha(renderToStaticMarkup(element))}`).toBe(`${name}: ${hash}`)
      expect(`${name} span: ${sha(renderToStaticMarkup(withTitleAs(element, 'span')))}`).toBe(`${name} span: ${hash}`)
      expect(`${name} undefined: ${sha(renderToStaticMarkup(withTitleAs(element, undefined)))}`).toBe(`${name} undefined: ${hash}`)
    }
  })

  it('renders no heading by default', () => {
    const { container } = render(<HeaderDefault title="Transfer" titleAccent="Ethereum" />)
    expect(container.querySelector('h1, h2, h3, h4, h5, h6')).toBeNull()
    expect(screen.queryByRole('heading')).not.toBeInTheDocument()
  })

  it('with "h1", renders exactly one <h1 tabindex="-1"> carrying the title classes and text', () => {
    const { container } = render(<HeaderDefault title="Settings" hasSubtitle={false} titleAs="h1" />)
    const h1s = container.querySelectorAll('h1')
    expect(h1s).toHaveLength(1)
    expect(h1s[0]).toHaveAttribute('tabindex', '-1')
    expect(h1s[0].className).toBe('mn-header-default__title type-body-m-semibold')
    expect(h1s[0].textContent).toBe('Settings')
    expect(screen.getByRole('heading', { level: 1, name: 'Settings' })).toBe(h1s[0])
  })

  it('differs from its span twin only in the tag and the tabindex, on every pinned path with a title', () => {
    for (const [name, element] of V2_19_0) {
      const span = renderToStaticMarkup(element)
      const h1 = renderToStaticMarkup(withTitleAs(element, 'h1'))
      const hasTitle = !name.startsWith('stepper') && name !== 'empty title'
      expect(`${name}: ${(h1.match(/<h1\b/g) ?? []).length}`).toBe(`${name}: ${hasTitle ? 1 : 0}`)
      expect(`${name}: ${unheading(h1) === span}`).toBe(`${name}: true`)
    }
  })

  it('holds the title and the accent inside the heading, and keeps the subtitle outside it', () => {
    const { container } = render(
      <HeaderDefault title="Send" titleAccent="Ethereum" subtitle="Enter Transfer Details" hasSubtitle titleAs="h1" />,
    )
    const h1 = heading(container)
    expect(h1.textContent).toBe('Send Ethereum')
    expect(h1.querySelector('.mn-header-default__title-accent')).toHaveTextContent('Ethereum')
    const subtitle = container.querySelector('.mn-header-default__subtitle') as HTMLElement
    expect(subtitle).toHaveTextContent('Enter Transfer Details')
    expect(h1.contains(subtitle)).toBe(false)
    expect(subtitle.parentElement).toBe(h1.parentElement)
    expect(screen.getByRole('heading', { level: 1 })).toHaveAccessibleName('Send Ethereum')
  })

  it('renders no heading when there is no text, and an accent alone is enough', () => {
    expect(heading(render(<HeaderDefault title="" hasSubtitle={false} titleAs="h1" />).container)).toBeNull()
    expect(renderToStaticMarkup(<HeaderDefault title="" titleAs="h1" />)).toBe(renderToStaticMarkup(<HeaderDefault title="" />))
    const h1 = heading(render(<HeaderDefault title="" titleAccent="Ethereum" hasSubtitle={false} titleAs="h1" />).container)
    expect(h1).toHaveTextContent('Ethereum')
  })

  it('is ignored by the stepper variant, which renders no title', () => {
    const props = { isProgressStepper: true, currentStep: 2, totalSteps: 6, title: 'Transfer' }
    expect(renderToStaticMarkup(<HeaderDefault {...props} titleAs="h1" />)).toBe(renderToStaticMarkup(<HeaderDefault {...props} />))
  })

  it('is focusable by script and never in the Tab order', () => {
    const { container } = render(<HeaderDefault title="Settings" hasSubtitle={false} titleAs="h1" actionLabel="Skip" />)
    const h1 = heading(container)
    expect(h1.tabIndex).toBe(-1)
    h1.focus()
    expect(document.activeElement).toBe(h1)
    const tabbable = [...container.querySelectorAll<HTMLElement>('a[href], button, [tabindex]')].filter(e => e.tabIndex >= 0)
    expect(tabbable).not.toContain(h1)
  })

  it('removes the heading margin and draws no focus outline on the title, and changes nothing else', () => {
    expect(declaration(CSS, '.mn-header-default__title', 'margin')).toBe('0')
    expect(declaration(CSS, '.mn-header-default__title:focus', 'outline')).toBe('none')
    const focusRules = CSS.filter(r => r.selectors.some(s => s.startsWith('.mn-header-default__title:focus')))
    expect(focusRules).toHaveLength(1)
    expect(focusRules[0].selectors).toEqual(['.mn-header-default__title:focus'])
    expect([...focusRules[0].decls.keys()]).toEqual(['outline'])
    // The ring stays on the back button.
    expect(declaration(CSS, '.mn-header-default__back:focus-visible', 'outline')).toBe('var(--brand-scale-50) solid var(--mapped-border-primary-default)')
  })

  it('has no axe violations as a heading, with an accent, a subtitle and an action', async () => {
    const { container } = render(
      <HeaderDefault title="Send" titleAccent="Ethereum" subtitle="Enter Transfer Details" hasSubtitle actionLabel="Cancel" titleAs="h1" />,
    )
    expect(await axe(container)).toHaveNoViolations()
  })
})

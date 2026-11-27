import { describe, it, expect } from 'vitest'
import { render } from '@testing-library/react'
import { createHash } from 'node:crypto'
import { axe } from 'jest-axe'
import { Sheet } from './Sheet'
import { Icon } from '../Icon'
import { Link } from '../Link'
import { sheetCases } from '../../test/gate115Cases'

/* Gate 115 (v2.18.0, G91) — Sheet `headerTone` and `headerTitleLeading`.

   R115-T2: with both props omitted, every case renders `document.body` byte-
   identically to v2.17.0. Pins minted on the v2.17.0 tree before the first
   edit; each case passes an explicit `id`, so no useId value reaches them. */

const PINS: Record<string, string> = {
  'title + close': 'aeb056b6b5424649b7f71874d32e7668cdf2ca4b494aa97ccd1f1d12b4a555e1',
  'title, no close': '85516e2e6893b9701f59e3d67568cbc49974e68e4f3438f6ea544ba3cd2a8247',
  'headerIconLeft': '23d3ff402f88542c76b99958e9a3f8d8cf07f9383d54e15b551a40551af4326a',
  'headerAction': 'eefa0f50e372b132f40116b0adf86051792a0889b821851a90e583610af600c0',
  'onBack': 'df131bb64b4e04f83f90a0f8969d40b62949334c9e1ab126e791baffb4bf2f92',
  'headerless': '6c9682f8ac8d06e4fb4051ecfa3cd78169acafbb0b9a28cd223f73f6b4b958b2',
  'actions + fill + flush': '8c887d33de8b72c314e4c62ab11ad8dd340d90b1859436ca62e302567e12dbd0',
  'no home indicator + className': 'dbc9af77d151bf79ad655183618915fe415472473ee4284e87c943e0cb30da80',
}

const sha = (s: string) => createHash('sha256').update(s).digest('hex')
const CASES = sheetCases(Sheet as never, Icon as never, Link as never)
const mark = <Icon name="logo_monarch" size="l" />

describe('Sheet header tone — omitted renders v2.17.0 (R115-T2)', () => {
  it('pins every case, and every case has a pin', () => {
    expect(CASES.map(c => c.name).sort()).toEqual(Object.keys(PINS).sort())
  })

  it.each(CASES.map(c => [c.name, c.el] as const))('omitted: %s', (name, el) => {
    render(el)
    expect(sha(document.body.innerHTML)).toBe(PINS[name])
  })
})

describe('Sheet header tone — the props', () => {
  it("passes headerTone='ai' to the header, and only to the header", () => {
    render(<Sheet isOpen onClose={() => {}} id="s" title="Monarch Steward" headerTone="ai"><p>Body</p></Sheet>)
    const header = document.querySelector('.mn-overlay-header')!
    expect(header.className).toBe('mn-overlay-header mn-overlay-header--ai')
    expect(document.querySelectorAll('.mn-overlay-header--ai')).toHaveLength(1)
  })

  it("headerTone='default' adds no class", () => {
    render(<Sheet isOpen onClose={() => {}} id="s" title="Add a note" headerTone="default"><p>Body</p></Sheet>)
    expect(document.querySelector('.mn-overlay-header')!.className).toBe('mn-overlay-header')
  })

  it('renders headerTitleLeading in the centred title group, before the title — not in the leading slot', () => {
    render(<Sheet isOpen onClose={() => {}} id="s" title="Monarch Steward" headerTitleLeading={mark}><p>Body</p></Sheet>)
    const group = document.querySelector('.mn-overlay-header__title-group')!
    expect(group.children).toHaveLength(2)
    expect(group.firstElementChild!.querySelector('svg')).not.toBeNull()
    expect(group.lastElementChild!.tagName).toBe('H2')
    expect(document.querySelector('.mn-overlay-header__side--start')!.children).toHaveLength(0)
  })

  it('renders the header region when headerTitleLeading is the only header slot', () => {
    render(<Sheet isOpen onClose={() => {}} id="s" ariaLabel="Steward" headerTitleLeading={mark} showCloseButton={false}><p>Body</p></Sheet>)
    expect(document.querySelector('.mn-overlay-header')).not.toBeNull()
    expect(document.querySelector('.mn-sheet__content--headerless')).toBeNull()
  })

  it('keeps the dialog named by the title with the ai header', () => {
    render(<Sheet isOpen onClose={() => {}} id="s" title="Monarch Steward" headerTone="ai" headerTitleLeading={mark}><p>Body</p></Sheet>)
    const dialog = document.querySelector('[role="dialog"]')!
    expect(dialog.getAttribute('aria-labelledby')).toBe('s-title')
    expect(document.getElementById('s-title')!.textContent).toBe('Monarch Steward')
  })

  it('has no axe violations as the Steward sheet', async () => {
    render(<Sheet isOpen onClose={() => {}} id="s" title="Monarch Steward" headerTone="ai" headerTitleLeading={mark}><p>Body</p></Sheet>)
    expect(await axe(document.body)).toHaveNoViolations()
  })
})

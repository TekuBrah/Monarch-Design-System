import { describe, it, expect } from 'vitest'
import { render } from '@testing-library/react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createHash } from 'node:crypto'
import type { ReactElement } from 'react'
import { axe } from 'jest-axe'
import { CardFeaturesAndEducation } from './CardFeaturesAndEducation'
import type { CardFeaturesAccent, CardFeaturesVariant } from './CardFeaturesAndEducation'
import { Icon } from '../Icon'
import { readComponentCss, declaration } from '../../test/componentCss'

/* Gate 108 (v2.16.0, R108-7 and decision 52): `kicker` + `accent`, and the
   outline tile's top alignment.

   THE PINS. Every existing render path of this component, hashed from the
   v2.15.0 tree BEFORE the first source edit (Gate 108 build step 2.1, taken in
   vitest from the untouched tree), must stay byte-identical: the markup of an
   absent `kicker` and an absent `accent` is exactly v2.15.0's. A mismatch is a
   STOP, not a re-pin. Decision 52 changes a CSS rule, not the markup, so even
   the outline cases keep their hashes here; only their computed style moves
   (the build report's computed-style pins).

   jsdom applies no CSS, so colour and alignment claims are read from the
   stylesheet (src/test/componentCss.ts). */

const noop = () => {}
const sha = (s: string) => createHash('sha256').update(s).digest('hex')

// sha256 of renderToStaticMarkup at v2.15.0 (`ecefba2`), 72 cases.
const V2150: Record<string, string> = {
  'CFE test: default': '8ae35a61ec2c12bdd5b1504421501c6909dfdd3fcff276f8ef6731aa0aeecaae',
  'CFE matrix: blue / sizing omitted / no onClick / className none': '8ae35a61ec2c12bdd5b1504421501c6909dfdd3fcff276f8ef6731aa0aeecaae',
  'CFE matrix: blue / sizing omitted / no onClick / className extra': 'd8bcc9c3c2570ec3594dda86742e3fba8cb1d8beb73f62d96488a1ae8d10b8f1',
  'CFE matrix: blue / sizing omitted / onClick / className none': '6af4f96cfb85dca5b38661d2189f3a5c4c609748debd55170c9447ac5276a428',
  'CFE matrix: blue / sizing omitted / onClick / className extra': 'ff4f9ef88857f7d5101a051da0cded784c8d37ef64ed7517cfabefa455c7c0d0',
  'CFE matrix: blue / sizing fixed / no onClick / className none': '8ae35a61ec2c12bdd5b1504421501c6909dfdd3fcff276f8ef6731aa0aeecaae',
  'CFE matrix: blue / sizing fixed / no onClick / className extra': 'd8bcc9c3c2570ec3594dda86742e3fba8cb1d8beb73f62d96488a1ae8d10b8f1',
  'CFE matrix: blue / sizing fixed / onClick / className none': '6af4f96cfb85dca5b38661d2189f3a5c4c609748debd55170c9447ac5276a428',
  'CFE matrix: blue / sizing fixed / onClick / className extra': 'ff4f9ef88857f7d5101a051da0cded784c8d37ef64ed7517cfabefa455c7c0d0',
  'CFE matrix: blue / sizing fill / no onClick / className none': '2261e85a28fa36a45f75f1cfa96d6c4a5057f3016b4d97638732cb6f85b100d9',
  'CFE matrix: blue / sizing fill / no onClick / className extra': 'd77520fb71b54867f8c0d35c2f53c90a6a2e3c9a879b6bf071ef20e221117756',
  'CFE matrix: blue / sizing fill / onClick / className none': '6a6c1da97ab0886417b5655d27dada3e2e5306dba66bcb8bd085164621c37fd0',
  'CFE matrix: blue / sizing fill / onClick / className extra': '8a2ce2abf434ac9959e26c0a7b65b2e0f7d88f2f618ab41ece1d145c9a88ec71',
  'CFE matrix: orange / sizing omitted / no onClick / className none': 'c92cf5caf6b83c77bcc6a40cc3cc08c42cccf1f82fbd26550922b7574181510d',
  'CFE matrix: orange / sizing omitted / no onClick / className extra': 'a8913ba6cd8afcefb03b595ee665375df612d7189d3f5ff0c66986de908defb4',
  'CFE matrix: orange / sizing omitted / onClick / className none': '4a51e54586c626160ff5a3cd82094205729e81c1f69a072a8a2b690e2041e398',
  'CFE matrix: orange / sizing omitted / onClick / className extra': 'a70968fdcfd00133f280c66d2399559d3ed3b9182fb4639c17b4112dad37c6d4',
  'CFE matrix: orange / sizing fixed / no onClick / className none': 'c92cf5caf6b83c77bcc6a40cc3cc08c42cccf1f82fbd26550922b7574181510d',
  'CFE matrix: orange / sizing fixed / no onClick / className extra': 'a8913ba6cd8afcefb03b595ee665375df612d7189d3f5ff0c66986de908defb4',
  'CFE matrix: orange / sizing fixed / onClick / className none': '4a51e54586c626160ff5a3cd82094205729e81c1f69a072a8a2b690e2041e398',
  'CFE matrix: orange / sizing fixed / onClick / className extra': 'a70968fdcfd00133f280c66d2399559d3ed3b9182fb4639c17b4112dad37c6d4',
  'CFE matrix: orange / sizing fill / no onClick / className none': 'f1d8bd792981f2ce1d919601a2f2e1cb92685550f5be70c6380d2c5413decbda',
  'CFE matrix: orange / sizing fill / no onClick / className extra': '75300e45006ae85d23e95e6d972e3dbb50d3539763045c84207d181b38e71aec',
  'CFE matrix: orange / sizing fill / onClick / className none': 'a7c8f006c8fcd3f4f90d81b362e5bb516a411b85a4a560bd383d0e16d2ce1a96',
  'CFE matrix: orange / sizing fill / onClick / className extra': '1f242095625c1732f416eaf4c0e738e6aea4fbd4a6565bee91ecd4114dc1011e',
  'CFE matrix: green / sizing omitted / no onClick / className none': '805c1cc76bdc4eef06f7bccc00579abd108cebd69597b89a89814b7ceb4f2646',
  'CFE matrix: green / sizing omitted / no onClick / className extra': 'f41d4329745453d234900ddf1b7ea6282d1f61f4123acfcfe6af9d48910527bf',
  'CFE matrix: green / sizing omitted / onClick / className none': '92ceebe03fed6e85447ef7858d5bac1eac89d5cebcd048fc47a092bb809bd6b4',
  'CFE matrix: green / sizing omitted / onClick / className extra': '6b45913fd92ff8811e15ef79fa0149f763b291568291bb69ba4bb99963f00a95',
  'CFE matrix: green / sizing fixed / no onClick / className none': '805c1cc76bdc4eef06f7bccc00579abd108cebd69597b89a89814b7ceb4f2646',
  'CFE matrix: green / sizing fixed / no onClick / className extra': 'f41d4329745453d234900ddf1b7ea6282d1f61f4123acfcfe6af9d48910527bf',
  'CFE matrix: green / sizing fixed / onClick / className none': '92ceebe03fed6e85447ef7858d5bac1eac89d5cebcd048fc47a092bb809bd6b4',
  'CFE matrix: green / sizing fixed / onClick / className extra': '6b45913fd92ff8811e15ef79fa0149f763b291568291bb69ba4bb99963f00a95',
  'CFE matrix: green / sizing fill / no onClick / className none': 'a67d5e47e6f4257484346a66b7297b4e38a075f75f887da9f3d7b27baead3511',
  'CFE matrix: green / sizing fill / no onClick / className extra': '98cf9531e2b54907be0aca9b33cf016c32e362b4b7ba4c4f4d6bb528e6d120f5',
  'CFE matrix: green / sizing fill / onClick / className none': 'e0859e5e5230d166197850b3ec388eb7e6b7f914dc948c9051041d78d0dfa8f6',
  'CFE matrix: green / sizing fill / onClick / className extra': '0ac563eba2fc502d204f3650794a9f97d0dabb06c67883e85e7162e0d0d7e687',
  'CFE matrix: purple / sizing omitted / no onClick / className none': 'c33330900fd3a68a7c601118cda68fbb9ae4b70ac296e9c35b1a5aa94adac31f',
  'CFE matrix: purple / sizing omitted / no onClick / className extra': '6b98f7124de4a01e06e335901ec9fe846f786a7fce8c936d4749fa3c3012f919',
  'CFE matrix: purple / sizing omitted / onClick / className none': 'f99cd098d1a79d8553ea9660c514ade4f633a5321fe6818a090853d73ff0b5cf',
  'CFE matrix: purple / sizing omitted / onClick / className extra': '77c12c440f0d4f970917df53344597c074d40de8d007fedba04ac603d302e50b',
  'CFE matrix: purple / sizing fixed / no onClick / className none': 'c33330900fd3a68a7c601118cda68fbb9ae4b70ac296e9c35b1a5aa94adac31f',
  'CFE matrix: purple / sizing fixed / no onClick / className extra': '6b98f7124de4a01e06e335901ec9fe846f786a7fce8c936d4749fa3c3012f919',
  'CFE matrix: purple / sizing fixed / onClick / className none': 'f99cd098d1a79d8553ea9660c514ade4f633a5321fe6818a090853d73ff0b5cf',
  'CFE matrix: purple / sizing fixed / onClick / className extra': '77c12c440f0d4f970917df53344597c074d40de8d007fedba04ac603d302e50b',
  'CFE matrix: purple / sizing fill / no onClick / className none': '9477487214022c12bb6fae87016977f062b9819e778af9ac3f84ddebd61f2694',
  'CFE matrix: purple / sizing fill / no onClick / className extra': 'd82f2ba79a2eaf247f78b8fe0bc499f74cc29fb8c2d69a17e67ac90851f3a190',
  'CFE matrix: purple / sizing fill / onClick / className none': '98a5d3721922f5d96bf43b21b942cc55b1e1b724b6ae1c450129464f1cb2a64a',
  'CFE matrix: purple / sizing fill / onClick / className extra': '6b17d64b626f5661f0a7c173b40ca590bf47125de07c4ff660df24999fadce38',
  'CFE matrix: outline / sizing omitted / no onClick / className none': '2c4e8762d8be8891b0450e5205b948ff8c218547bf960f240f73ce72b38288b2',
  'CFE matrix: outline / sizing omitted / no onClick / className extra': '597a5faadb3a124dcb8fc85dadedcca731bc271bec964b693a16c19f8b6acab8',
  'CFE matrix: outline / sizing omitted / onClick / className none': 'f22970111920c73b31607745764364f43d34cc4add8c54622c85a60e2680d4b2',
  'CFE matrix: outline / sizing omitted / onClick / className extra': '72962b92cae5676e73e97abfc76b8a5f59da77fc435a3ad4b5d358daa167bd65',
  'CFE matrix: outline / sizing fixed / no onClick / className none': '2c4e8762d8be8891b0450e5205b948ff8c218547bf960f240f73ce72b38288b2',
  'CFE matrix: outline / sizing fixed / no onClick / className extra': '597a5faadb3a124dcb8fc85dadedcca731bc271bec964b693a16c19f8b6acab8',
  'CFE matrix: outline / sizing fixed / onClick / className none': 'f22970111920c73b31607745764364f43d34cc4add8c54622c85a60e2680d4b2',
  'CFE matrix: outline / sizing fixed / onClick / className extra': '72962b92cae5676e73e97abfc76b8a5f59da77fc435a3ad4b5d358daa167bd65',
  'CFE matrix: outline / sizing fill / no onClick / className none': '92e3b68b9d80f286a7c93d8bd37368111f952d29af72c0d1cc514979ff62f6d9',
  'CFE matrix: outline / sizing fill / no onClick / className extra': '652904ebef40754e20b6dce3ffd2e1160f74678f352234efbade2da9f1d3abd3',
  'CFE matrix: outline / sizing fill / onClick / className none': 'd403074e14008fcb887ff91105c36e194ffdb043cc3c41f7be05efb5532934fc',
  'CFE matrix: outline / sizing fill / onClick / className extra': 'cd76b70ee9b39241656713f1ba743af97ba0e01d456c106c1f30b71779b0c520',
  'CFE showcase: blue Transfer': '09f11bf9874e7fa391db2fe6bea1b54281bb6e2fa6351a73d317672a01af80f8',
  'CFE showcase: orange Bills': '036de7f9a5e0fd65056e97863e5c8c218eab87c0e592f6361442aa99c39467ec',
  'CFE showcase: green Budget': '451942d37fe5695c69c0773dbf993ec5ca34ab216a7974299aaeea02642f4dcb',
  'CFE showcase: purple Insights': '06706640540b39148f1a42092288e7725debdf828ceee2be1e589d74e4bbb9a4',
  'CFE showcase: outline Transfer': '7f67a900d312d6c74e952243e234b9b57ccbe68871d358d507b90978443bb485',
  'CFE showcase: fill blue Transfer': '202a8224a5630edf7965fef51f755d94424d8d3796aee3bbe0508b56f048d998',
  'CFE showcase: fill orange Bills': '286a26e8445c12840d0b540a814a79b522a75d9a9ae64a2a3139c3e0f1e439fa',
  'CFE showcase: fill green Budget': '143450a75b689b28c9595ef96f32fc027df2603ef90194658045fd707420a45f',
  'CFE mvp: Buy and sell stocks': '26d34ea882014dfd3f4df494d60c7fe0e22dcf4bffcc0d5915377f70e88c4c8d',
  'CFE mvp: Track Spending': '459532d8912578e721e68de242dbf8d1a0db062f024ef481293a6f57b26a9e16',
  'CFE mvp: Smart Insights': '99e0d3500b59352edc24f97f809786effb63cfdd060f5d7ca937b3b976f79843',
}

const VARIANTS = ['blue', 'orange', 'green', 'purple', 'outline'] as const
const SIZING = [undefined, 'fixed', 'fill'] as const
const tp = { icon: <span />, title: 'Learn investing' }
const cases: [string, ReactElement][] = []
const add = (k: string, el: ReactElement) => cases.push([k, el])

add('CFE test: default', <CardFeaturesAndEducation {...tp} />)
for (const v of VARIANTS) for (const s of SIZING) for (const click of [false, true]) for (const cn of [undefined, 'extra'])
  add(`CFE matrix: ${v} / sizing ${s ?? 'omitted'} / ${click ? 'onClick' : 'no onClick'} / className ${cn ?? 'none'}`,
    <CardFeaturesAndEducation {...tp} variant={v} sizing={s} onClick={click ? noop : undefined} className={cn} />)
const SC: [CardFeaturesVariant, string, 'icon_transfer' | 'icon_bills' | 'icon_budget' | 'icon_aiinsights'][] = [
  ['blue', 'Transfer', 'icon_transfer'], ['orange', 'Bills', 'icon_bills'], ['green', 'Budget', 'icon_budget'],
  ['purple', 'Insights', 'icon_aiinsights'], ['outline', 'Transfer', 'icon_transfer'],
]
for (const [v, t, i] of SC) add(`CFE showcase: ${v} ${t}`, <CardFeaturesAndEducation variant={v} icon={<Icon name={i} size="l" />} title={t} />)
for (const [v, t, i] of SC.slice(0, 3)) add(`CFE showcase: fill ${v} ${t}`, <CardFeaturesAndEducation sizing="fill" variant={v} icon={<Icon name={i} size="l" />} title={t} />)
// the MVP's Home tiles (HomepageFiat.tsx, FEATURE_CARDS)
for (const [v, t, i] of [['orange', 'Buy and sell stocks', 'icon_stocks'], ['green', 'Track Spending', 'icon_track_spending'], ['purple', 'Smart Insights', 'icon_aiinsights']] as const)
  add(`CFE mvp: ${t}`, <CardFeaturesAndEducation sizing="fill" variant={v} title={t} icon={<Icon name={i} size="m" />} />)

const css = () => readComponentCss('src/components/Card/CardFeaturesAndEducation.css')
const ACCENTS: CardFeaturesAccent[] = ['cyan', 'orange', 'red']
const FILLS: CardFeaturesVariant[] = ['blue', 'orange', 'green', 'purple']
const root = (c: HTMLElement) => c.firstChild as HTMLElement

describe('CardFeaturesAndEducation: v2.15.0 markup pins (72)', () => {
  it('has exactly the 72 pinned cases', () => {
    expect(cases).toHaveLength(72)
    expect(Object.keys(V2150)).toHaveLength(72)
    expect(cases.map(c => c[0])).toEqual(Object.keys(V2150))
  })

  it.each(cases)('%s is byte-identical to v2.15.0', (key, el) => {
    expect(sha(renderToStaticMarkup(el))).toBe(V2150[key])
  })
})

describe('CardFeaturesAndEducation: kicker and accent (Gate 108)', () => {
  it('renders the kicker inside the title span before the title', () => {
    const { container } = render(<CardFeaturesAndEducation {...tp} variant="outline" kicker="Daily wisdom" title="Inflation?" />)
    const title = container.querySelector('.mn-card-features__title') as HTMLElement
    const kicker = title.querySelector('.mn-card-features__kicker') as HTMLElement
    expect(kicker).toHaveTextContent('Daily wisdom')
    expect(kicker.nodeName).toBe('SPAN')
    expect(title.firstElementChild).toBe(kicker)
    expect(title.lastChild?.textContent).toBe('Inflation?')
  })

  it('keeps a space between kicker and title in the name', () => {
    const { container } = render(<CardFeaturesAndEducation {...tp} variant="outline" kicker="Daily wisdom" title="Inflation?" onClick={noop} />)
    expect(container.querySelector('.mn-card-features__title')?.textContent).toBe('Daily wisdom Inflation?')
    expect(root(container).textContent).toBe('Daily wisdom Inflation?')
  })

  it('renders no kicker span without a kicker', () => {
    const { container } = render(<CardFeaturesAndEducation {...tp} variant="outline" />)
    expect(container.querySelector('.mn-card-features__kicker')).toBeNull()
  })

  it('renders no kicker span for an empty string', () => {
    const { container } = render(<CardFeaturesAndEducation {...tp} variant="outline" kicker="" />)
    expect(container.querySelector('.mn-card-features__kicker')).toBeNull()
    expect(container.querySelector('.mn-card-features__title')?.textContent).toBe('Learn investing')
  })

  it.each(VARIANTS)('renders the kicker on the %s variant', variant => {
    const { container } = render(<CardFeaturesAndEducation {...tp} variant={variant} kicker="Quiz" />)
    expect(container.querySelector('.mn-card-features__title .mn-card-features__kicker')).toHaveTextContent('Quiz')
  })

  it('kicker takes the title colour (no colour of its own) and is block', () => {
    const rules = css()
    // No base rule, and no fill-variant rule, gives the kicker a colour: it inherits the title's.
    expect(declaration(rules, '.mn-card-features__kicker', 'color')).toBeUndefined()
    for (const v of FILLS) {
      for (const r of rules) {
        if (r.selectors.some(s => s.includes(`.mn-card-features--${v}`) && s.endsWith('__kicker'))) {
          throw new Error(`a fill variant colours the kicker: ${r.selectors.join(', ')}`)
        }
      }
    }
    expect(declaration(rules, '.mn-card-features--blue .mn-card-features__title', 'color')).toBe('var(--mapped-text-on-color-heading)')
  })

  it.each(ACCENTS)('accent %s adds its class on outline', accent => {
    const { container } = render(<CardFeaturesAndEducation {...tp} variant="outline" accent={accent} kicker="Quiz" />)
    expect(root(container)).toHaveClass(`mn-card-features--accent-${accent}`)
  })

  it.each(FILLS)('accent is ignored on %s', variant => {
    const withAccent = renderToStaticMarkup(<CardFeaturesAndEducation {...tp} variant={variant} accent="cyan" />)
    const without = renderToStaticMarkup(<CardFeaturesAndEducation {...tp} variant={variant} />)
    expect(withAccent).toBe(without)
    expect(withAccent).not.toContain('accent')
  })

  it('accent without a kicker still adds the class on outline', () => {
    const { container } = render(<CardFeaturesAndEducation {...tp} variant="outline" accent="orange" />)
    expect(root(container)).toHaveClass('mn-card-features--accent-orange')
    expect(container.querySelector('.mn-card-features__kicker')).toBeNull()
  })

  const TOKENS: [CardFeaturesAccent, string, string][] = [
    ['cyan', '--brand-cyan-600', '--brand-cyan-400'],
    ['orange', '--brand-orange-500', '--brand-orange-400'],
    ['red', '--brand-red-500', '--brand-red-400'],
  ]
  it.each(TOKENS)('accent %s colours the kicker and the glyph', (accent, kicker, glyph) => {
    const rules = css()
    expect(declaration(rules, `.mn-card-features--accent-${accent} .mn-card-features__kicker`, 'color')).toBe(`var(${kicker})`)
    // Three classes: it must outrank the outline's own two-class icon rule.
    const sel = `.mn-card-features--outline.mn-card-features--accent-${accent} .mn-card-features__icon`
    expect(declaration(rules, sel, 'color')).toBe(`var(${glyph})`)
    expect(declaration(rules, '.mn-card-features--outline .mn-card-features__icon', 'color')).toBe('var(--mapped-icon-default-default)')
  })

  it('outline top-aligns its content (decision 52)', () => {
    const rules = css()
    expect(declaration(rules, '.mn-card-features--outline', 'justify-content')).toBe('flex-start')
    expect(declaration(rules, '.mn-card-features--outline', 'height')).toBe('120px')
    // The base rule still centres; decision 52 is this one variant's rule.
    expect(declaration(rules, '.mn-card-features', 'justify-content')).toBe('center')
  })

  it('no other variant sets a justify-content of its own', () => {
    const owners = css()
      .filter(r => r.decls.has('justify-content'))
      .flatMap(r => r.selectors)
      .filter(s => s.includes('mn-card-features') && !s.includes('__'))
    expect(owners.sort()).toEqual(['.mn-card-features', '.mn-card-features--outline'])
  })

  it('kicker display is block', () => {
    expect(declaration(css(), '.mn-card-features__kicker', 'display')).toBe('block')
  })

  it('omitting both props equals the plain markup on every variant', () => {
    for (const v of VARIANTS) {
      const plain = renderToStaticMarkup(<CardFeaturesAndEducation {...tp} variant={v} />)
      const explicit = renderToStaticMarkup(<CardFeaturesAndEducation {...tp} variant={v} kicker={undefined} accent={undefined} />)
      expect(explicit).toBe(plain)
    }
  })

  it('has no axe violations with a kicker', async () => {
    const { container } = render(
      <CardFeaturesAndEducation {...tp} variant="outline" kicker="Daily wisdom" title="Inflation?" accent="cyan" onClick={noop} />,
    )
    expect(await axe(container)).toHaveNoViolations()
  })
})

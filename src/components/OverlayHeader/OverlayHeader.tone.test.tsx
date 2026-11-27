import { describe, it, expect } from 'vitest'
import { cloneElement } from 'react'
import { render } from '@testing-library/react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createHash } from 'node:crypto'
import { axe } from 'jest-axe'
import { OverlayHeader } from './OverlayHeader'
import { Icon } from '../Icon'
import { overlayHeaderCases } from '../../test/gate115Cases'
import { readComponentCss, declaration } from '../../test/componentCss'
import { readGlobals, environment, resolveToken, relativeLuminance } from '../../test/tokenCss'

/* Gate 115 (v2.18.0, G91) — OverlayHeader `tone`.

   R115-T2: an omitted `tone` renders byte-identically to v2.17.0. The pins
   below are the sha256 of `renderToStaticMarkup` for every case in
   `gate115Cases.tsx`, minted on the v2.17.0 tree before the first edit (they
   also equal the same cases rendered from v2.17.0's dist). Compared against
   the pins, never `undefined` against omitted. */

const PINS: Record<string, string> = {
  'title=none tl=0 lead=0 trail=0 back=0 close=0': 'ac72a020b2b18358f9d56f420ebbc2cf061a72646712f5bbc6d16f6f03b81dc9',
  'title=none tl=0 lead=0 trail=0 back=0 close=1': 'c664bc7c3857bca45d4d6124b510ce18acc02f65c7ecaf583d3de4dadf2c65c1',
  'title=none tl=0 lead=0 trail=0 back=1 close=0': 'e0106a6cb1919c1e84b233b709a1a2b3aef39c52836310a5e9b91cfc5360bc1d',
  'title=none tl=0 lead=0 trail=0 back=1 close=1': '5515e3851afcc788951b97d759bdcd9648fbf9f516f6dca8a10123c42f300a94',
  'title=none tl=0 lead=0 trail=1 back=0 close=0': '27aec42fe0a75ca603fb2e2e43fdffbb83f6de9498040072fd2b10c9b3f4cf6c',
  'title=none tl=0 lead=0 trail=1 back=0 close=1': '8059b8aed0211868bf8bd5f95aa806f2f7fdb9f2978775816af3ab29e3830b3c',
  'title=none tl=0 lead=0 trail=1 back=1 close=0': '09f890577c57789da62525d14a2698c3ee102f65cc008ae7a809cb86f19ed687',
  'title=none tl=0 lead=0 trail=1 back=1 close=1': '28e2207e5e5a29e2f5f210a889f61db4e9194a08c0eb4fd51352a246fd81afe6',
  'title=none tl=0 lead=1 trail=0 back=0 close=0': '38e31f435ce997cb643b1fac54a72082b39c51278831cd47980a989753bc9a96',
  'title=none tl=0 lead=1 trail=0 back=0 close=1': '439e2232d5768d8f1fca19dd2f249bd92891a44608b04f054cd61668af631d31',
  'title=none tl=0 lead=1 trail=0 back=1 close=0': '204ff084e162fbd90b3d09b396a01b06d5d034915d913ccfa186ea2c1600bd09',
  'title=none tl=0 lead=1 trail=0 back=1 close=1': '324393cf8bb4fd5cfe66e7a325165670c9ef5c73440003d333cf90fd5c5c7a1c',
  'title=none tl=0 lead=1 trail=1 back=0 close=0': '2d5e0a9b30c58d838728550b3379ef5b4557b6219653fdb39dd8110b4f95b582',
  'title=none tl=0 lead=1 trail=1 back=0 close=1': '4ea7ce27b021966fd069ad8264ee077141fa4d0f7b6613182aa20fae598fef2f',
  'title=none tl=0 lead=1 trail=1 back=1 close=0': 'c8cbfe91ec40700677594f2cb8fa114802a74bb8818786343c1e560d1dd275fb',
  'title=none tl=0 lead=1 trail=1 back=1 close=1': 'f1eaa32079c30446e2aa8405ba8065b70f7022ca8c77fdf592e7547a3a26936e',
  'title=none tl=1 lead=0 trail=0 back=0 close=0': '1f224ff04882c17d242b2c41c6b1c253050e2dcaff95deeb8ed3385d6227091b',
  'title=none tl=1 lead=0 trail=0 back=0 close=1': '71afa57038b92150ebbdecbe365d891f85e80a0b8d1f47857ce3754abf587954',
  'title=none tl=1 lead=0 trail=0 back=1 close=0': 'b4c7e5eac39073caa1999b76ab348163c319ec7d67f740cb770c4dad2f41f566',
  'title=none tl=1 lead=0 trail=0 back=1 close=1': 'aeb3a11628fb8355b374f7e8b1706babf69cf06604b2ab40bdeeffa5ff8d44c5',
  'title=none tl=1 lead=0 trail=1 back=0 close=0': '18e74f133a11119c6dd10d693233006c3bda191c882fae40ab5bc6983e12dad4',
  'title=none tl=1 lead=0 trail=1 back=0 close=1': 'a7f5de493d5d35165dbc27ef9438763b46166e116fc7a4a0556f407bb94a3b33',
  'title=none tl=1 lead=0 trail=1 back=1 close=0': 'ca1280519e7a02a26e6e37d451606d984e6a9a737d720be1e7ee576fb88e5ac9',
  'title=none tl=1 lead=0 trail=1 back=1 close=1': 'f14cccb4a30795f89a200cdbcdc00fd4d92c9e4c22bee2f631f01d3b73702669',
  'title=none tl=1 lead=1 trail=0 back=0 close=0': '2338a30e446d32fe522234622939478b7f437b5bae081487de87a91046d25a86',
  'title=none tl=1 lead=1 trail=0 back=0 close=1': '1b01662a82ce1bb794895ad544760bcd72de979891ba8d2138a5dcac2b43c3e6',
  'title=none tl=1 lead=1 trail=0 back=1 close=0': '2b36cf742925a47bef872ac688be07a86a44747f09c37a34a72ffef65f1644bc',
  'title=none tl=1 lead=1 trail=0 back=1 close=1': '1ef5812094d08ae116cf21b821b77b5739fdb4b3e7c9fa08c5a890520d071b0b',
  'title=none tl=1 lead=1 trail=1 back=0 close=0': 'b9f9a8d42824ed49177945cada76ea8427f903de10a1a015b72c56962aca8ef1',
  'title=none tl=1 lead=1 trail=1 back=0 close=1': '48134fe17b1cfac99daf1a487f7a4d666b3f258bb07f6512a3177e6a4ecbc8d6',
  'title=none tl=1 lead=1 trail=1 back=1 close=0': 'e32307548c9b52128bc18f70130072d94db7df6bcc5aec2fd0a3b40841103f11',
  'title=none tl=1 lead=1 trail=1 back=1 close=1': '6ff611e34eab62149f9200dc86364adb698136b7db8d47decf672fbb1f28620c',
  'title=short tl=0 lead=0 trail=0 back=0 close=0': 'f5cae540269d8349b5ddcdbc8c557a56eb69b73f4a7a66ac132585a503d2d962',
  'title=short tl=0 lead=0 trail=0 back=0 close=1': 'bb09492abb469cbbec91f90f10eb0181edad613cb304148471b35ff19f4a7d9b',
  'title=short tl=0 lead=0 trail=0 back=1 close=0': '3760a8665772f45cf754f9f874bb7f94660caba1931bef30efb47b3f0dc5b929',
  'title=short tl=0 lead=0 trail=0 back=1 close=1': '09d941f58e84bbbceea2f97f11d0a483440cb11c0e5aaca60db8dd56627a40da',
  'title=short tl=0 lead=0 trail=1 back=0 close=0': '417493569f941b412fdcab3ac64ec8e3bd9180659daa645b2962d2fca78fcf3b',
  'title=short tl=0 lead=0 trail=1 back=0 close=1': '833fdddbbc831a90916117f04048617a4f0d744b7dcd1476b51d5a098a409c42',
  'title=short tl=0 lead=0 trail=1 back=1 close=0': '510e19b317ae4f4f152b9d6ce51decbff8172ffb38166164ea4cdb15c72e890a',
  'title=short tl=0 lead=0 trail=1 back=1 close=1': '7e0fcdff2ed6b66727011b49436a456e01b037eb9f22d496e421e7f2105eae14',
  'title=short tl=0 lead=1 trail=0 back=0 close=0': 'b344a1d4fe2dcd1600b50ecdc307b6da441c33ae08ec261c7f954c42e75f5d0c',
  'title=short tl=0 lead=1 trail=0 back=0 close=1': '1579888b0dd7cee8d76c61209ffada5d530ce138b413b345a50c7981e8b1673e',
  'title=short tl=0 lead=1 trail=0 back=1 close=0': '4b18fc63d7110762bba8a7ae6b2cbca477f206fc0a7486392d9ad68d854be4eb',
  'title=short tl=0 lead=1 trail=0 back=1 close=1': '4c40edc58482fe28b75b6eafab784a8cbecb7878a19586e19485362b12485c15',
  'title=short tl=0 lead=1 trail=1 back=0 close=0': '5ee58e0f14d915a62746d8960ee0f99facb46c2fa278d26c561539a63506ad5a',
  'title=short tl=0 lead=1 trail=1 back=0 close=1': '2fa02dfaa463c57edc448174ff97bb70543bec5e366337c6dc777394655fdde5',
  'title=short tl=0 lead=1 trail=1 back=1 close=0': 'c65f8292c812dd4617834899d3906c4e06b05f34d3fe88c022d6ed7dd49c8056',
  'title=short tl=0 lead=1 trail=1 back=1 close=1': 'c24b438531a398876ae986247769e96150291922fdba922b80ddba81fa1991aa',
  'title=short tl=1 lead=0 trail=0 back=0 close=0': '6eb73ecbf3f7ecc0cbb2d5a884dc750b9498f54509ce38173b50d17f66ab9ec4',
  'title=short tl=1 lead=0 trail=0 back=0 close=1': '8925d3fc86542400b2e6cea7b2500a0acfeca59b7604a5fa49b0b231c97c09e3',
  'title=short tl=1 lead=0 trail=0 back=1 close=0': 'e86839b1f04bd590fa02b4ebb50782a009fb52c9aac98de01bd76b1ff6eb6d51',
  'title=short tl=1 lead=0 trail=0 back=1 close=1': '23290b6a23ea6b8ef93593f22bee0939d919425b2b2049d2cc58849ce8a415e5',
  'title=short tl=1 lead=0 trail=1 back=0 close=0': '6dc8ae3e5f0e33aa605582006c76f48a185bb987e97d94b335693d8b2886e57c',
  'title=short tl=1 lead=0 trail=1 back=0 close=1': 'e0fae045b8ad35a041b375ba0f84694650077da0241d246d71bfd6b5dfc27657',
  'title=short tl=1 lead=0 trail=1 back=1 close=0': '09f60f87dfe88faa81f308b0ed18c966fa7f01069c0d9e144caa1a7b1a3b87ae',
  'title=short tl=1 lead=0 trail=1 back=1 close=1': '4dd9850a4f088ba85e805a8775061e4f7da80be7f3effc18d4d18498942bc795',
  'title=short tl=1 lead=1 trail=0 back=0 close=0': '353b178fe31b35906491cfbf8c6ef040966b63bef7e4cb57f6dcf814738c5aea',
  'title=short tl=1 lead=1 trail=0 back=0 close=1': '8ac645e7278ce8948b51954d8bcfaded9fd429e91a27c4a34f6a1add1046da9c',
  'title=short tl=1 lead=1 trail=0 back=1 close=0': '58a405cc2c1fbe71ee1055121d6bbed7bd3adbc211a9152714536c69c3933d6c',
  'title=short tl=1 lead=1 trail=0 back=1 close=1': '693ad20fa222bcf75ab0ab99196a8d4f98921904b88ef616e7137c580d6292ae',
  'title=short tl=1 lead=1 trail=1 back=0 close=0': '1baebc89eda018ff789bafa52c66f303458b80bd9241c081f3b2f022a5fc9ce9',
  'title=short tl=1 lead=1 trail=1 back=0 close=1': '1d23061c0cd7759eca5eee6c6fad9dc322f6597ac4a8d482bef310c17595e974',
  'title=short tl=1 lead=1 trail=1 back=1 close=0': '589f9a61760aa0ba5fba8223b29caccbc5bad0dcf2dd2890e15839238c07cce2',
  'title=short tl=1 lead=1 trail=1 back=1 close=1': '049d5c27545bda247e3d8a04dcedd87d18d46e7fe334714a9eb4915697dc05fc',
  'title=long tl=0 lead=0 trail=0 back=0 close=0': 'b460e8e4fa4cbadcc12e0c4be28f98a47177d380a34d724d4c9d9cb8ba83f265',
  'title=long tl=0 lead=0 trail=0 back=0 close=1': '34d70cbf377ccbabcda21df44c9ff6e3221324a487c0c1fff0b3f32de7a35bda',
  'title=long tl=0 lead=0 trail=0 back=1 close=0': '083fdcb5cfb8321356836d34d13427ed10ff089c6cfa2bf1f36c8650490f9504',
  'title=long tl=0 lead=0 trail=0 back=1 close=1': '5ec30c0c924852b96da501d068b7e4f4a2c6e89e27005a18472cae560e325d93',
  'title=long tl=0 lead=0 trail=1 back=0 close=0': '764de92bff7d88ef5588f91b376e4c6384aefab44cf6fafbef10b63551a32b6d',
  'title=long tl=0 lead=0 trail=1 back=0 close=1': 'd80980eb3ab9e821fd99faa1232223efc42d35197c76829c81bcb2411c008b2e',
  'title=long tl=0 lead=0 trail=1 back=1 close=0': '7fd4053983a66a091f730e4c2c1304e154a01e734f30a36d16c9d219fbc01601',
  'title=long tl=0 lead=0 trail=1 back=1 close=1': '81d593003e0e78eb423f67a5a0f4091ff32dae8d4440303e7f4b72b333f7e9fe',
  'title=long tl=0 lead=1 trail=0 back=0 close=0': 'c7b97bab9ed2682fac466b1ec80d9276341f0bfbd0b76bbf6dc141f6031fd5f8',
  'title=long tl=0 lead=1 trail=0 back=0 close=1': 'e99998f4cc537b59ac127d21b075adbc879e9b92ade9d6a1a9287c36930d9106',
  'title=long tl=0 lead=1 trail=0 back=1 close=0': 'd6f75cca2a395f5eb6045d49980d120c3bc704a72995f6df7e6d0bf4fb57d3d9',
  'title=long tl=0 lead=1 trail=0 back=1 close=1': '41addd0a4dac26d2fcb6b1bc0c0e4adb9f9f8b0ceb773f970f6704cb1d27e6ac',
  'title=long tl=0 lead=1 trail=1 back=0 close=0': '3c68469d3bce0b391eb0ec3fc53f0b34ed945e7f2617b417dd4db4d272ace1ab',
  'title=long tl=0 lead=1 trail=1 back=0 close=1': '73bee59886929b81fec6567ec6b019e7269ff270856df963fedf51c7edc6fd22',
  'title=long tl=0 lead=1 trail=1 back=1 close=0': '126d9615ce2197db96de0cb542346db8d0394e7d08292a1d21e37a1041dec527',
  'title=long tl=0 lead=1 trail=1 back=1 close=1': '45b95141a22240adac490a019a46004a34d643f5868b9b3b4176e3e653d6ac83',
  'title=long tl=1 lead=0 trail=0 back=0 close=0': '787cbe2dbed2f66ba7b2b62bcd6a8375e579e29a8e9d52d2ab8ba36ae06e7df1',
  'title=long tl=1 lead=0 trail=0 back=0 close=1': '55b9f87d1d19861cad4c24adeae6a95ddd5812f8fd861702957ea3b10679e0c0',
  'title=long tl=1 lead=0 trail=0 back=1 close=0': '1cd073d430b0b575257aab9436d8f8fbb9d2647e74deaf6360b772951a60d93f',
  'title=long tl=1 lead=0 trail=0 back=1 close=1': '4136ac0508b68ed58f5d1f864255e81f7157089bf851ad17729dc45f45c44bfa',
  'title=long tl=1 lead=0 trail=1 back=0 close=0': 'c0b4e4efd0f679a53f6c119e72f1b1e1af2808992af8adca919c14e3ccdf6acf',
  'title=long tl=1 lead=0 trail=1 back=0 close=1': '3baf0f659615a5ed520f16197d28de36d969227f0c70bd2ead7488cb39a90937',
  'title=long tl=1 lead=0 trail=1 back=1 close=0': 'd5dccd6376b612ca497e227185ed2fe768657f75fef964363cf113528cb7a506',
  'title=long tl=1 lead=0 trail=1 back=1 close=1': '3da46f9bbce1963ce2f5fcd608c5d15cfd96209053278beff3dc09171c961e49',
  'title=long tl=1 lead=1 trail=0 back=0 close=0': '4739f5292c8718e93ffd5d190af338b1af1a30d5e4db5fbd8a82630dff044643',
  'title=long tl=1 lead=1 trail=0 back=0 close=1': 'dc6140b51ec85dac7d84cdc65b40ce153e6ada13b255554ae814d2b26f444a8e',
  'title=long tl=1 lead=1 trail=0 back=1 close=0': 'ab10717804d1486750894fc3e09bc72a70d3d5091a3ad9f493b32830cf6f35ab',
  'title=long tl=1 lead=1 trail=0 back=1 close=1': '5d6a1277518d85d08441506278fafb8c9cd0ce912600bbf00bea7f7126082f16',
  'title=long tl=1 lead=1 trail=1 back=0 close=0': 'bc423c353e8a0c124e936f066265c7ca58fa8df58e7bb91d99c46ead40c55ebe',
  'title=long tl=1 lead=1 trail=1 back=0 close=1': '5caf60dd4e788b6586710fb059c387d211b5bd9038f916dbea5ec6ac7b7922ec',
  'title=long tl=1 lead=1 trail=1 back=1 close=0': 'df11e3b09b88380528f74e3f219f467f4ab34df23cfec29a9a4c7b293e51dffb',
  'title=long tl=1 lead=1 trail=1 back=1 close=1': '5f8a0be43d16b4f9e9517d99d7e18278b3ad22ddaddcb46661702b0afdfaca74',
  'labels + id + className': '1e94bdb299a6b89edc4e3f0771b6ac23677bcce4947f695e2ce4d5414c387a5a',
}

const sha = (s: string) => createHash('sha256').update(s).digest('hex')
const CASES = overlayHeaderCases(OverlayHeader as never, Icon as never)
const RULES = readComponentCss('src/components/OverlayHeader/OverlayHeader.css')
const GLOBALS = readGlobals()
const AI = '.mn-overlay-header--ai'
const contrast = (a: string, b: string) => {
  const [x, y] = [relativeLuminance(a)!, relativeLuminance(b)!]
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)
}
const tokenOf = (v: string | undefined) => /^var\((--[\w-]+)\)$/.exec(v ?? '')?.[1]

describe('OverlayHeader tone — omitted renders v2.17.0 (R115-T2)', () => {
  it('pins every case, and every case has a pin', () => {
    expect(CASES.map(c => c.name).sort()).toEqual(Object.keys(PINS).sort())
  })

  it.each(CASES.map(c => [c.name, c.el] as const))('omitted tone: %s', (name, el) => {
    expect(sha(renderToStaticMarkup(el))).toBe(PINS[name])
  })
})

describe('OverlayHeader tone — the prop', () => {
  it("tone='default' renders the v2.17.0 markup for every case", () => {
    for (const c of CASES) {
      const el = cloneElement(c.el, { tone: 'default' })
      expect(sha(renderToStaticMarkup(el)), c.name).toBe(PINS[c.name])
    }
  })

  it("tone='ai' adds the modifier after the base class and changes nothing else", () => {
    for (const c of CASES) {
      const el = cloneElement(c.el, { tone: 'ai' })
      const ai = renderToStaticMarkup(el)
      expect(ai, c.name).toContain('class="mn-overlay-header mn-overlay-header--ai')
      expect(sha(ai.replace('mn-overlay-header mn-overlay-header--ai', 'mn-overlay-header')), c.name).toBe(PINS[c.name])
    }
  })

  it('puts the mark in the centred title group, before the title', () => {
    const { container } = render(
      <OverlayHeader tone="ai" title="Monarch Steward" titleLeading={<Icon name="logo_monarch" size="l" />} onClose={() => {}} />,
    )
    const group = container.querySelector('.mn-overlay-header__title-group')!
    expect(group.children).toHaveLength(2)
    expect(group.lastElementChild!.tagName).toBe('H2')
    expect(group.firstElementChild!.querySelector('svg')).not.toBeNull()
  })

  it('has no axe violations in the ai tone', async () => {
    const { container } = render(
      <OverlayHeader tone="ai" title="Monarch Steward" titleLeading={<Icon name="logo_monarch" size="l" />} onClose={() => {}} />,
    )
    expect(await axe(container)).toHaveNoViolations()
  })
})

describe('OverlayHeader tone — the ai CSS', () => {
  it('paints the Steward gradient: Blue/400 2.404% → Blue/500 28.942% → Violet/500, left to right', () => {
    const bg = (declaration(RULES, AI, 'background') ?? '').replace(/\s+/g, ' ').trim()
    expect(bg).toBe(
      'linear-gradient( 90deg, var(--brand-blue-400) 2.404%, var(--brand-blue-500) 28.942%, var(--brand-violet-500) 100% )',
    )
  })

  it('uses the same stops as InlineMessage tone="ai" (one gradient, two consumers)', () => {
    const im = readComponentCss('src/components/InlineMessage/InlineMessage.css')
    const norm = (v: string | undefined) => (v ?? '').replace(/\s+/g, '')
    expect(norm(declaration(RULES, AI, 'background'))).toBe(norm(declaration(im, '.mn-inline-message--ai', 'background')))
  })

  it('binds the on-colour title, controls and slot colour', () => {
    expect(declaration(RULES, `${AI} .mn-overlay-header__title`, 'color')).toBe('var(--mapped-text-on-color-heading)')
    expect(declaration(RULES, `${AI} .mn-overlay-header__control`, 'color')).toBe('var(--mapped-icon-primary-on-color)')
    expect(declaration(RULES, AI, 'color')).toBe('var(--mapped-icon-primary-on-color)')
  })

  it('sets the drawn 8px mark-to-title gap', () => {
    expect(declaration(RULES, `${AI} .mn-overlay-header__title-group`, 'gap')).toBe('var(--brand-scale-200)')
  })

  it('swaps the focus ring to the on-colour border', () => {
    expect(declaration(RULES, `${AI} .mn-overlay-header__control:focus-visible`, 'outline-color')).toBe(
      'var(--mapped-border-on-color)',
    )
  })

  it('leaves centring alone: no ai rule touches the grid, the tracks or the padding (Decision 74 = AB)', () => {
    // An allow-list, not a deny-list: every ai rule, in source order, with every
    // property it declares and any at-rule around it. A longhand (padding-left),
    // a new rule, a second rule for one selector or an at-rule all change it.
    const ai = RULES.filter(r => r.selectors.some(s => s.includes('--ai'))).map(r =>
      [...r.context, r.selectors.join(', '), [...r.decls.keys()].sort().join(' ')].join(' | '),
    )
    expect(ai).toEqual([
      `${AI} | background color`,
      `${AI} .mn-overlay-header__title-group | gap`,
      `${AI} .mn-overlay-header__title | color`,
      `${AI} .mn-overlay-header__control | color`,
      `${AI} .mn-overlay-header__control:focus-visible | outline-color`,
    ])
  })

  it('binds on-colour tokens that are the same colour in both themes', () => {
    const light = environment(GLOBALS, 'light')
    const dark = environment(GLOBALS, 'dark')
    for (const sel of [`${AI} .mn-overlay-header__title`, `${AI} .mn-overlay-header__control`]) {
      const t = tokenOf(declaration(RULES, sel, 'color'))!
      expect(resolveToken(t, dark)).toBe(resolveToken(t, light))
    }
  })

  it('keeps the close glyph and its focus ring at 3:1 on the Violet/500 end, in both themes', () => {
    for (const theme of ['light', 'dark'] as const) {
      const env = environment(GLOBALS, theme)
      const violet = resolveToken('--brand-violet-500', env)
      expect(contrast(resolveToken('--mapped-icon-primary-on-color', env), violet)).toBeGreaterThanOrEqual(3)
      expect(contrast(resolveToken('--mapped-border-on-color', env), violet)).toBeGreaterThanOrEqual(3)
    }
  })
})

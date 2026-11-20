// Gate 110 — ProgressBar `variant`. Part 1 of 2: the v2.16.0 MARKUP PINS (R110-1).
// Taken from the untouched v2.16.0 tree BEFORE the first source edit (sha256 of
// renderToStaticMarkup). Every case omits `variant`, so each must still hash
// identically: the default render is byte-identical to v2.16.0.
import { describe, it, expect } from 'vitest'
import { createHash } from 'node:crypto'
import type { ReactElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { render } from '@testing-library/react'
import { axe } from 'jest-axe'
import { ProgressBar } from './ProgressBar'
import { CardGoals } from '../Card/CardGoals'
import { readComponentCss, declaration } from '../../test/componentCss'
import { environment, readGlobals, relativeLuminance, resolveValue } from '../../test/tokenCss'

const noop = () => {}
const sha = (s: string) => createHash('sha256').update(s).digest('hex')

const cases: [string, ReactElement][] = []
const add = (k: string, el: ReactElement) => cases.push([k, el])

const READOUTS: [string, { current?: string; total?: string }][] = [
  ['none', {}], ['current+total', { current: '4', total: '6' }], ['current only', { current: '4' }], ['total only', { total: '6' }],
]
for (const size of ['s', 'm'] as const)
  for (const showLabels of [undefined, false])
    for (const pl of [undefined, 'Level 3'])
      for (const [rn, ro] of READOUTS)
        for (const aria of [undefined, 'Level progress'])
          for (const cn of [undefined, 'extra'])
            add(`PB matrix: ${size} / showLabels ${showLabels ?? 'omitted'} / pctLabel ${pl ?? 'none'} / readout ${rn} / aria ${aria ? 'yes' : 'no'} / className ${cn ?? 'none'}`,
              <ProgressBar value={60} size={size} showLabels={showLabels} percentageLabel={pl} {...ro} ariaLabel={aria} className={cn} />)

for (const val of [0, 33.5, 66.67, 100, -5, 150])
  for (const size of ['s', 'm'] as const)
    for (const aria of [undefined, 'Level progress'])
      add(`PB value ${val} / ${size} / aria ${aria ? 'yes' : 'no'}`, <ProgressBar value={val} size={size} current="4" total="6" ariaLabel={aria} />)
add('PB id', <ProgressBar value={60} id="bar-1" ariaLabel="x" />)

for (const size of ['s', 'm'] as const) {
  add(`PB showcase percent: ${size}`, <ProgressBar size={size} value={45} ariaLabel="Progress 45%" />)
  add(`PB showcase stepper: ${size}`, <ProgressBar size={size} value={25} current="1" total="4" ariaLabel="Step 1 of 4" />)
}

// the MVP's render (GoalDetailScreen.tsx:383)
add('PB mvp: goal detail 56%', <ProgressBar size="m" value={56} current="RM 5,040.00" total="RM 9,000.00" ariaLabel="Bali progress" />)
add('PB mvp: goal detail 0%', <ProgressBar size="m" value={0} current="RM 0.00" total="RM 9,000.00" ariaLabel="Bali progress" />)

// CardGoals renders ProgressBar internally (the MVP's PlansTab uses it)
for (const pct of [0, 60, 100])
  for (const image of [false, true])
    for (const click of [false, true])
      for (const cn of [undefined, 'extra'])
        add(`CardGoals: ${pct}% / image ${image} / ${click ? 'onClick' : 'no onClick'} / className ${cn ?? 'none'}`,
          <CardGoals title="Bali Trip" percentage={pct} current="RM 5,040.00" total="RM 9,000.00" image={image ? <img src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" alt="" /> : undefined} onClick={click ? noop : undefined} className={cn} />)

const V2160: Record<string, string> = {
  "PB matrix: s / showLabels omitted / pctLabel none / readout none / aria no / className none": 'fbc0654766a330b57723826e5bca3f120c23d3f248f5725307e9a78a412acae4',
  "PB matrix: s / showLabels omitted / pctLabel none / readout none / aria no / className extra": '11df55883414d815f2df17c54ceddd84ff06890a1f5b3b8e10cd940a422cc834',
  "PB matrix: s / showLabels omitted / pctLabel none / readout none / aria yes / className none": '81d4e171ba2aee272e5612127919d3832f97187469bac7b66b183974dcc0f58d',
  "PB matrix: s / showLabels omitted / pctLabel none / readout none / aria yes / className extra": 'bdd1b7a9f096e5d32572efaa0937a906969d0ca7a7ff88681a5e1cc69adc2aa2',
  "PB matrix: s / showLabels omitted / pctLabel none / readout current+total / aria no / className none": 'fcee4ea3eb4105851e77032c2df93efc856b4784baa5d5c5b5cf5cc1b064c714',
  "PB matrix: s / showLabels omitted / pctLabel none / readout current+total / aria no / className extra": 'e6fb103a9b1d329b13397339e9343ff74d5a44f212033f613086cd4edda644d7',
  "PB matrix: s / showLabels omitted / pctLabel none / readout current+total / aria yes / className none": '2560acf57685bb49f473791aedd9f5c8583543632bf270972799db7a46b09984',
  "PB matrix: s / showLabels omitted / pctLabel none / readout current+total / aria yes / className extra": '1f193f4af1d4f975756527d38d1b83bfdba788c3feec87f423a3ff9d4dab189d',
  "PB matrix: s / showLabels omitted / pctLabel none / readout current only / aria no / className none": '465725c13485cac77179d6f52ff37063e798120fba5333878501cf4a62a48b85',
  "PB matrix: s / showLabels omitted / pctLabel none / readout current only / aria no / className extra": 'e0e1ca6393eb7bba95828284a36b7e8ea9b247cdf7f432184d6a43729a2127c2',
  "PB matrix: s / showLabels omitted / pctLabel none / readout current only / aria yes / className none": '35f8c8a3d38dc339e3b62bcca782b29b3f60106cab69d4586ee8979e14f6af10',
  "PB matrix: s / showLabels omitted / pctLabel none / readout current only / aria yes / className extra": '724e708dae188c8312a1a6e3976023f01efdfbe6eac63657c1ede8aabe2df110',
  "PB matrix: s / showLabels omitted / pctLabel none / readout total only / aria no / className none": 'ed1c7daf18211a84a5d0be2d982db848b23bbd410fa0d5b3c820860d81ad1aaa',
  "PB matrix: s / showLabels omitted / pctLabel none / readout total only / aria no / className extra": '6f8f9cb511e59fee327851b3fb6fe3238349dca829b367f4b1769412f47fbfa5',
  "PB matrix: s / showLabels omitted / pctLabel none / readout total only / aria yes / className none": '3bd0a2cd936d29a4a380eb71012feb9965008a8d8ff6f340e21647a1b934cb48',
  "PB matrix: s / showLabels omitted / pctLabel none / readout total only / aria yes / className extra": '1d0edbccc97647c4d711f715ddd9d68598b2f1fb566dec4ca602973fafcdcd62',
  "PB matrix: s / showLabels omitted / pctLabel Level 3 / readout none / aria no / className none": '8739cef790e89f8d5726cab752ceb247945b1e51e4aebfd8c65193b83aab2f30',
  "PB matrix: s / showLabels omitted / pctLabel Level 3 / readout none / aria no / className extra": 'b92b74e37954c52c34d7495a3eda466790eeeae6c00d289e55b01857dd2b8b77',
  "PB matrix: s / showLabels omitted / pctLabel Level 3 / readout none / aria yes / className none": '66ecc90433a41163dcae41e8378120db824d8a7c81b0e905feaf805b15096c74',
  "PB matrix: s / showLabels omitted / pctLabel Level 3 / readout none / aria yes / className extra": '4dcd3cd3d3df9c0ce146ee78d7e494d5fc3468b86c618fcd6302e06e2128566a',
  "PB matrix: s / showLabels omitted / pctLabel Level 3 / readout current+total / aria no / className none": '280b9b55448ef60482ab77ce352d4715cb8c1923cd83b5a0dfff4a3d1e6dd76e',
  "PB matrix: s / showLabels omitted / pctLabel Level 3 / readout current+total / aria no / className extra": 'd0ebbbbced3b2a3fbba3a42c2b3eaddb0db239bc5554c6160184cdbab59a8533',
  "PB matrix: s / showLabels omitted / pctLabel Level 3 / readout current+total / aria yes / className none": '9dd2fbf10c52875e99bc5e326c8d2ddba5cc936b8bbab8285a7e1856a1d88580',
  "PB matrix: s / showLabels omitted / pctLabel Level 3 / readout current+total / aria yes / className extra": '24f6a6b3e3165cff5785729af4449fe69e335b92dd438d6551c346fe61801bed',
  "PB matrix: s / showLabels omitted / pctLabel Level 3 / readout current only / aria no / className none": 'd148e3b0e683201b9224ce577fa5e296beb377a96058dd121beee8d804560112',
  "PB matrix: s / showLabels omitted / pctLabel Level 3 / readout current only / aria no / className extra": 'ec5c314bbd89711e7fba0dadef9b34ab7f623a004bf836b9cd6e8aa57433fa56',
  "PB matrix: s / showLabels omitted / pctLabel Level 3 / readout current only / aria yes / className none": '60dbf30dd4705c2411fee8c2611370ab4103cae9a049354f838fee4aa2430df5',
  "PB matrix: s / showLabels omitted / pctLabel Level 3 / readout current only / aria yes / className extra": '236db642f9b6f0aa31aebc20928f7e84fff7c19768508e6b6afd006097d1e726',
  "PB matrix: s / showLabels omitted / pctLabel Level 3 / readout total only / aria no / className none": '1d8fa3f1a6f75f82ef3f3887448501853796f773bf86db1ce5bcda9368d73332',
  "PB matrix: s / showLabels omitted / pctLabel Level 3 / readout total only / aria no / className extra": '9bbaa292068bb312b1f21e21c03a303f9be6990f04a602bb1be68ba2b1c2221b',
  "PB matrix: s / showLabels omitted / pctLabel Level 3 / readout total only / aria yes / className none": '7c1ade2bb8533718b46d15ae613c2687541cbd6fc641499315c5bafda154bcb4',
  "PB matrix: s / showLabels omitted / pctLabel Level 3 / readout total only / aria yes / className extra": '2cfcf8223c583f99ade85ca03bb5080c81018b6561df692b17b76b38c27c6fc2',
  "PB matrix: s / showLabels false / pctLabel none / readout none / aria no / className none": '3ee0adca067c655a372b6a33f7265aebf1987cff9b60dc2a452746f17064a4b1',
  "PB matrix: s / showLabels false / pctLabel none / readout none / aria no / className extra": '6b27204c17a2839201d10a6c8f902bd7975420474ba88350f14402e90b12b76f',
  "PB matrix: s / showLabels false / pctLabel none / readout none / aria yes / className none": 'df1c82ae8058c24758e6e8f724ecbbab26460659a156699ff43680c96e014d90',
  "PB matrix: s / showLabels false / pctLabel none / readout none / aria yes / className extra": 'c04253e2814f33feb82bad31eedf9aa47a945896c06ff0e0257c9d245c02b105',
  "PB matrix: s / showLabels false / pctLabel none / readout current+total / aria no / className none": 'e3d72cd584b74cbf75fb9d705f0fc6ae640234beec044438f6fce9962588994b',
  "PB matrix: s / showLabels false / pctLabel none / readout current+total / aria no / className extra": 'da8f755be35af020992b93b2efa3a2e3b0e1c4a8efb4e03df3a2fb2bc3b101d7',
  "PB matrix: s / showLabels false / pctLabel none / readout current+total / aria yes / className none": 'df1c82ae8058c24758e6e8f724ecbbab26460659a156699ff43680c96e014d90',
  "PB matrix: s / showLabels false / pctLabel none / readout current+total / aria yes / className extra": 'c04253e2814f33feb82bad31eedf9aa47a945896c06ff0e0257c9d245c02b105',
  "PB matrix: s / showLabels false / pctLabel none / readout current only / aria no / className none": '59356de5747991c11603b44089e59de22e7813d68e8d1e010ed8bfe50b95095e',
  "PB matrix: s / showLabels false / pctLabel none / readout current only / aria no / className extra": '28087518034b5be7c1de4cdb5e6c298c29ebe7cdf103d5fca1d86fcc9975cef3',
  "PB matrix: s / showLabels false / pctLabel none / readout current only / aria yes / className none": 'df1c82ae8058c24758e6e8f724ecbbab26460659a156699ff43680c96e014d90',
  "PB matrix: s / showLabels false / pctLabel none / readout current only / aria yes / className extra": 'c04253e2814f33feb82bad31eedf9aa47a945896c06ff0e0257c9d245c02b105',
  "PB matrix: s / showLabels false / pctLabel none / readout total only / aria no / className none": '5ab5367ba9d9e1c956a5354affbc47e4219e05c7231ac4a9addad3a48322deac',
  "PB matrix: s / showLabels false / pctLabel none / readout total only / aria no / className extra": '07027c5fb2b278ef94bf96d56298bc3afdb860681b8d8d63847e9ca112739330',
  "PB matrix: s / showLabels false / pctLabel none / readout total only / aria yes / className none": 'df1c82ae8058c24758e6e8f724ecbbab26460659a156699ff43680c96e014d90',
  "PB matrix: s / showLabels false / pctLabel none / readout total only / aria yes / className extra": 'c04253e2814f33feb82bad31eedf9aa47a945896c06ff0e0257c9d245c02b105',
  "PB matrix: s / showLabels false / pctLabel Level 3 / readout none / aria no / className none": '71813edc666e3510112f89855168ea4295300957fc1ec8238d9289fc7eec0c13',
  "PB matrix: s / showLabels false / pctLabel Level 3 / readout none / aria no / className extra": '763dab3124faffae58d946c2eeb186e808bbd6aa4469b155097be7664ac37842',
  "PB matrix: s / showLabels false / pctLabel Level 3 / readout none / aria yes / className none": 'df1c82ae8058c24758e6e8f724ecbbab26460659a156699ff43680c96e014d90',
  "PB matrix: s / showLabels false / pctLabel Level 3 / readout none / aria yes / className extra": 'c04253e2814f33feb82bad31eedf9aa47a945896c06ff0e0257c9d245c02b105',
  "PB matrix: s / showLabels false / pctLabel Level 3 / readout current+total / aria no / className none": '9166aed667fcd8a00e4e346797936127fa54522cb7229b504e36796fa88e759d',
  "PB matrix: s / showLabels false / pctLabel Level 3 / readout current+total / aria no / className extra": '64aa0d8656ef1990c653cb0b72359870b0392973060a940f791fd853743cf164',
  "PB matrix: s / showLabels false / pctLabel Level 3 / readout current+total / aria yes / className none": 'df1c82ae8058c24758e6e8f724ecbbab26460659a156699ff43680c96e014d90',
  "PB matrix: s / showLabels false / pctLabel Level 3 / readout current+total / aria yes / className extra": 'c04253e2814f33feb82bad31eedf9aa47a945896c06ff0e0257c9d245c02b105',
  "PB matrix: s / showLabels false / pctLabel Level 3 / readout current only / aria no / className none": '191289ca3fe826ee87c628e6e08385283cf993703ef29cf3b87255e06dd03d7e',
  "PB matrix: s / showLabels false / pctLabel Level 3 / readout current only / aria no / className extra": 'a9eed24adac6a2162178ba4947787ce4364a37eb11a750f83e9121f4e2b3e4a9',
  "PB matrix: s / showLabels false / pctLabel Level 3 / readout current only / aria yes / className none": 'df1c82ae8058c24758e6e8f724ecbbab26460659a156699ff43680c96e014d90',
  "PB matrix: s / showLabels false / pctLabel Level 3 / readout current only / aria yes / className extra": 'c04253e2814f33feb82bad31eedf9aa47a945896c06ff0e0257c9d245c02b105',
  "PB matrix: s / showLabels false / pctLabel Level 3 / readout total only / aria no / className none": '2f4b529b4002a2bd17dc7c1e2b91fcfeeb451dd77e85a5c094e10baea739d348',
  "PB matrix: s / showLabels false / pctLabel Level 3 / readout total only / aria no / className extra": 'e80c2ef9bcf8dd0e774503f5e940f03226114efba9bfb8e305bf91918199fdd2',
  "PB matrix: s / showLabels false / pctLabel Level 3 / readout total only / aria yes / className none": 'df1c82ae8058c24758e6e8f724ecbbab26460659a156699ff43680c96e014d90',
  "PB matrix: s / showLabels false / pctLabel Level 3 / readout total only / aria yes / className extra": 'c04253e2814f33feb82bad31eedf9aa47a945896c06ff0e0257c9d245c02b105',
  "PB matrix: m / showLabels omitted / pctLabel none / readout none / aria no / className none": '302960f48ace4610195a79dba95fd97a77e4db1243cf4a26f88c24f7936f5a11',
  "PB matrix: m / showLabels omitted / pctLabel none / readout none / aria no / className extra": 'c2b641cd10ff83478f2c2d122134f2849873d1b653ed82709627066d14b9e7df',
  "PB matrix: m / showLabels omitted / pctLabel none / readout none / aria yes / className none": '2eeef43c02cd6fdb0f575ec7fc109f586d8d6e9f8e1e8e7c161e7bcdb0117498',
  "PB matrix: m / showLabels omitted / pctLabel none / readout none / aria yes / className extra": '31eb310e6cab59191ad229cb38b87e3f823db2e0c1b3a0c3a6bf5d0a1665b164',
  "PB matrix: m / showLabels omitted / pctLabel none / readout current+total / aria no / className none": '7d0c8098999317d378d25ea2e871c83c0c48c76e91a1d53e92abad85c7428621',
  "PB matrix: m / showLabels omitted / pctLabel none / readout current+total / aria no / className extra": '66c87fb60dc8e93fda40ead804924ac460f5eb381f4f8c7f421f739385e93e5c',
  "PB matrix: m / showLabels omitted / pctLabel none / readout current+total / aria yes / className none": '7f931f27d68411e2866e953d98af394391667aa3232f1b85eeb93eb8b687301c',
  "PB matrix: m / showLabels omitted / pctLabel none / readout current+total / aria yes / className extra": '40a56e58fedd93ff6f3f43c1a5535191d38fa943f0b9a9942fb7efb0a4b5ee26',
  "PB matrix: m / showLabels omitted / pctLabel none / readout current only / aria no / className none": '47eb95c9fc46676bf074e31f0c1bc6b68a42425dd670c91ce0dc295cfb8dbf2c',
  "PB matrix: m / showLabels omitted / pctLabel none / readout current only / aria no / className extra": '6143924105e89a9cf878bf0274f0a9053ff2d3478291aeadd3d6bb3b55efcd2d',
  "PB matrix: m / showLabels omitted / pctLabel none / readout current only / aria yes / className none": '2371fee2d15ef170c6a8980412b02bfcb5c4b92b77a0219c465414bf5c2f45bb',
  "PB matrix: m / showLabels omitted / pctLabel none / readout current only / aria yes / className extra": '56310ee7e0ed6d0aed4267721c9d7c52e598f7f055d9eb78ef4d67a68255d672',
  "PB matrix: m / showLabels omitted / pctLabel none / readout total only / aria no / className none": 'a682b33b33157e09781dfc8f2f3cc67e2ab9e4ce1ae00b468a36174e9556aabb',
  "PB matrix: m / showLabels omitted / pctLabel none / readout total only / aria no / className extra": '672135242f7536b238e4deaaf1f1e03a59a60e2628c018f0694b15a60e36da7c',
  "PB matrix: m / showLabels omitted / pctLabel none / readout total only / aria yes / className none": '2cec279cb1e00a0ce08210d8a69946868264907702bb95d05a8065be10381296',
  "PB matrix: m / showLabels omitted / pctLabel none / readout total only / aria yes / className extra": '55d8d688e78482e9fb16bace2898c56f1e9c1a104efad4217fc169606ca67488',
  "PB matrix: m / showLabels omitted / pctLabel Level 3 / readout none / aria no / className none": '9bc3e98dfc14f5250177cefbfd34afffffd0e13e462dbf46657273644f6e39f0',
  "PB matrix: m / showLabels omitted / pctLabel Level 3 / readout none / aria no / className extra": 'ccaefd668a807fd38a69d031d995a6d2b0598f6e9942a85a222e2b81e4350497',
  "PB matrix: m / showLabels omitted / pctLabel Level 3 / readout none / aria yes / className none": '882cb68158023bc47d8bfc66522f3b8c105f313f904e45215c60c2dd857053b5',
  "PB matrix: m / showLabels omitted / pctLabel Level 3 / readout none / aria yes / className extra": 'b12f2054e968bb719056c328248e134dc935776ba4dd756042ea6b8b41fb70b7',
  "PB matrix: m / showLabels omitted / pctLabel Level 3 / readout current+total / aria no / className none": '861a3f9ebbfc122b9f85ffbdb1bc893ba22dc787bd56a1be85dbca2d2405e9ed',
  "PB matrix: m / showLabels omitted / pctLabel Level 3 / readout current+total / aria no / className extra": '139afb73bc1849cc7c0e8672e9390f9cc3557399728ab773aad38a332d088cf0',
  "PB matrix: m / showLabels omitted / pctLabel Level 3 / readout current+total / aria yes / className none": '24c73253d50908ed1b84ae3cadf63fb372f88ad31f01641a962223c310356c66',
  "PB matrix: m / showLabels omitted / pctLabel Level 3 / readout current+total / aria yes / className extra": '40ce652fb6e0e23f2c59eae7df036765b36bf5f72ffbaa0bd5d74c3ee16bab1b',
  "PB matrix: m / showLabels omitted / pctLabel Level 3 / readout current only / aria no / className none": '37d20c42a70738163c7a621cb6a3046795f4780408184b435a70df72ec24f810',
  "PB matrix: m / showLabels omitted / pctLabel Level 3 / readout current only / aria no / className extra": '3acf58ea41e3e454713d23297c80b598b2e54088a0cc75e77f7219628511cc67',
  "PB matrix: m / showLabels omitted / pctLabel Level 3 / readout current only / aria yes / className none": '831aae42887d8917948404b64777ab2b9a43cf9ee13054b8e1a75fe2cdf7de9a',
  "PB matrix: m / showLabels omitted / pctLabel Level 3 / readout current only / aria yes / className extra": '510cc9cb1f0ebefea7c432391b35d98268ca89cb84576ebd836df0bc5ee6780b',
  "PB matrix: m / showLabels omitted / pctLabel Level 3 / readout total only / aria no / className none": 'f9c7638d5c105a9ca2b57345512e3aebacb0e715d1969b744adae4fb56814125',
  "PB matrix: m / showLabels omitted / pctLabel Level 3 / readout total only / aria no / className extra": 'e04513a3ea30680c2ef5ed4d944c62351ec0d156823ed568481b2d89127190fe',
  "PB matrix: m / showLabels omitted / pctLabel Level 3 / readout total only / aria yes / className none": 'aa205da7a00c1146341e03a82579571e6bcf5e563d65668d5f179a38261bb5e4',
  "PB matrix: m / showLabels omitted / pctLabel Level 3 / readout total only / aria yes / className extra": '42250e676f0b05bb7e9288eee9ef6da753a0bb7b8eabfe8248f025daeedf7304',
  "PB matrix: m / showLabels false / pctLabel none / readout none / aria no / className none": '7f55af2fe693d9277e64c910ba6afa54151538b8279dbfa1d53f1033d02bfdf5',
  "PB matrix: m / showLabels false / pctLabel none / readout none / aria no / className extra": 'f880275b57b9bcc8f6b48b8f5f7df379585fc51262fa7226f5e726bfeb7138ea',
  "PB matrix: m / showLabels false / pctLabel none / readout none / aria yes / className none": '3b6e48ced0d0a8f38948b51b6eaab2cbbdab30bed38477e184a0288319cdb60a',
  "PB matrix: m / showLabels false / pctLabel none / readout none / aria yes / className extra": '308a3f0bcb6ad0c2f64c14d2b727eee31a3e8355d49534d1f9056fc48d60fc20',
  "PB matrix: m / showLabels false / pctLabel none / readout current+total / aria no / className none": '4736372cab6a7fc84bfbe617e36c3fd75b2cd1c7dd0cd8254b19d3a406602e25',
  "PB matrix: m / showLabels false / pctLabel none / readout current+total / aria no / className extra": '2e99e2f6690e3a84209a6de88dec30e64397e66a2ecbfe67da618f2c5ae6b74a',
  "PB matrix: m / showLabels false / pctLabel none / readout current+total / aria yes / className none": '3b6e48ced0d0a8f38948b51b6eaab2cbbdab30bed38477e184a0288319cdb60a',
  "PB matrix: m / showLabels false / pctLabel none / readout current+total / aria yes / className extra": '308a3f0bcb6ad0c2f64c14d2b727eee31a3e8355d49534d1f9056fc48d60fc20',
  "PB matrix: m / showLabels false / pctLabel none / readout current only / aria no / className none": '51fdc22ac68c246edce6c9a200ded072c1d5a5c111bee558d80d0b7f8785957b',
  "PB matrix: m / showLabels false / pctLabel none / readout current only / aria no / className extra": '58a544aec5d8296e4b75163d83be7119416d8d8468617cf822bfab57cfec52b6',
  "PB matrix: m / showLabels false / pctLabel none / readout current only / aria yes / className none": '3b6e48ced0d0a8f38948b51b6eaab2cbbdab30bed38477e184a0288319cdb60a',
  "PB matrix: m / showLabels false / pctLabel none / readout current only / aria yes / className extra": '308a3f0bcb6ad0c2f64c14d2b727eee31a3e8355d49534d1f9056fc48d60fc20',
  "PB matrix: m / showLabels false / pctLabel none / readout total only / aria no / className none": 'c5137665bd72c9776f84eb1328e454ced1433e76219492163246bb4e8d685bcf',
  "PB matrix: m / showLabels false / pctLabel none / readout total only / aria no / className extra": 'd56070edf109c15730be2eeddb5e705ea84648a6a476b269da89da8c4edd541d',
  "PB matrix: m / showLabels false / pctLabel none / readout total only / aria yes / className none": '3b6e48ced0d0a8f38948b51b6eaab2cbbdab30bed38477e184a0288319cdb60a',
  "PB matrix: m / showLabels false / pctLabel none / readout total only / aria yes / className extra": '308a3f0bcb6ad0c2f64c14d2b727eee31a3e8355d49534d1f9056fc48d60fc20',
  "PB matrix: m / showLabels false / pctLabel Level 3 / readout none / aria no / className none": '27ac512da3374d1797871ecb64719eb5d1f853caf657196cf062dde88166114d',
  "PB matrix: m / showLabels false / pctLabel Level 3 / readout none / aria no / className extra": 'bc0b59164ff77e9e02b7a5af777da9b88fc986c2acfce47f9af6494bbcc77b04',
  "PB matrix: m / showLabels false / pctLabel Level 3 / readout none / aria yes / className none": '3b6e48ced0d0a8f38948b51b6eaab2cbbdab30bed38477e184a0288319cdb60a',
  "PB matrix: m / showLabels false / pctLabel Level 3 / readout none / aria yes / className extra": '308a3f0bcb6ad0c2f64c14d2b727eee31a3e8355d49534d1f9056fc48d60fc20',
  "PB matrix: m / showLabels false / pctLabel Level 3 / readout current+total / aria no / className none": '4e6931a6a19d632ed270f336c9077feec3929efa4f2f7cfb73173754bec4b2e3',
  "PB matrix: m / showLabels false / pctLabel Level 3 / readout current+total / aria no / className extra": 'cceaf1554bd0c9a3cc9600bcca11f67a21fa5f9f07c2322e2d0d6cbaf1abdd79',
  "PB matrix: m / showLabels false / pctLabel Level 3 / readout current+total / aria yes / className none": '3b6e48ced0d0a8f38948b51b6eaab2cbbdab30bed38477e184a0288319cdb60a',
  "PB matrix: m / showLabels false / pctLabel Level 3 / readout current+total / aria yes / className extra": '308a3f0bcb6ad0c2f64c14d2b727eee31a3e8355d49534d1f9056fc48d60fc20',
  "PB matrix: m / showLabels false / pctLabel Level 3 / readout current only / aria no / className none": '4fdee7bc725f8719caba21abb38a9a25d922db504fefafe7882e826500e02e5f',
  "PB matrix: m / showLabels false / pctLabel Level 3 / readout current only / aria no / className extra": '16e4ab2d89cdc14653a6236381a448e9d81a789ef1f9be948e8058a8f2d4458a',
  "PB matrix: m / showLabels false / pctLabel Level 3 / readout current only / aria yes / className none": '3b6e48ced0d0a8f38948b51b6eaab2cbbdab30bed38477e184a0288319cdb60a',
  "PB matrix: m / showLabels false / pctLabel Level 3 / readout current only / aria yes / className extra": '308a3f0bcb6ad0c2f64c14d2b727eee31a3e8355d49534d1f9056fc48d60fc20',
  "PB matrix: m / showLabels false / pctLabel Level 3 / readout total only / aria no / className none": 'd2789d2f3d6a1a8d6c333f47aa48c02e143cdb824e1a4423aa07998615d0d8cb',
  "PB matrix: m / showLabels false / pctLabel Level 3 / readout total only / aria no / className extra": 'f34c0f7759c10bf62bbdc63e358721abc1f3ac09be9612fe664cc8137ec73e18',
  "PB matrix: m / showLabels false / pctLabel Level 3 / readout total only / aria yes / className none": '3b6e48ced0d0a8f38948b51b6eaab2cbbdab30bed38477e184a0288319cdb60a',
  "PB matrix: m / showLabels false / pctLabel Level 3 / readout total only / aria yes / className extra": '308a3f0bcb6ad0c2f64c14d2b727eee31a3e8355d49534d1f9056fc48d60fc20',
  "PB value 0 / s / aria no": '7d4296239bfdc23d2f575ab3d990521acb52e7e4a4a10a160c9c5c54f67b3a32',
  "PB value 0 / s / aria yes": '6bd75f67454bec06164eab6a9a32d0adc0fe3f04ae4d55471dcfd91d583d88c3',
  "PB value 0 / m / aria no": '732493d720a4d999512020f82cccadbc77844eafc6d80c9531b2e83ddb599cac',
  "PB value 0 / m / aria yes": '008c99c9a6a9e170330ba7ee9b0a8cdb45174d772969d1c95eac40d369fc1b70',
  "PB value 33.5 / s / aria no": '914ee41c31462b6fa7a04229bb06def8dcd91e86c4527c0d71fe3796c7f8b1d1',
  "PB value 33.5 / s / aria yes": 'a87ad73b81ec73e391e90b895030451efb4a11d54f35ffa4dc7fc6d206e228d5',
  "PB value 33.5 / m / aria no": 'f32f40f82c04899675a394a3198371d5bfacc6c5ed8f453adf44d18ef7c2c028',
  "PB value 33.5 / m / aria yes": '996854499a6c3e89313e0d819029475c85b3e8ed3d116fefc4bf73ef1be95acc',
  "PB value 66.67 / s / aria no": '286d2fb0bc4e6d58cb43a933c73c8713f33d985fa3e720ecbc79a0f9d725ca9a',
  "PB value 66.67 / s / aria yes": '2f21158cec6f6d042c7fdaa80d91a74360e4f141a6f5e65337a20b787bee9783',
  "PB value 66.67 / m / aria no": '3e99c2179e91de58c42fe8c07b1c1ec52c29d0e3510f48039e1368c7b4253524',
  "PB value 66.67 / m / aria yes": 'ee0fdafddd413ad18669e045567c4ed72aee1c3a52499c51172e90edb037d7a5',
  "PB value 100 / s / aria no": '0dd2f074407ddc9986eecb74185bb91d721be38f376e29e88703f0fc6b2445cb',
  "PB value 100 / s / aria yes": '17176170ecc4bf24c5904657afd2381e29761df7baf9314d1e94bdbd78e34144',
  "PB value 100 / m / aria no": 'c38d433ca8f8bb821edad4b8e95ccd11c37d04522560107099ea358c2868d7b0',
  "PB value 100 / m / aria yes": 'beee15126039cd510968f9e98a729b40f2b72b5a758e3e07a30609603ffb38b5',
  "PB value -5 / s / aria no": '7d4296239bfdc23d2f575ab3d990521acb52e7e4a4a10a160c9c5c54f67b3a32',
  "PB value -5 / s / aria yes": '6bd75f67454bec06164eab6a9a32d0adc0fe3f04ae4d55471dcfd91d583d88c3',
  "PB value -5 / m / aria no": '732493d720a4d999512020f82cccadbc77844eafc6d80c9531b2e83ddb599cac',
  "PB value -5 / m / aria yes": '008c99c9a6a9e170330ba7ee9b0a8cdb45174d772969d1c95eac40d369fc1b70',
  "PB value 150 / s / aria no": '0dd2f074407ddc9986eecb74185bb91d721be38f376e29e88703f0fc6b2445cb',
  "PB value 150 / s / aria yes": '17176170ecc4bf24c5904657afd2381e29761df7baf9314d1e94bdbd78e34144',
  "PB value 150 / m / aria no": 'c38d433ca8f8bb821edad4b8e95ccd11c37d04522560107099ea358c2868d7b0',
  "PB value 150 / m / aria yes": 'beee15126039cd510968f9e98a729b40f2b72b5a758e3e07a30609603ffb38b5',
  "PB id": 'f693ea49fa8f11155507d565f5206ebf3b6769e00b509bef92112e9f6604ea6f',
  "PB showcase percent: s": 'ae6a51583d2b3a75c1cf6840929e551c6c104574be62bf26ab2409f4ca5b3e22',
  "PB showcase stepper: s": 'ca0112346d0291371cdb652f4c2f60326d399e89b3b0f56dd7c572b75b24e514',
  "PB showcase percent: m": 'eb657630c120226f5bba03c3d295a76ed55702a84c10c796b3414f7278b49fb3',
  "PB showcase stepper: m": '5a5ee358cd548d0845da3c7212439c3747e8887882d926a7d731c5d7ec854e54',
  "PB mvp: goal detail 56%": 'd1275fccbe93533ce8a0964a32e071afcabc277cda4bb54f048d8806263b629d',
  "PB mvp: goal detail 0%": 'f5b5c7700b901387c2ce3967d220b44e4710f6877f9ae5af20bce4c8b6ff1f80',
  "CardGoals: 0% / image false / no onClick / className none": '2c81cab7a8dd48d592a44c6af8d37617855b6e569c69930fca24bf08eba2d346',
  "CardGoals: 0% / image false / no onClick / className extra": 'b1a81d939a783bee46dfd282beb2ba887458e96287b0c8edb42669b5e9f1bb5d',
  "CardGoals: 0% / image false / onClick / className none": '51fa7c20b037c589b147af5ff8000b5204d506662171c77bed548edc9bf227f1',
  "CardGoals: 0% / image false / onClick / className extra": 'e04f8c415d08dde15634b75828d0c64c113edc8b41ca6abe9a2624850bde867b',
  "CardGoals: 0% / image true / no onClick / className none": '4f4d75ad067ce2dbca8c9ab6a5c77fafa9616b36d52e137e2067bb0f1548402e',
  "CardGoals: 0% / image true / no onClick / className extra": '604eed2669391115b049ca457e99c5379f09ebd9b6e0e8696f3f084daabb09c6',
  "CardGoals: 0% / image true / onClick / className none": '6c0d8aee3c482af6d7ce89fc8955224b88b8c9d8dfc0a5a9a26018bced952ba7',
  "CardGoals: 0% / image true / onClick / className extra": '3b87951b2db7c152c897011afc94903bd5049d1e89c8a5f902d0c605e02524f7',
  "CardGoals: 60% / image false / no onClick / className none": 'eef1af062446bfac8405841834f3db452eb116b330c8bcfdaa7f7c99b1df5f93',
  "CardGoals: 60% / image false / no onClick / className extra": '2e738ba90388812d9cb675981f1d6890ad56769ea37ad864b2576ed90a0fcdbd',
  "CardGoals: 60% / image false / onClick / className none": '06a13f65cbc351b699411930760a551c913819013b934e6de873af2de5763eff',
  "CardGoals: 60% / image false / onClick / className extra": '7e2b2a525059dddccb173bea0a492c5fd8e10865ab7ecab8046797ff9ca7c553',
  "CardGoals: 60% / image true / no onClick / className none": '6489ed1e10e88b4fa5decb4c9ec14159ac953c9eca3cc6fb55f00ed7d68b2c2c',
  "CardGoals: 60% / image true / no onClick / className extra": '413cfef08dac457d1b920dbe82f8e61c34c0a68381c95cc2d4c1a6c0176f22a9',
  "CardGoals: 60% / image true / onClick / className none": '4de02e5325f9c6187ad12531430f937826497908cc109f8e7ca7b7998bb239c4',
  "CardGoals: 60% / image true / onClick / className extra": '6e12cd653720f55d47ccf3a1bb8d55140194fa64cf80531e48f01179f18a041f',
  "CardGoals: 100% / image false / no onClick / className none": 'f63300d3ca5362d84ed43fa2f82d930487a1696e88ed2902cbd560d7660dca39',
  "CardGoals: 100% / image false / no onClick / className extra": 'b042c491ea4948678b6eb0f51b81b18f886134e412a39d7b2ef9606770b2e4b3',
  "CardGoals: 100% / image false / onClick / className none": '6c8b34eda9d37bc88caffea98531eac750ac687508544a555ed60783c2d28466',
  "CardGoals: 100% / image false / onClick / className extra": 'e58cd5cb60e3169a6f3d5bdafc80930779500d7efa213a32abdeb7a95f7cbecc',
  "CardGoals: 100% / image true / no onClick / className none": 'e08ec3742a4f96222e58fe30a53ff91098dfe303548ac824631ec8fa0dc38501',
  "CardGoals: 100% / image true / no onClick / className extra": '37783ce7d855b5bcea3a886fc714e24d0382664d75e52ac10bb6ace891c32840',
  "CardGoals: 100% / image true / onClick / className none": '91d76cb8f84d385d55cab805923ff819cb5b1f9f30d63f57947d6583d9b87bad',
  "CardGoals: 100% / image true / onClick / className extra": 'bcadae452a8c979896b33776235cb30300fda1ad58790bea55f7e6e22aebea3e',
}

describe('ProgressBar — v2.16.0 markup pins (variant omitted)', () => {
  it('pins every case the harness rendered', () => {
    expect(cases).toHaveLength(Object.keys(V2160).length)
    expect(cases.map(([k]) => k).sort()).toEqual(Object.keys(V2160).sort())
  })
  it.each(cases.map(([k, el]) => [k, el] as const))('renders %s byte-identically to v2.16.0', (k, el) => {
    expect(sha(renderToStaticMarkup(el))).toBe(V2160[k])
  })
})

/* ─────────────────────────────────────────────────────────────────────────────
   Part 2 of 2 — the behaviour of `variant` (Gate 110, R110-1 … R110-4).

   jsdom applies no CSS (vitest.config.ts sets no `test.css`), so the fill
   bindings are read from the stylesheet, and the contrast is computed from the
   token CSS resolved through globals.css — the same static route tokens.test.ts
   takes. The rendered colours are the browser measurement in the hand-over.
   ───────────────────────────────────────────────────────────────────────────── */

const rules = readComponentCss('src/components/ProgressBar/ProgressBar.css')
const FILL = '.mn-progress-bar__fill'
const TRACK = '.mn-progress-bar__track'
const GREEN_FILL = '.mn-progress-bar--green .mn-progress-bar__fill'
const DARK_GREEN_FILL = '[data-theme="dark"] .mn-progress-bar--green .mn-progress-bar__fill'

const COMBOS: [string, Partial<React.ComponentProps<typeof ProgressBar>>][] = [
  ['bare, size s', { value: 40 }],
  ['readout, size m', { value: 66.67, size: 'm', current: '4', total: '6' }],
  ['no labels + aria + id + className', { value: 100, showLabels: false, ariaLabel: 'Level progress', id: 'lvl', className: 'extra' }],
  ['percentage label, no aria', { value: 0, percentageLabel: 'Level 3', size: 'm' }],
]
const root = (c: HTMLElement) => c.firstElementChild as HTMLElement

describe('ProgressBar variant', () => {
  it.each(['s', 'm'] as const)("adds mn-progress-bar--green to the root for 'green' (size %s)", size => {
    const { container } = render(<ProgressBar value={60} size={size} variant="green" ariaLabel="x" />)
    expect(root(container)).toHaveClass('mn-progress-bar', `mn-progress-bar--${size}`, 'mn-progress-bar--green')
  })

  it.each([['omitted', undefined], ["'default'", 'default' as const]])('%s adds no green class', (_n, variant) => {
    const { container } = render(<ProgressBar value={60} variant={variant} ariaLabel="x" />)
    expect(root(container).className).not.toContain('green')
  })

  it("'green' adds exactly one class and changes nothing else in the markup", () => {
    for (const [name, props] of COMBOS) {
      const plain = render(<ProgressBar {...(props as { value: number })} />)
      const plainHtml = plain.container.innerHTML
      plain.unmount()
      const green = render(<ProgressBar {...(props as { value: number })} variant="green" />)
      expect(green.container.innerHTML.replace(' mn-progress-bar--green', ''), name).toBe(plainHtml)
      expect(green.container.innerHTML, name).not.toBe(plainHtml)
      green.unmount()
    }
  })

  it("explicit variant='default' renders byte-identical markup to omitting it", () => {
    for (const [name, props] of COMBOS) {
      const omitted = render(<ProgressBar {...(props as { value: number })} />)
      const omittedHtml = omitted.container.innerHTML
      omitted.unmount()
      const explicit = render(<ProgressBar {...(props as { value: number })} variant="default" />)
      expect(explicit.container.innerHTML, name).toBe(omittedHtml)
      explicit.unmount()
    }
  })

  it('orders the classes: base, size, green, then the consumer className', () => {
    const { container } = render(<ProgressBar value={60} size="m" variant="green" className="extra" ariaLabel="x" />)
    expect(root(container).className).toBe('mn-progress-bar mn-progress-bar--m mn-progress-bar--green extra')
  })

  it('leaves role and every aria-* attribute exactly as the default renders them', () => {
    for (const [name, props] of COMBOS) {
      const attrs = (v?: 'green') => {
        const { container, unmount } = render(<ProgressBar {...(props as { value: number })} variant={v} />)
        const bar = container.querySelector('[role="progressbar"]') as HTMLElement
        const out = Object.fromEntries([...bar.attributes].map(a => [a.name, a.value]))
        unmount()
        return out
      }
      expect(attrs('green'), name).toEqual(attrs())
    }
  })

  it('has no axe violations as a green bar', async () => {
    const { container } = render(<ProgressBar value={66.67} size="m" current="4" total="6" variant="green" ariaLabel="Level progress" />)
    expect(await axe(container)).toHaveNoViolations()
  })

  it('the light fill binds --brand-green-600', () => {
    expect(declaration(rules, GREEN_FILL, 'background')).toBe('var(--brand-green-600)')
  })

  it("the dark fill binds --brand-green-400 under [data-theme='dark']", () => {
    expect(declaration(rules, DARK_GREEN_FILL, 'background')).toBe('var(--brand-green-400)')
  })

  it('the default fill still binds the success surface, and the green rules are the only ones that name green', () => {
    expect(declaration(rules, FILL, 'background')).toBe('var(--mapped-surface-success-default)')
    const named = rules.filter(r => [...r.decls.values()].some(v => v.includes('--brand-green')))
    expect(named.flatMap(r => r.selectors).sort()).toEqual([DARK_GREEN_FILL, GREEN_FILL].sort())
  })

  it('does not touch the track: no green rule reaches it, and its binding is unchanged', () => {
    expect(declaration(rules, TRACK, 'background')).toBe('var(--mapped-surface-subtle-default)')
    for (const r of rules) for (const s of r.selectors) if (s.includes('--green')) expect(s.endsWith(FILL), s).toBe(true)
  })

  it.each(['light', 'dark'] as const)('the green fill clears 3:1 against its own track, resolved in %s', theme => {
    const env = environment(readGlobals(), theme)
    const sel = theme === 'dark' ? DARK_GREEN_FILL : GREEN_FILL
    const fill = resolveValue(declaration(rules, sel, 'background')!, env)
    const track = resolveValue(declaration(rules, TRACK, 'background')!, env)
    const [a, b] = [relativeLuminance(fill), relativeLuminance(track)]
    expect(a, `fill ${fill}`).not.toBeNull()
    expect(b, `track ${track}`).not.toBeNull()
    const ratio = (Math.max(a!, b!) + 0.05) / (Math.min(a!, b!) + 0.05)
    expect(ratio).toBeGreaterThanOrEqual(3)
  })

  it('declares the dark rule after the light rule, and strictly more specific', () => {
    const at = (s: string) => rules.findIndex(r => r.context.length === 0 && r.selectors.includes(s))
    expect(at(GREEN_FILL)).toBeGreaterThan(-1)
    expect(at(DARK_GREEN_FILL)).toBeGreaterThan(at(GREEN_FILL))
    const weight = (s: string) => (s.match(/\.|\[/g) ?? []).length
    expect(weight(DARK_GREEN_FILL)).toBeGreaterThan(weight(GREEN_FILL))
  })

  it('CardGoals, which renders a ProgressBar inside, carries no green class', () => {
    const { container } = render(<CardGoals title="Bali Trip" percentage={60} current="RM 1" total="RM 2" />)
    expect(container.querySelector('.mn-progress-bar--green')).toBeNull()
  })
})

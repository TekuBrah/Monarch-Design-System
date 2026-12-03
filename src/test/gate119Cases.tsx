import type { ReactElement } from 'react'
import { Radio } from '../components/Radio'

/* Gate 119 (v2.19.0) — the v2.18.0 render paths that the three new props must
   leave byte-identical (R119-1…4). Not a test file (no `.test.` in the name),
   so vitest does not collect it.

   Each hash is the sha256 of `renderToStaticMarkup`, minted from the UNEDITED
   v2.18.0 tree (census copy of `21d6013`) before the first source edit of
   Gate 119. The Field hashes are FIELD_CASES from ./formControlCases, and all
   27 equal the v2.13.0 pins in Field.messages.test.tsx (Field did not change
   between v2.13.0 and v2.18.0). Sixteen of the Radio hashes equal Gate 97's
   pins in Radio.row.test.tsx; the other eight are row and inline paths Gate 97
   did not pin. */

export const V2_18_0_FIELD_SHA256: Record<string, string> = {
  'test: ariaLabel': '59984844589eac5ed61d633ec43cdd7d7ab7f0b37e162d9ba04148398e675815',
  'test: standard': '59984844589eac5ed61d633ec43cdd7d7ab7f0b37e162d9ba04148398e675815',
  'test: subtle': 'c7207a5318a5a83b2876e1f4a8fe69f0bdfcdbdd87484e57269b47c752c683b1',
  'test: visible label': '8d389e4a676e904b449d5886c0e09abea049d749a415e44ae1cb83ec1daec1c2',
  'test: compact': '37ddd90e2a5e20a141ed001d82dac4716a9361026b3a2f8a81cfa4721c6dd916',
  'test: disabled': '6160d6abe0a5edcee0d961da343ed52de23d300f0c860c131c5183da7fda6369',
  'test: invalid': '916f497bae6934dc2212beefd5ccd84dd593c9b97bb54dde000d439b871c72e5',
  'test: required': '42047ddee3e4adc16d95148cff3958b4e5dd0db30fb30cd9067211079e92d6ea',
  'test: sizing fixed': '59984844589eac5ed61d633ec43cdd7d7ab7f0b37e162d9ba04148398e675815',
  'test: sizing fill': 'fb198ec4915c313314c4a831a304a3d75700005a3c2ba01097c0188c80ed4904',
  'test: compact fill': '2cdf52812f4dd88d04e1d0ec7d0cf73ee8097c7dd0848bdfd5cc163c8b6f30d3',
  'showcase: sheet note': '44496afccb0e976e94a50c497c4a2a3ae788535b0060ec4d142a5d39cd019c83',
  'showcase: sidebar search': '97a02597ce0db6f8f61806a2fa2baee858b7a6038ea0f8d4018ccad84f9afdf7',
  'showcase: default': '48c719a00b96fb945f87d5eb194c32744809e8645ebca43707da36df7fad0e71',
  'showcase: hover': '5a8885f0814d9502c855c06c50808fbf0e06ac906c5a5bfe54df170286a15456',
  'showcase: focus': '7a0e575dfaab119573f75a21d38eefd9a6b2450407e8a8a9859b43cf7b19a033',
  'showcase: filled': '4e147a704fe92e4e61596d25881aa574d03a4b8e8da2e7ec1213e6f3021e4e58',
  'showcase: labelled': 'cad4a224d9bffdcff6f42773d63d035a1f14196e982edd3a6071e0505c76e55f',
  'showcase: labelled invalid': '3b8d25c05602b75642d127e5786d0489c00ee112f3974e162cd967d6705e06bc',
  'showcase: labelled disabled': 'a26544d84f6713cb16ccffdf0b5976445b7399f8cc63aa62d0afd7709654efdb',
  'showcase: subtle': '25e90525af8bd173189b57216361382169a426ee278f2ae9be3d6bba7b54430c',
  'showcase: compact add': '4e7b414d98370b9dcb6a472fcb7d3c3845c897226fd3a32f1c3e7a84e157a6f3',
  'showcase: compact focus': '5b01a743d7e1f233da0d6a8342a4893ca2f834b45736c20ce9f40f4893210c04',
  'matrix: label required invalid': '0de9dacf3f3b22f1887883686c0e55e621291e7c5701370b36d7b79db733aaad',
  'matrix: label with ariaLabel': '8d389e4a676e904b449d5886c0e09abea049d749a415e44ae1cb83ec1daec1c2',
  'matrix: every other prop': '7603b6216ec9e6aecfe0b648fae79c2d775f423961256c450c2c1126e6cad422',
  'matrix: explicit id, no label': '705011fe70af775ebc7b1317c584562449f669629d399779f2f5a3ce5221631b',
}

/* The 14 test and showcase renders Gate 97 pinned, every inline variant that
   ignores the row props, and every row render. */
export const RADIO_CASES: [string, ReactElement][] = [
  ['test: card', <Radio label="Card" />],
  ['test: checked', <Radio label="Card" isChecked />],
  ['test: disabled', <Radio label="Card" isDisabled />],
  ['test: invalid', <Radio label="Card" isInvalid />],
  ['test: required', <Radio label="Card" isRequired />],
  ['showcase: unchecked', <Radio label="Unchecked" />],
  ['showcase: checked', <Radio label="Checked" isChecked />],
  ['showcase: invalid', <Radio label="Invalid" isInvalid />],
  ['showcase: required', <Radio label="Required" isRequired />],
  ['showcase: disabled', <Radio label="Disabled" isDisabled />],
  ['showcase: checked disabled', <Radio label="Checked + disabled" isChecked isDisabled />],
  ['showcase: interactive standard', <Radio name="shipping" value="standard" label="Standard" isChecked onChange={() => {}} />],
  ['showcase: interactive express', <Radio name="shipping" value="express" label="Express" isChecked={false} onChange={() => {}} />],
  ['showcase: interactive priority', <Radio name="shipping" value="priority" label="Priority" isChecked={false} onChange={() => {}} />],
  ['inline: explicit layout', <Radio layout="inline" label="Card" />],
  ['inline: row props ignored', <Radio label="Card" description="60+ Min" trailingLabel="RM 4.60" />],
  ['inline: default label', <Radio />],
  ['row: regular', <Radio layout="row" name="fee" value="regular" label="Regular" description="60+ Min" trailingLabel="RM 4.60" />],
  ['row: checked', <Radio layout="row" name="fee" value="regular" label="Regular" description="60+ Min" trailingLabel="RM 4.60" isChecked />],
  ['row: disabled', <Radio layout="row" name="fee" value="regular" label="Regular" description="60+ Min" trailingLabel="RM 4.60" isDisabled />],
  ['row: invalid', <Radio layout="row" name="fee" value="regular" label="Regular" description="60+ Min" trailingLabel="RM 4.60" isInvalid />],
  ['row: required', <Radio layout="row" name="fee" value="regular" label="Regular" description="60+ Min" trailingLabel="RM 4.60" isRequired />],
  ['row: label only', <Radio layout="row" label="Regular" />],
  ['row: explicit id', <Radio layout="row" id="fee-regular" label="Regular" trailingLabel="RM 4.60" />],
]

export const V2_18_0_RADIO_SHA256: Record<string, string> = {
  'test: card': 'dd2daf09f0d06dc7a5e6774db38448cf78c97fadbc6fbe21134ef934b1c28ca6',
  'test: checked': 'b110704d91874976a7190e9f0f677351a4aa0734f0167ade04eede4f05bde732',
  'test: disabled': '427e9131b075a7f40e3b8ca3c89b2f151b8a66a92cd4065f3adf109fd5308fdf',
  'test: invalid': '5ddc215aad4858c41a699ff12041aefe8c925e03a0908587019c9eeb3ad05edb',
  'test: required': '7355fcef401a54eada463f9c56cb272a61338cfe817b00c7f62e0da08fa034f1',
  'showcase: unchecked': '84e32b6e111b9bd6965de47d97c374b92072ffb79b7e8d61593d90025e3a89ae',
  'showcase: checked': 'd398b9e863a344191fc94e3acddfc5d2e05192c477c8d86e63b858447c002886',
  'showcase: invalid': 'f76a0c8d03368228172086b0165bc132f10d141771075f8c7c1e208dda029289',
  'showcase: required': 'c2b85749e48958606981ef1545035e7ed809290e16714855a34bcc1a85b9c850',
  'showcase: disabled': 'e000a0524bbe15541663c25daed8347c3a7132ef7354fec4795b34788ceb9b28',
  'showcase: checked disabled': '1825102402848d55e444f510e052cee289ac84b21d07416b3ea184f949cac9db',
  'showcase: interactive standard': '63ea6d2cfa38e736d828d3a8d76df7d3a465b50c8e3f00817634589d3e25ebc9',
  'showcase: interactive express': '10618d9d7d499a8e9958872dcedd296d26b20dd5e2ef417f0e0009ab9d5aed61',
  'showcase: interactive priority': '48617cf2af603fbc867c3ed972916b88153a3c4eaff561f6afabf7a00f695872',
  'inline: explicit layout': 'dd2daf09f0d06dc7a5e6774db38448cf78c97fadbc6fbe21134ef934b1c28ca6',
  'inline: row props ignored': 'dd2daf09f0d06dc7a5e6774db38448cf78c97fadbc6fbe21134ef934b1c28ca6',
  'inline: default label': 'e4ee5accdac9a51205ced267227d55a103d3ec1a86d34f1e9027e6e19790eb56',
  'row: regular': '0e3b64d378c5fa2ea1eda55f35732d465ff6ef2a8d7079dd2e0ee2390aec77dc',
  'row: checked': 'bbecf2a80c488eaa32015358bd19d7f19c90281085fd23adc0c6287de184704d',
  'row: disabled': '0783510c23c0b5f28e94310db32bde98133850473957ed5b22691fedd3790274',
  'row: invalid': '25f186a8e8656d912fe1bc91073c2bf527d3a0aef4b66b4fa37bbb332df9264b',
  'row: required': '692490089d2702583d1de8b9e076508d03cafa2500f7170a43e9676318d11383',
  'row: label only': '0f53b9bf457a2011205041a16fdc5092145460857a638b51b2acc53b021b0fb0',
  'row: explicit id': 'bb2ecd5782c536f95666f930740f75fc5ffd816b36d041f5a4ac82a12641cbf9',
}

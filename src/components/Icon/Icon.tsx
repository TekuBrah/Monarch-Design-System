import { ElementWrapper } from '../ElementWrapper'
import type { ElementWrapperSize } from '../ElementWrapper'
import { ICONS } from './icons'

export type IconName = keyof typeof ICONS
export type IconSize = 'xs' | 's' | 'm' | 'l' | 'xl' | 'xxl' | 'xxxl'

export interface IconProps {
  name: IconName
  size?: IconSize
}

const SIZE_MAP: Record<IconSize, ElementWrapperSize> = {
  xs: 'xs', // 12px  --brand-scale-300 — e.g. ListItem's crypto trend triangle
  s: 's',  // 16px  --brand-scale-400
  m: 'm',  // 20px  --brand-scale-500
  l: 'l',  // 24px  --brand-scale-600
  // 32px --brand-scale-800. Exposes a step ElementWrapper already implements
  // (Figma has it too: <element> variant `Size=XL 32`, node 49:10056).
  // Required by the AI FAB, whose interior glyph is 32x32 — unreachable at 'l'.
  xl: 'xl',
  // 40px --brand-scale-1000 (Gate 108, R108-10). Figma draws it: <element>
  // variant `Size=XXL 40`. Every `card/features and education` tile in Flow 2
  // holds a 40x40 glyph (e.g. casestudy_02 I956:8732;324:329, and the Source A
  // main 324:372's 324:374). ElementWrapper has implemented `xxl` since v1.0;
  // Icon simply did not map to it. The Gate 104 `xxxl` shape: one union member,
  // one map entry.
  xxl: 'xxl',
  // 56px --brand-scale-1200 (Gate 104). Figma draws it: <element> variant
  // `Size=XXXL 56`, node 178:6041. The high-risk transfer alert's warning
  // glyph uses it (casestudy_02 801:4357, 801:4531). The name is Figma's and
  // ElementWrapper's.
  xxxl: 'xxxl',
}

export function Icon({ name, size = 'm' }: IconProps) {
  const SvgIcon = ICONS[name]
  return (
    <ElementWrapper size={SIZE_MAP[size]}>
      <SvgIcon width="100%" height="100%" fill="currentColor" aria-hidden="true" />
    </ElementWrapper>
  )
}

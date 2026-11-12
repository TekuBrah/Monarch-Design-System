import './Avatar.css'
import { Icon } from '../Icon'

export type AvatarSize = 's' | 'm' | 'l' | 'xl'

export interface AvatarProps {
  size?: AvatarSize
  src?: string
  name?: string
  initials?: string
  alt?: string
}

const TYPE_CLASS: Record<AvatarSize, string> = {
  s: 'type-body-caption-semibold',
  m: 'type-body-sm-semibold',
  l: 'type-body-m-semibold',
  // 56px (Gate 104). Figma has no Avatar variant at 56: the high-risk alert
  // scales `Size=L 40` into <element> `Size=XXXL 56` (casestudy_02 801:4611).
  // So this step is proposed, not drawn: 20px semibold, the body scale's next
  // semibold step after l's 16px.
  xl: 'type-body-lg-semibold',
}

function deriveInitials(name: string): string {
  const parts = name.trim().split(/\s+/)
  if (parts.length >= 2) return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
  return parts[0].slice(0, 2).toUpperCase()
}

export function Avatar({ size = 'm', src, name, initials, alt }: AvatarProps) {
  const sizeClass = `mn-avatar--${size}`

  if (src) {
    return (
      <div className={`mn-avatar mn-avatar--photo ${sizeClass}`}>
        <img src={src} alt={alt ?? name ?? ''} />
      </div>
    )
  }

  const label = initials ?? (name ? deriveInitials(name) : null)

  if (label) {
    return (
      <div className={`mn-avatar mn-avatar--initials ${sizeClass}`}>
        <span className={`mn-avatar__label ${TYPE_CLASS[size]}`}>{label}</span>
      </div>
    )
  }

  return (
    <div className={`mn-avatar mn-avatar--placeholder ${sizeClass}`}>
      <Icon name="person" size={size} />
    </div>
  )
}

import React from 'react'
import './CardFeaturesAndEducation.css'

export type CardFeaturesVariant = 'blue' | 'orange' | 'green' | 'purple' | 'outline'

export interface CardFeaturesAndEducationProps {
  variant?: CardFeaturesVariant
  icon: React.ReactNode
  title: string
  onClick?: () => void
  className?: string
  /** 'fixed' (default) keeps the 109px Figma cap. 'fill' drops width and
      max-width so the parent's flex track decides. `min-width: 90px` is
      retained in BOTH modes. */
  sizing?: 'fixed' | 'fill'
  /** Gate 108 (R108-7). A short line above the title, on every variant, inside
      the title span. It takes the title colour on the fills; on `outline` an
      `accent` colours it. One line, block-level. */
  kicker?: string
  /** Gate 108 (R108-7). `outline` ONLY — ignored on every other variant. One
      hue colours the kicker AND the glyph together, as Figma draws them:
      cyan 600 / 400, orange 500 / 400, red 500 / 400. A closed union rather
      than a colour string, so no hex can reach it. */
  accent?: CardFeaturesAccent
}

export type CardFeaturesAccent = 'cyan' | 'orange' | 'red'

export function CardFeaturesAndEducation({
  variant = 'blue',
  icon,
  title,
  onClick,
  className,
  sizing = 'fixed',
  kicker,
  accent,
}: CardFeaturesAndEducationProps) {
  const classes = [
    'mn-card-features',
    `mn-card-features--${variant}`,
    sizing === 'fill' && 'mn-card-features--fill',
    variant === 'outline' && accent && `mn-card-features--accent-${accent}`,
    className,
  ]
    .filter(Boolean)
    .join(' ')

  const content = (
    <>
      <span className="mn-card-features__icon">{icon}</span>
      <span className="mn-card-features__title type-body-caption-medium">
        {kicker ? (
          <>
            <span className="mn-card-features__kicker">{kicker}</span>{' '}
          </>
        ) : null}
        {title}
      </span>
    </>
  )

  if (onClick) {
    return (
      <button type="button" className={classes} onClick={onClick}>
        {content}
      </button>
    )
  }

  return <div className={classes}>{content}</div>
}

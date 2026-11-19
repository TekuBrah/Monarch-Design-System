import React from 'react'
import { Icon } from '../Icon'
import { Link } from '../Link'
import './CardSmartInsightsRow.css'

/* Gate 108 (v2.16.0, R108-3 / R108-4 / R108-5). The task-row card, 343 x 56 in
   Figma: casestudy_02 `card/smart insights` detached frames 936:9077 (App Guide,
   white) and 950:9087 (Wealth Wisdom, green).

   It is a sibling of CardSmartInsights, not a layout of it. Only the surface and
   radius are shared; the direction, the leading slot, the title type, the
   caption row, the trailing link, the border and the width all differ, so a
   `layout` prop would give `icon`, `description`, `linkLabel = 'View'` and
   `titleColor` a different meaning per layout and would put a published
   component's render paths under pins for no shared markup. */

export type CardSmartInsightsRowVariant = 'default' | 'green'

type CardSmartInsightsRowBase = {
  /** A 40 x 40 slot: a ProgressIcon, an IconObject `xl`, or a bare 32px glyph. */
  leading: React.ReactNode
  title: string
  /** Rendered with a trailing `chevron_right` (16px, aria-hidden) beside it. */
  caption: string
  /** `default` is the white row; `green` is Wealth Wisdom's nudge. */
  variant?: CardSmartInsightsRowVariant
  className?: string
}

type CardSmartInsightsRowAction =
  /** With a link, the link is the ONLY control and the chevron is decoration.
      Ignored on `green` (a link is not drawn there). */
  | { linkLabel: string; onLinkClick?: () => void; onClick?: never }
  /** Without one, `onClick` makes the whole row a <button>. The union keeps the
      two exclusive, so a button never nests a link. */
  | { linkLabel?: undefined; onLinkClick?: undefined; onClick?: () => void }

export type CardSmartInsightsRowProps = CardSmartInsightsRowBase & CardSmartInsightsRowAction

export function CardSmartInsightsRow({
  leading,
  title,
  caption,
  variant = 'default',
  className,
  linkLabel,
  onLinkClick,
  onClick,
}: CardSmartInsightsRowProps) {
  const classes = ['mn-card-smart-insights-row', `mn-card-smart-insights-row--${variant}`, className]
    .filter(Boolean)
    .join(' ')

  // The link is not drawn on `green`: it is ignored there, not rendered.
  const hasLink = variant === 'default' && Boolean(linkLabel)
  const captionType = variant === 'green' ? 'type-body-caption-medium' : 'type-body-caption'

  const content = (
    <>
      <span className="mn-card-smart-insights-row__leading">{leading}</span>
      <span className="mn-card-smart-insights-row__body">
        <span className="mn-card-smart-insights-row__title type-body-sm-semibold">{title}</span>
        <span className="mn-card-smart-insights-row__meta">
          <span className="mn-card-smart-insights-row__caption-group">
            <span className={`mn-card-smart-insights-row__caption ${captionType}`}>{caption}</span>
            <span className="mn-card-smart-insights-row__chevron" aria-hidden="true">
              <Icon name="chevron_right" size="s" />
            </span>
          </span>
          {hasLink && (
            <Link
              label={linkLabel}
              size="m"
              target="_self"
              iconBefore={null}
              iconAfter={null}
              onClick={event => {
                event.preventDefault()
                onLinkClick?.()
              }}
            />
          )}
        </span>
      </span>
    </>
  )

  // A link and a row-wide button never coexist (the union forbids both; this
  // guards a JS caller too, so a button can never nest the link).
  if (onClick && !hasLink) {
    return (
      <button type="button" className={classes} onClick={onClick}>
        {content}
      </button>
    )
  }

  return <div className={classes}>{content}</div>
}

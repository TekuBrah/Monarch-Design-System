import './Banner.css'

/**
 * Gate 102 (proposed R102-8). The tones the banner offers. Only `error` today:
 * the one Teku has drawn. Adding a tone later widens the union, which is not a
 * breaking change.
 */
export type BannerTone = 'error'

export interface BannerProps {
  /** Paints the fill. `error` binds Figma `surface/error/default`. Required:
   *  a banner has no neutral resting state to default to. */
  tone: BannerTone
  /** The first line ("Warning" in the drawn block). */
  title: string
  /** The second line ("High-Risk Transfer"), set apart from the title by
   *  Figma's 24px paragraph spacing. Omit it for a one-line banner. */
  description?: string
  id?: string
  className?: string
}

/**
 * A solid hue block holding a short, centred statement in heading type.
 *
 * Figma: the case-study high-risk modal's `Frame 341` (`801:4359`, inside the
 * Bottom Sheet `801:4352`). It is a raw frame, not an instance of any DS
 * component. Its anatomy is not `InlineMessage`'s (Gate 102 REPORT §3): no
 * glyph, centred text, `header/h6` rather than `body/m-semibold`, one
 * statement over two paragraphs rather than a title and a body, and 16px
 * vertical padding with no frame. So it is its own component rather than an
 * `InlineMessage` tone, which would have redrawn it.
 *
 * STATIC CONTENT. No role, no live region, never takes focus: the words carry
 * the meaning and are read in order, as two paragraphs. A consumer showing one
 * in response to an event wraps it in its own `role="alert"` container.
 */
export function Banner({ tone, title, description, id, className }: BannerProps) {
  return (
    <div id={id} className={['mn-banner', `mn-banner--${tone}`, className].filter(Boolean).join(' ')}>
      <p className="mn-banner__title type-header-h6">{title}</p>
      {description && <p className="mn-banner__description type-header-h6">{description}</p>}
    </div>
  )
}

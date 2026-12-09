import { Icon } from '../Icon'
import { Link } from '../Link'
import { ProgressStepper } from '../ProgressStepper'
import './HeaderDefault.css'

export interface HeaderDefaultProps {
  title?: string
  /** Gate 97 (G65, Decision 32 = A): a second run of the title, drawn in
   *  `--mapped-text-primary-default` (Figma `text/primary/default`) after
   *  `title` with exactly one space between: `title="Send"
   *  titleAccent="Ethereum"` reads "Send Ethereum". It sits inside the title
   *  span, so the ellipsis still applies to the whole line. Ignored by the
   *  `isProgressStepper` variant, which renders no title. */
  titleAccent?: string
  /** Gate 124 (v2.20.0; MVP R123-2 / R123-3): the element the title renders
   *  as. `'span'`, the default, is the v2.19.0 markup byte for byte. `'h1'`
   *  renders `<h1 tabIndex={-1}>` with the same classes, so a screen can make
   *  its header's title the page heading and move focus there on a route
   *  change: focusable by script only, never in the Tab order, and drawn with
   *  no focus outline. The heading holds the title and `titleAccent` only; the
   *  subtitle stays a sibling. Opt in once per screen. A screen that renders
   *  its own `<h1>`, or a header inside a sheet or dialog (which has its own
   *  heading), leaves it `'span'`. No heading is rendered when there is no
   *  text (`title` and `titleAccent` both empty), and `isProgressStepper`
   *  ignores it, as it renders no title. */
  titleAs?: 'span' | 'h1'
  subtitle?: string
  hasSubtitle?: boolean
  isProgressStepper?: boolean
  currentStep?: number
  totalSteps?: number
  /** Forwarded to the nested `ProgressStepper`, alongside `currentStep`/
   *  `totalSteps`. Omit to use its `Step X of Y` fallback. */
  stepperAriaLabel?: string
  actionLabel?: string
  onAction?: () => void
  onBack?: () => void
  className?: string
}

export function HeaderDefault({
  title = 'Title',
  titleAccent,
  titleAs = 'span',
  subtitle = 'Subtitle',
  hasSubtitle = true,
  isProgressStepper = false,
  currentStep = 1,
  totalSteps = 7,
  stepperAriaLabel,
  actionLabel,
  onAction,
  onBack,
  className,
}: HeaderDefaultProps) {
  // A heading needs text: an empty `title` with no accent stays the v2.19.0 span.
  const isHeading = titleAs === 'h1' && Boolean(title || titleAccent)
  const TitleTag = isHeading ? 'h1' : 'span'

  return (
    <header className={['mn-header-default', className].filter(Boolean).join(' ')}>
      <button
        type="button"
        className="mn-header-default__back"
        aria-label="Back"
        onClick={onBack}
      >
        <Icon name="arrow_back" size="m" />
      </button>

      <div className="mn-header-default__center">
        {isProgressStepper ? (
          <>
            {hasSubtitle && (
              <span className="mn-header-default__subtitle type-body-caption-semibold">
                {subtitle}
              </span>
            )}
            <ProgressStepper totalSteps={totalSteps} currentStep={currentStep} ariaLabel={stepperAriaLabel} />
          </>
        ) : (
          <>
            <TitleTag
              className="mn-header-default__title type-body-m-semibold"
              tabIndex={isHeading ? -1 : undefined}
            >
              {title}
              {titleAccent ? (
                <>
                  {' '}
                  <span className="mn-header-default__title-accent">{titleAccent}</span>
                </>
              ) : null}
            </TitleTag>
            {hasSubtitle && (
              <span className="mn-header-default__subtitle type-body-caption">{subtitle}</span>
            )}
          </>
        )}
      </div>

      <div className="mn-header-default__action">
        {actionLabel && (
          <Link
            label={actionLabel}
            appearance="default"
            size="m"
            iconBefore={null}
            iconAfter={null}
            onClick={e => {
              e.preventDefault()
              onAction?.()
            }}
          />
        )}
      </div>
    </header>
  )
}

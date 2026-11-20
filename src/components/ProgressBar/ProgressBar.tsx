import './ProgressBar.css'

export type ProgressBarSize = 's' | 'm'

/**
 * `default` — the success surface (`--mapped-surface-success-default`), exactly as
 * v2.16.0. `green` — a fill that clears 3:1 against its own track in BOTH themes
 * (Gate 110, Decision 54 = B): `--brand-green-600` in light, `--brand-green-400`
 * (Figma's own binding) in dark. Built for a bar sitting on a card such as the
 * level card; the default's `#226e3a` is only 2.42:1 on the dark track.
 */
export type ProgressBarVariant = 'default' | 'green'

export interface ProgressBarProps {
  /** Fill amount, 0–100. Drives the bar width and the default `%` label. */
  value: number
  size?: ProgressBarSize
  /** Fill colour. Default `'default'` renders exactly as before; `'green'` adds
   *  `mn-progress-bar--green` and nothing else. */
  variant?: ProgressBarVariant
  /** Show the label row above the bar (percentage + current/total). Default true. */
  showLabels?: boolean
  /** Overrides the left `%` label. Defaults to `${Math.round(value)}%`. */
  percentageLabel?: string
  /** Right-side readout — e.g. current `3` of total `10`. */
  current?: string
  total?: string
  id?: string
  className?: string
  /** Accessible name for the bar (the visual labels aren't wired as the name). */
  ariaLabel?: string
}

export function ProgressBar({
  value,
  size = 's',
  variant = 'default',
  showLabels = true,
  percentageLabel,
  current,
  total,
  id,
  className,
  ariaLabel,
}: ProgressBarProps) {
  const pct = Math.max(0, Math.min(100, value))
  const labelType = size === 'm' ? 'type-body-m' : 'type-body-caption'
  const pctType = size === 'm' ? 'type-body-m-medium' : 'type-body-caption'
  const hasReadout = current != null || total != null
  const pctText = percentageLabel ?? `${Math.round(pct)}%`
  // Fallback accessible name, mirroring ProgressRing's `ariaLabel ?? ...` pattern:
  // a bare role="progressbar" with no name is an axe violation, and the visual
  // labels are not wired as the name. Enriched with the current/total readout
  // when one is present, since that is ProgressBar's analogue of Ring's caption.
  const readoutText = hasReadout ? `${current ?? ''} of ${total ?? ''}`.trim() : ''
  const fallbackLabel = readoutText ? `${pctText}, ${readoutText}` : pctText

  return (
    <div
      className={['mn-progress-bar', `mn-progress-bar--${size}`, variant === 'green' && 'mn-progress-bar--green', className]
        .filter(Boolean)
        .join(' ')}
      id={id}
    >
      {showLabels && (
        <div className="mn-progress-bar__labels">
          <span className={`mn-progress-bar__pct ${pctType}`}>
            {pctText}
          </span>
          {hasReadout && (
            <span className={`mn-progress-bar__readout ${labelType}`}>
              <span className="mn-progress-bar__current">{current}</span>
              <span className="mn-progress-bar__slash" aria-hidden="true">/</span>
              <span className="mn-progress-bar__total">{total}</span>
            </span>
          )}
        </div>
      )}
      <div
        className="mn-progress-bar__track"
        role="progressbar"
        aria-valuenow={Math.round(pct)}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={ariaLabel ?? fallbackLabel}
      >
        <div className="mn-progress-bar__fill" style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}

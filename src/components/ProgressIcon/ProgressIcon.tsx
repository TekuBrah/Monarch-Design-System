import React from 'react'
import './ProgressIcon.css'

/* Gate 108 (v2.16.0, R108-6). A 40px icon badge ringed by a progress arc — the
   App Guide task row's leading slot (casestudy_02 `icon object` 936:9183).

   Drawn: no fill; a 24px glyph at inset 8 in `icon/subtle/default`; a 4px track
   (`surface/subtle/default`) and a 4px arc (`Green/400`) with BUTT ends that
   starts at 12 o'clock and runs clockwise. 40px is the one drawn size.

   Why it is not IconObject (a filled hue disc with a white glyph) and not
   ProgressRing (a 270deg gauge with a caption, an amount ladder and a 0-100
   value): see docs/component-tokens.md, Progress Icon.

   The value is a COUNT and a total ("3 of 6"), not a 0-1 fraction: the
   fraction would lose the 6, and the accessible value is the count. */

export interface ProgressIconProps {
  /** The glyph in the middle. `<Icon size="l" />` (24px) in the drawn case. */
  icon: React.ReactNode
  /** Completed count, clamped to [0, max]. */
  value: number
  /** Total count. `max <= 0` renders an empty ring. */
  max: number
  /** Present: the badge is a named `progressbar` (valuemin 0, valuemax `max`,
      valuenow `value`, valuetext "<value> of <max>"). Absent: decorative and
      `aria-hidden` — the drawn case, where a visible caption already reads
      "3 of 6 completed" and a second announcement would only duplicate it. */
  ariaLabel?: string
}

// viewBox 0 0 40 40; r 18 puts the 4px stroke on 16..20 of the 20-unit radius,
// i.e. an annulus with outer 40 and inner 32, exactly as drawn.
const R = 18
const CIRCUMFERENCE = 2 * Math.PI * R

function clamp(value: number, max: number): number {
  if (!Number.isFinite(value) || !(max > 0)) return 0
  return Math.min(Math.max(value, 0), max)
}

const fmt = (n: number) => String(Math.round(n * 10000) / 10000)

export function ProgressIcon({ icon, value, max, ariaLabel }: ProgressIconProps) {
  const v = clamp(value, max)
  const arc = max > 0 ? (CIRCUMFERENCE * v) / max : 0

  return (
    <div
      className="mn-progress-icon"
      role={ariaLabel ? 'progressbar' : undefined}
      aria-label={ariaLabel}
      aria-valuemin={ariaLabel ? 0 : undefined}
      aria-valuemax={ariaLabel ? max : undefined}
      aria-valuenow={ariaLabel ? v : undefined}
      aria-valuetext={ariaLabel ? `${v} of ${max}` : undefined}
      aria-hidden={ariaLabel ? undefined : true}
    >
      <svg className="mn-progress-icon__ring" viewBox="0 0 40 40" aria-hidden="true" focusable="false">
        <circle className="mn-progress-icon__track" cx="20" cy="20" r={R} fill="none" />
        {arc > 0 && (
          <circle
            className="mn-progress-icon__arc"
            cx="20"
            cy="20"
            r={R}
            fill="none"
            strokeDasharray={`${fmt(arc)} ${fmt(CIRCUMFERENCE)}`}
            transform="rotate(-90 20 20)"
          />
        )}
      </svg>
      <span className="mn-progress-icon__glyph">{icon}</span>
    </div>
  )
}

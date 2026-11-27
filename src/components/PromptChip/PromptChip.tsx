import './PromptChip.css'

/** Gate 115 (G92). The two drawn styles. */
export type PromptChipVariant = 'tinted' | 'outline'
/** Gate 115 (G92). The tinted style's two drawn fills. */
export type PromptChipTint = 'blue' | 'green'
/** Gate 115 (G92). Width behaviour: `'hug'` sizes to the label (capped at the
 *  container), `'fill'` takes the container's full width. */
export type PromptChipSizing = 'hug' | 'fill'

export interface PromptChipProps {
  /** The suggested question. It is also the button's accessible name, and the
   *  text a consumer sends when the chip is activated. */
  label: string
  /** `'tinted'` (default) is the Welcome screen's full-width suggestion
   *  (casestudy_02 1266:14409): a tinted fill, `border/default`, default text.
   *  `'outline'` is the follow-up suggestion under an answer (1266:14410): no
   *  fill, `border/primary/default`, primary text. */
  variant?: PromptChipVariant
  /** The tinted fill. `'blue'` (default) binds `--mapped-surface-primary-tint`
   *  (Figma `Blue/50`), `'green'` binds `--mapped-surface-success-tint` (Figma
   *  `Green/100`). Ignored by `'outline'`: the class is not emitted, so an
   *  outline chip renders the same markup whatever this says. */
  tint?: PromptChipTint
  /** `'hug'` (default) or `'fill'`. Figma draws tinted chips filling a 343
   *  column and outline chips hugging their label; the two are independent. */
  sizing?: PromptChipSizing
  onClick?: () => void
  id?: string
  className?: string
}

/**
 * PromptChip — a suggested question the user can send with one tap.
 *
 * Figma: `chips_prompt`, main component 1087:11908, authored inside the
 * case-study section `1266:14407` ("Monarch Assistant"), instanced on the
 * Steward sheet. Not a DS-file component.
 *
 * A plain `<button>`: it is NEVER a toggle (no `aria-pressed`; that is
 * `ToggleChip`) and NEVER dismissible (that is `FilterChip`). The label wraps;
 * Figma draws one chip wrapping to two lines (48 tall).
 *
 * States: Figma draws no hover or pressed state, and the DS rule is that an
 * undrawn state is never added silently, so none is (Gate 115 fork F6). Focus
 * is the DS keyboard ring, `:focus-visible` only.
 */
export function PromptChip({
  label,
  variant = 'tinted',
  tint = 'blue',
  sizing = 'hug',
  onClick,
  id,
  className,
}: PromptChipProps) {
  return (
    <button
      type="button"
      id={id}
      onClick={onClick}
      className={[
        'mn-prompt-chip',
        `mn-prompt-chip--${variant}`,
        variant === 'tinted' && `mn-prompt-chip--${tint}`,
        sizing === 'fill' && 'mn-prompt-chip--fill',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <span className="mn-prompt-chip__label type-body-sm">{label}</span>
    </button>
  )
}

import { describe, it, expect } from 'vitest'
import { readGlobals, environment, resolveToken } from './tokenCss'

/* Gate 115 (v2.18.0, R115-T1) — the three mapped tints the Steward parts bind.

   LIGHT is Figma's own binding, asserted as STRUCTURE (the alias → brand chain),
   not as a hex — a hex pin would restate the token source (tokens.test.ts,
   "Deliberate exclusions"). DARK has no Figma value: the brand primitives are a
   single-mode collection. The dark steps are PROPOSED (Teku to rebind in Figma)
   and are asserted only to flip and to be declared; their contrast is asserted
   where they are consumed (PromptChip, ChatBubble). */

const GLOBALS = readGlobals()
const LIGHT = environment(GLOBALS, 'light')
const DARK = environment(GLOBALS, 'dark')

const FIGMA: [string, string, string][] = [
  ['--mapped-surface-primary-tint', '--alias-primary-50', '--brand-blue-50'], // Figma Blue/50
  ['--mapped-surface-success-tint', '--alias-success-100', '--brand-green-100'], // Figma Green/100
  ['--mapped-surface-neutral-tint', '--alias-neutral-50', '--brand-slate-50'], // Figma Slate/50
]

describe('mapped tints (R115-T1)', () => {
  it.each(FIGMA)('%s is bound in light to Figma\'s binding, through the alias layer', (token, alias, brand) => {
    expect(LIGHT.get(token)).toBe(`var(${alias})`)
    expect(LIGHT.get(alias)).toBe(`var(${brand})`)
  })

  it.each(FIGMA)('%s is declared in dark, through the alias layer, and flips', (token) => {
    expect(DARK.get(token)).toMatch(/^var\(--alias-[a-z]+-\d+\)$/)
    expect(DARK.get(token)).not.toBe(LIGHT.get(token))
    expect(resolveToken(token, DARK)).not.toBe(resolveToken(token, LIGHT))
  })
})

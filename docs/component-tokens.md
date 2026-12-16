# Component token mappings

Documents the exact variant → token mapping used in each component. Captured
faithfully from Figma; inconsistencies in the source design are preserved as-is.

---

## v1.9.0 — brand gradient: endpoint colours, positions composed by the consumer

`--mapped-gradient-primary-stops` is **gone**, replaced by two endpoint tokens.
It is not a rename and not a split of one value into two halves of the same
thing: the combined token carried *composition* (`0%`, `100%`) alongside the
*contract* (the two colours), and only the contract survives.

| | value |
|---|---|
| was (v1.8.0) | `--mapped-gradient-primary-stops: var(--mapped-surface-primary-default) 0%, var(--mapped-surface-information-default) 100%` |
| now | `--mapped-gradient-primary-from: var(--mapped-surface-primary-default)` |
| | `--mapped-gradient-primary-to: var(--mapped-surface-information-default)` |

**The consumption pattern:**

```css
background: linear-gradient(
  <angle>,
  var(--mapped-gradient-primary-from) <pos>,
  var(--mapped-gradient-primary-to)   <pos>);
```

The v1.8.0 band is reproduced exactly by `0deg` / `0%` / `100%`. Neither token is
usable as a bare `background` value, and neither is a stop list — each is one
colour. That is the point.

### Why the positions are excluded, not just the angle

v1.8.0 took the angle out on the argument that **direction is a property of the
thing being painted, not of the brand**. Position is composition by the identical
argument, and the argument does not weaken when applied to it:

- A header band wants the two colours edge to edge (`0%` → `100%`). A card wash
  wants the second colour to arrive early and hold (`0%` → `40%`). A progress
  fill wants a short ramp at one end (`60%` → `100%`). All three are the same
  brand fact painted differently.
- Shipping `0%, 100%` inside the token left every one of those consumers exactly
  the two moves v1.8.0 already rejected for the angle: restate both colours by
  hand at the positions it needs — which means reaching past the mapped layer
  into brand primitives, the precise bypass this tier exists to close — or
  overlay a second gradient and lose the single source of truth.

So the split is not "one token became two for tidiness". **Colour is the
contract; angle and both stop positions are the consumer's.** A consumer that
needs different placement now changes only the thing that is genuinely its own,
and the brand colours stay in one place.

The two-token shape is what makes that possible. A single token holding
`colourA, colourB` with the positions stripped would still force both colours to
be consumed together in source order, so a consumer wanting only the second
colour — a solid fill matching the band's end — would have no way to name it.
`--mapped-gradient-primary-to` is independently referenceable.

**Resolved value, both themes** (identical — both endpoints are theme-invariant
hue surfaces, per v1.7.0's ruling): `from` `#0358cc`, `to` `#006789`.

**Contrast of `--mapped-text-primary-on-color` (`#ffffff`) at the worst point of
the ramp: 6.36, at the `to` endpoint** (`#006789`). The `from` endpoint measures
6.42. The worst point is an **endpoint, not the midpoint** — sampling the
midpoint flatters the figure to 6.43 and hides the true worst case. AA at every
size. Unchanged from v1.8.0: the colours did not move, only what the token
carries alongside them.

### Mechanics and the guard rails

The **source JSON is unchanged**, deliberately.
`design-tokens/Brand/Value.json` still reads
`linear-gradient(0deg, {primary} 0%, {information} 100%)` — the faithful Figma
value. The angle and the positions are discarded by the **emitter**, exactly as
v1.8.0 established for the angle. Editing the source to strip them would break
re-export fidelity: Token Studio would restore them on the next pull, and the
discrepancy would look like a regression rather than a design decision.

`build-gradients.mjs` splits the angle off on the first comma as before, then
splits the remaining stop list on commas and requires **exactly two** stops.
Both splits run on the *source* value, whose stops are `{family}` references with
no nested parentheses, so a plain comma split is exact there — it would **not**
be exact after resolution, once the values hold `var(…)` calls. Each stop is
matched as `{family} [position]`; the position is captured only so the log line
can name what it discarded.

Three hard exits guard the brand path, all of them guarding against *silent*
failure rather than visible breakage:

| condition | why it must exit rather than warn |
|---|---|
| stop count ≠ 2 | An endpoint pair cannot carry a mid-stop. Dropping a third stop silently would ship a two-colour band where a three-colour one was authored, and nothing downstream could tell. |
| a `linear-gradient(` wrapper survives into an endpoint | Every consumer would emit `linear-gradient(<angle>, linear-gradient(…) <pos>, …)` — invalid, and dropped silently by CSS. |
| a bare comma survives into an endpoint | Two colours would ship under one endpoint name. It still reads as a valid two-stop fragment at every consumer, so it fails silently. The check exempts a functional value (`color-mix(…)`), whose commas are internal. |

The existing per-kind post-condition is unchanged: leftover hex in a `brand`
value, a leftover `{ref}` in a `scrim` value, a `{family}` naming a mapped
surface that does not exist, or a missing/unrecognised `kind` all still exit 1.

`gradients.ts` exposes a brand entry as `fromVar` / `fromValue` / `toVar` /
`toValue`, **not** `stopsVar` / `stopsValue` and **not** `mappedVar` /
`mappedValue`. Under `as const` that makes both
`gradients['primary-default'].stopsVar` and `.mappedVar` compile errors — the
same enforcement idiom `var` already uses to keep brand entries off the static
tier. A consumer cannot reach for a combined var that no longer exists.

### The `as const` enforcement does NOT cover the showcase — measured

The compile-error claim above is real but **narrower than it reads**. It holds
for direct property access: `gradients['primary-default'].stopsVar` does not
type-check, and `dist/tokens/gradients.d.ts` confirms the field is gone.

It does **not** protect `showcase/App.tsx`, which reads the map through a cast —
`Object.entries(gradients) as [string, GradientToken][]` — against a **hand-written**
local union. The cast discards the real type, so the union can name fields that no
longer exist and nothing objects.

Measured during this gate, not assumed: `showcase/App.tsx` was temporarily
reverted to its v1.8.0 shape (5 occurrences of `stopsVar`, all naming a token
removed from `gradients`) and **`npx tsc -b --force` exited 0**. The showcase
would have rendered `background: linear-gradient(0deg, var(undefined))` — the
exact failure the v1.8.0 entry records `GradientCard` already shipping once, on
`main`, undetected.

**So a token rename must update the showcase by hand; no gate catches it.** The
unit suite does not cover the showcase either, and `build:lib` does not compile
it. Dropping the cast and letting `GradientCard` take the real `Gradients` type
would close this, and is left as a separate change rather than smuggled into a
token gate.

*(A first attempt at this measurement read `echo $?` after piping `tsc` into
`tail`, which reports the exit status of `tail`. That number was discarded and
the test re-run unpiped; the figure above is from the re-run.)*

### Placement — `*`, not `:root`, and no dark block

Both endpoints are declared **once each, on the universal selector `*`**, in the
same block the v1.8.0 token occupied. There is deliberately no `:root`
declaration and no `[data-theme="dark"]` block, and this is not the dark-mode
omission `CLAUDE.md` warns about elsewhere:

- A custom property that references another is substituted **where it is
  declared**. A `:root` declaration would bake in `:root`'s values, so a
  `data-theme` set anywhere below `:root` would have no effect on it.
  `ToastMobile` sets `data-theme="dark"` on a **descendant div** — exactly that
  case.
- Both endpoints resolve through theme-invariant hue surfaces
  (`--mapped-surface-primary-default` → `--alias-primary-600` and
  `--mapped-surface-information-default` → `--alias-information-700`, identical
  bindings in the light and dark blocks). A dark block would only be a second
  place to drift.

### Consumers

**Zero component consumers, before and after** — verified by full-repo grep
excluding `node_modules` and `.git`, and separately against the built
`dist/index.css`. The `Toast` / `ToastMobile` hits are comments that explicitly
decline the token, and were updated to name the new pair. The only rendering that
consumes it is the Foundations → Gradients showcase card, which composes
`linear-gradient(0deg, var(--…-from) 0%, var(--…-to) 100%)` — that line *is* the
documented pattern, and the card now labels the swatch with both endpoint names.

---
## v1.8.0 — brand gradient: colour stops, angle composed by the consumer

> **⚠️ SUPERSEDED BY v1.9.0 — this entry describes a token that no longer exists.**
> `--mapped-gradient-primary-stops` was itself replaced, by the endpoint pair
> `--mapped-gradient-primary-from` / `-to`. Everything below is kept as the
> record of *why the angle came out*; the argument generalised, and v1.9.0 took
> the stop positions out on the identical reasoning. Read the v1.9.0 entry above
> for what is actually on disk. Nothing below should be used as a reference for
> current consumption.

`--mapped-gradient-primary-default` is **gone**, replaced by
`--mapped-gradient-primary-stops`. It is not a rename: the value changed shape.

| | value |
|---|---|
| was | `linear-gradient(0deg, var(--mapped-surface-primary-default) 0%, var(--mapped-surface-information-default) 100%)` |
| now | `var(--mapped-surface-primary-default) 0%, var(--mapped-surface-information-default) 100%` |

**The consumption pattern:**

```css
background: linear-gradient(<angle>, var(--mapped-gradient-primary-stops));
```

The token is not usable as a bare `background` value any more, and that is the
point — it is a stop list, not a gradient, and CSS will drop the declaration if
it is used as one.

### Why the angle is deliberately not in the token

Direction is a property of the **thing being painted**, not of the brand. A
header band, a card wash, and a progress fill all legitimately want different
angles out of the same two brand colours. Baking `0deg` into the token gave a
consumer wanting any other direction exactly two moves, and both are worse than
the split:

1. Restate both stops by hand at the angle it wants — which means reaching past
   the mapped layer into brand primitives. That is the precise bypass the mapped
   gradient tier was created to close, so the token's own shape was pushing
   consumers into the violation it exists to prevent.
2. Overlay a second gradient to fake the direction — extra paint, and the two
   stops silently stop being a single source of truth.

Splitting the angle out removes both. The stops stay the single brand fact; the
angle stays with whatever is doing the painting.

**Resolved value, both themes** (identical — both stops are theme-invariant hue
surfaces, per v1.7.0's ruling): `#0358cc` at 0% → `#006789` at 100%.

### Mechanics and the guard rails

`build-gradients.mjs` splits the source value on its **first comma**, discards
the angle, and logs that it did so. The split is applied to the *source* value,
where a brand entry's stops are `{family}` references containing no nested
parentheses — so a first-comma split is exact there. It would **not** be exact
after resolution, once the stops hold `var(…)` calls; do not move it later.

`-default` is dropped from the emitted variable name, because a gradient has no
interaction-state axis — the suffix is inherited from the surface naming, not
meaningful here. The **source key stays `primary-default`** so a fresh Token
Studio export still matches it. Two source entries colliding onto one emitted
name after that drop is a hard exit, not a silent last-writer-wins.

The per-kind post-condition gained a case: a `brand` value that still carries a
`linear-gradient(` wrapper exits 1. Without it, a failed split would ship a token
that produces `linear-gradient(<angle>, linear-gradient(…))` at every consumer —
invalid, and dropped silently by CSS, which is the failure mode this layer keeps
being bitten by.

`gradients.ts` exposes a brand entry as `stopsVar` / `stopsValue`, **not**
`mappedVar` / `mappedValue`. Under `as const` that makes
`gradients['primary-default'].mappedVar` a compile error — the same enforcement
idiom `var` already uses to keep brand entries off the static tier.

### Consumers

**Zero, before and after.** Verified by full-repo grep excluding `node_modules`
and `dist`: every hit was the declaration itself, generated metadata, docs prose,
or the `Toast` / `ToastMobile` comments that explicitly say *not* to use it. The
only rendering that changed is the Foundations → Gradients showcase card, which
was **already broken on `main`** — `GradientCard` read `token.var`, which a brand
entry has never had, so it painted `background: var(undefined)` and rendered two
empty tiles. It now composes the documented pattern at `0deg`.

---

## v1.5.0 — dark-mode token layer corrections

**40 mapped colour tokens changed, all dark-theme only except 2.** Nothing here
is a component change: the fix layer was `design-tokens/Mapped/Dark.json` plus one
line of `design-tokens/Alias/Alias.json`, then regenerate. `build-mapped.mjs`
applies **no value transform** — it only rewrites `{Group.Step}` to
`var(--alias-<group>-<step>)` — so a wrong dark value is always a source-data
defect, never a generator defect.

Contrast measured against `--mapped-surface-page` (`#ffffff` light, `#000000`
dark). Darker in-theme surfaces move these figures by under 0.2 CR.

### Cluster 1 — pressed states that never flipped (18 tokens)

Every `-pressed` accent token authored step `700` in **both** themes, so it never
flipped at all. On white that is CR 5.8–11.9; on black it collapsed. Dark steps
were chosen by contrast measurement, not by symmetry with the light value. All 18
now clear AA 4.5.

| Family | dark before | dark after | CR |
|---|---|---|---|
| Interactive | `700 #382e6b` | `200 #bfb8e0` | **1.77 → 11.15** |
| Primary | `700 #024299` | `300 #68a8ff` | **2.24 → 8.63** |
| Error | `700 #8d2f31` | `400 #ef7275` | **2.58 → 7.33** |
| Information | `700 #006789` | `400 #33bdea` | **3.30 → 9.61** |
| Success | `700 #226e3a` | `400 #60c680` | **3.36 → 9.89** |
| Warning | `700 #99532b` | `400 #ffa16c` | **3.63 → 10.57** |

× `text` / `icon` / `border`. `--mapped-text-interactive-default-pressed` at CR
1.77 was effectively invisible.

**The 6 `surface-*-default-pressed` tokens also never flip and were deliberately
left alone.** On a filled surface the press state going darker is coherent in
both themes, and its `on-color` white text sits at CR 9.37. Not a defect.

### Cluster 2 — Primary and Interactive default/hover (12 tokens)

The `500 → 600` dark swap darkens an already-dark blue and purple.

| Token | dark before | dark after | CR |
|---|---|---|---|
| `{text,icon,border}-primary-default` | `600 #0358cc` | `500 #046eff` | 3.27 → **4.68** |
| `{text,icon,border}-primary-default-hover` | `500 #046eff` | `400 #368bff` | 4.68 → **6.29** |
| `{text,icon,border}-interactive-default` | `600 #4b3e8e` | `400 #7e71c1` | 2.38 → **5.02** |
| `{text,icon,border}-interactive-default-hover` | `500 #5e4db2` | `300 #9e94d1` | 3.18 → **7.61** |

Primary pivots on 500. Interactive needed an extra step because the Purple ramp is
darker at equal steps — 500 reaches only 3.18.

### ⚠️ Success, Warning, Information and Error default/hover were DELIBERATELY NOT CHANGED

They use the same `500 → 600` dark swap, and it **improves** contrast for those
hues, because they are bright at 500 and the black page gives them room:

| Token | light CR | dark CR |
|---|---|---|
| `--mapped-icon-warning-default` | 2.34 | **5.86** |
| `--mapped-icon-success-default` | 2.56 | **5.39** |
| `--mapped-icon-information-default` | 2.61 | **5.32** |
| `--mapped-icon-error-default` | 3.64 | **3.93** |

"Correcting" these to lighter steps would **regress** contrast. This exclusion is
intentional. Do not undo it.

A consequence worth naming: the original defect report claimed `TrendIndicator`
tokens flip the wrong way. They do not — `TrendIndicator` has no tokens of its
own, consumes `--mapped-{icon,text}-{success,error,subtle}-default`, has no
pressed state, and therefore **measures better in dark than in light**.

### Cluster 3a — one alias misbinding, four collapses (4 tokens)

`Alias.json` bound `Surface.500 → {Gray.400}`, the same brand step as
`Surface.400`, leaving `Gray.500` (`#bdbdbd`) unreferenced. Now `{Gray.500}`.
Reach was **wider than the two border tokens the defect was reported against** —
it also touched a surface token, in light mode:

| Token | theme | before | after |
|---|---|---|---|
| `--mapped-surface-default-pressed` | light | `#cacaca` | `#bdbdbd` |
| `--mapped-border-subtle-default` | dark | `#cacaca` | `#bdbdbd` |
| `--mapped-border-subtlest-default` | dark | `#cacaca` | `#bdbdbd` |
| `--mapped-border-subtlest-hover` | light | `#cacaca` | `#bdbdbd` |

All four were **collapsed sibling states with no visible feedback**, now distinct:

| Family / theme | before | after |
|---|---|---|
| `border-subtlest` light (default/hover) | `#cacaca` = `#cacaca` | `#cacaca` / `#bdbdbd` |
| `border-subtlest` dark | `#cacaca` = `#cacaca` | `#bdbdbd` / `#cacaca` |
| `border-subtle` dark | `#cacaca` = `#cacaca` | `#bdbdbd` / `#cacaca` |
| `surface-default` light (hover/pressed) | `#cacaca` = `#cacaca` | `#cacaca` / `#bdbdbd` |

These are the only two tokens in the release that change in **light** theme.

### Cluster 3b — subtle/subtlest tier collapse in dark (6 tokens)

The entire `subtle` and `subtlest` ladders were byte-identical in dark at all
three states, for both text and icon — 12 tokens resolving to 3 values. Fixed by
shifting `subtlest` one step darker at each state; `subtle` untouched.

| State | subtle (dark) | subtlest before | subtlest after |
|---|---|---|---|
| default | `#8695a7` 6.87 | `#8695a7` 6.87 | **`#6b7786` 4.61** |
| hover | `#9eaab9` 8.90 | `#9eaab9` 8.90 | **`#8695a7` 6.87** |
| pressed | `#cfd5dc` 14.20 | `#cfd5dc` 14.20 | **`#b6bfca` 11.29** |

Hierarchy now correct at every state (subtle out-contrasts subtlest), all six
values ≥ AA 4.5.

**Source inconsistency recorded rather than rationalised.** The reported
rationale was that `subtlest` darkening from light→dark is a typo, since every
sibling Neutral token lightens. That observation is factually correct but leads to
the wrong fix: lightening `subtlest` past `subtle` inverts the tier hierarchy and
makes the lowest-emphasis tier the most prominent. On a black page a *darker*
slate is *lower* contrast, so the lowest-emphasis tier legitimately moves opposite
to its siblings. The hierarchy binds over ramp symmetry.

### `--gradient-surface` — the mapped gradient pair is now surface-parameterised

`--mapped-gradient-subtle` / `-default` previously pinned their stops to
`--mapped-surface-page`, leaving a measurable seam over any other surface
(Δ6/channel light, Δ19/channel dark over `--mapped-surface-subtlest-default`).
They now resolve through a new indirection token:

```css
--gradient-surface: var(--mapped-surface-page);   /* default */
```

Set `--gradient-surface` on any scoping element and the scrim fades into that
surface instead. With no override the pair resolves **character-identically** to
its previous emitted values, verified in both themes.

**The pair is declared on `*`, not on `:root`, and that is load-bearing.** A
custom property that references another custom property is substituted where it is
**declared**, not where it is used. Declared on `:root` it baked in `:root`'s
`--gradient-surface` and descendants inherited the already-resolved string, so
overriding lower down did nothing — measured, both themes, the `:root` form did
not respond at all. Two costs, accepted and documented rather than fixed:

1. The pair recomputes per element.
2. `--mapped-gradient-*` can **no longer** be overridden at an ancestor and
   inherited down. `--gradient-surface` is the supported override point.

---

## Badge

**Figma node:** 108:315  
**Source file:** `xhA5ARVgSeD3gA41lYDqST` · **frame:** `108:199`  
**Reference:** https://atlassian.design/components/badge/usage

A visual indicator for numeric values (tallies, counts, scores).

### Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `appearance` | `BadgeAppearance` | `'default'` | See table below |
| `type` | `'default' \| 'dot'` | `'default'` | `dot` = 12px circle, no label |
| `label` | `string` | `'25'` | Only rendered when `type="default"` |

### Appearance → token mapping

| appearance | background token | text token | notes |
|---|---|---|---|
| `default` | `--mapped-surface-subtle-default` | `--mapped-text-default-default` | Light/dark aware |
| `primary` | `--mapped-surface-primary-default` | `--mapped-text-on-color-heading` | White text on blue fill |
| `inverted` | `--mapped-surface-page` | `--mapped-text-primary-default` | Blue text on page bg — inverts primary |
| `important` | `--mapped-surface-error-default` | `--mapped-text-on-color-heading` | White text on red fill |
| `added` | `--alias-success-100` | `--mapped-text-success-default-pressed` | Alias layer (not mapped) — no dark-mode flip. Label prefixed with `+` |
| `removed` | `--alias-error-100` | `--mapped-text-error-default-press` | Alias layer (not mapped) — no dark-mode flip. Label prefixed with `−` |
| `dark` | `--brand-slate-600` | `--mapped-text-on-color-heading` | Brand layer — intentionally static, no dark-mode flip |

### Geometry tokens

| Property | Token | Resolved value |
|---|---|---|
| Border radius | `--brand-scale-200` | 8px |
| Horizontal padding | `--brand-scale-200` | 8px (Figma specifies 6px / `space.075`; no 6px token exists — nearest used) |
| Vertical padding | `0` | — |
| Dot width/height | `--brand-scale-300` | 12px |

### Typography

`.type-body-sm` — Poppins Regular 14px, line-height from `--responsive-font-copy-body-sm-line-height`

### Known Figma inconsistencies

- **`Dar` appearance in Figma**: The dot variant of `dark` is named `Dar` in Figma (typo). Normalised to `dark` in code.
- **`added` / `removed` backgrounds**: Figma maps to raw brand color (`green/100`, `red/100`). No `--mapped-surface-success-subtlest` or `--mapped-surface-error-subtlest` exists in the mapped layer, so `--alias-success-100` / `--alias-error-100` are used. These will not flip in dark mode.
- **`dark` background**: Uses `--brand-slate-600` directly (no mapped surface token for slate). Intentionally static.
- **Padding gap**: Figma `space.075` = 6px has no token equivalent. `--brand-scale-200` (8px) used instead.

---

## Button

**Figma frame:** `148:986`  
**Figma nodes read:** `12:86` (M/Primary/Default), `113:591` (S/Primary/Default), `140:6652` (Icon Button M/Primary/Default)

An action trigger. Three visual variants, three sizes.

**Dark mode is not a separate `appearance`.** Figma's "Inverse" appearance *is*
the dark-mode look — so the component carries no `appearance` prop. It defines
its `--btn-*` vars from the light (default) token families, and re-maps them
under `[data-theme="dark"]` to the on-color / alpha-wash treatment. A plain
`<Button variant="secondary" />` renders correctly in both modes; to show the
"inverse" look, place it inside a `[data-theme="dark"]` context (e.g. the
showcase's dark panel, or `ToastMobile`'s action slot on its colored surface).

### Inverse on a coloured surface — composition, no prop (Gate 108, R108-8)

Flow 2's Wealth Wisdom spotlight draws `Type=Primary, Appearance=Inverse,
Size=S` stretched to 311 × 28 on a `Green/500` card (`casestudy_02` `945:8432`,
local copy `1201:13128`). **No `variant="inverse"` and no `appearance` axis were
added**: either would make a second route to a look this component has already
ruled is the dark context, and the ruling has two shipped precedents
(`ToastMobile`, `InlineMessage tone="ai"`'s actions region). The composition is:

```tsx
<div data-theme="dark" /* a flex column, so the button stretches */>
  <Button variant="primary" size="s" label="See budgets" onClick={…} />
</div>
```

The showcase's Button section renders it on `--brand-green-500` in all four
states. In that context the primary button resolves (theme-invariant, identical
in light and dark, and equal to Source A's Inverse / S / Primary states
`164:1785` / `164:1824` / `164:1828`):

| state | fill | label |
|---|---|---|
| rest | `--mapped-surface-interactive-on-color` `#ffffff` | `--brand-blue-600` `#0358cc` — 6.42:1 |
| hover | `#e7eaed` | `--brand-blue-700` — 7.76:1 |
| pressed | `#cfd5dc` | `--brand-blue-800` — 9.14:1 |

Three things are **recorded, not fixed** (Ruling A / a default-render change):

- **The label is one step darker than Figma's** (600/700/800 against 500/600/700),
  deliberately — Figma's 500 on white is 4.4876 (CHANGELOG v1.14.0).
- **G79 — the focus ring.** It is white, 2 px, offset 2 px, exactly as Figma's
  Inverse Focus variant draws it, and on `Green/500` it is **2.56:1**, under the
  3:1 non-text bar (WCAG 1.4.11). Choosing a ring that clears it is a binding,
  which is Teku's (measured: `--brand-blue-800` would be 5.27; the mapped
  primary border 1.75 fails).
- **G80 — text-only `size="s"` pads 4 all round, Figma 4 / 12.** Source A's
  text-only S is 72 wide for "Button" (48 + 2 × 12). Fixing it changes the
  default render of every text-only small button (the MVP has 5), so it waits
  for a DS round. It is invisible once the button is stretched, as here.

The case-study local copy's fill binding (`surface/primary/default-subtle`) is
white in light and **black in dark** in this repo, so it must not be copied as
`--mapped-surface-primary-default-subtle`; the library's own Inverse variants
bind `surface/primary/default`, which is what the composition resolves.

### Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `variant` | `ButtonVariant` | `'primary'` | Figma prop: `Type`. Renamed to avoid HTML `type` collision |
| `tone` | `ButtonTone` | `'default'` | `'default'` \| `'error'`. **Added v2.5.0 (Gate 66, closes the MVP's G29).** Takes effect on `tertiary` only — see "Error tone" below |
| `size` | `ButtonSize` | `'m'` | `'s'` \| `'m'` \| `'l'` |
| `label` | `string` | `'Button'` | Visible text label |
| `leadingIcon` | `ReactNode` | — | Optional icon before label |
| `trailingIcon` | `ReactNode` | — | Optional icon after label |
| `isDisabled` | `boolean` | `false` | |
| `onClick` | `() => void` | — | |
| `previewState` | `'hover' \| 'pressed' \| 'focus'` | — | Showcase-only: forces a visual state without interaction |

### Geometry tokens

| Property | Token | Resolved value |
|---|---|---|
| Border radius | `--brand-scale-200` | 8px (confirmed from Figma) |
| Border width | `--brand-scale-25` | 1px (Figma: `--border-width/xs`; `--brand-scale-25` is our nearest 1px token) |
| Gap (icon ↔ label) | `--brand-scale-100` | 4px (confirmed from Figma) |
| Icon size | `--brand-scale-500` | 20px (Icon Button: `--brand-scale-600` = 24px) |
| S padding | `--brand-scale-100` all sides | 4px (confirmed with both-icons; text-only not separately confirmed) |
| M padding | `--brand-scale-200` (v) `--brand-scale-300` (h) | 8px / 12px (confirmed from Figma) |
| L padding | `--brand-scale-300` (v) `--brand-scale-400` (h) | 12px / 16px (inferred — not confirmed from Figma) |
| Focus outline | `--brand-scale-50` offset + width | 2px ring, 2px offset |

### Error tone (v2.5.0, Gate 66)

**How Figma models it: as neither a variant value nor a property.** The DS
file's `button` set (`148:986`) has exactly seven axes — Appearance
(`Default` | `Inverse`), Size, Type (`Primary` | `Secondary` | `Tertiary`),
State, Is Disabled, Icon left, Icon right — and no value or property name
mentions error, destructive, danger or delete. The error look exists only as an
instance override: the app file's "Delete receipt" (`casestudy_02`,
`I1266:14285;1045:11001`, Flow 9's `Receipt add and link` section, inside its
`Modal` / `Bottom Sheet`) is `Type=Tertiary, Size=L, Icon left=True`, with the
label fill overridden to `text/error/default` and the `delete` glyph's fill to
`icon/error/default`. Nothing else is overridden.

So `tone` is a separate prop (the brief's default for an ambiguous model,
following `InlineMessage`'s `tone`), and **only `tertiary` builds it** — the one
combination Figma draws. On primary/secondary `tone="error"` is ignored and the
markup is identical to `tone="default"` (tested).

| part | token | note |
|---|---|---|
| label, every state | `--mapped-text-error-default` | Figma draws the default state only; an instance override survives a State swap, so hover/pressed keep it |
| icon (`> .mn-element-wrapper`) | `--mapped-icon-error-default` | Its own rule: text/error and icon/error are **different steps** in the mapped JSON (light 600 / 500, dark 500 / 600), so the icon cannot inherit the label |
| background, border, focus, disabled | unchanged Tertiary `--btn-*` | not overridden in Figma |

**Deliberately NOT used:** `--mapped-text-error-default-hover/-pressed` and the
icon equivalents. They exist, but Figma never binds them to a button; shifting
onto them would be an inferred state. That is Teku's call if wanted.

**Hover guard.** The block declares custom properties only; hover still flows
through the single gated `@media (hover: hover)` rule, so the Gate 40 guard
covers it with no rule of its own.

**Contrast, measured in the showcase with `getComputedStyle`, both themes.** The
button sits on `Modal`'s `--mapped-surface-elevation-default`. The label is
`.type-body-sm-semibold` (14px/600), so 4.5 applies; the icon is judged at 3.0.

| cell | light | dark |
|---|---|---|
| label on elevation (rest) | `#bc3f42` on `#ffffff` **5.3463** | `#eb4f52` on `#262626` **4.1600 ❌** |
| label on page | 5.3463 | `#eb4f52` on `#000000` 5.7727 |
| icon on elevation | `#eb4f52` **3.6378** | `#bc3f42` **2.8307 ❌** |
| label on hover wash (composited over elevation) | on `#e6f1ff` 4.6820 | on `#3b3b3b` **3.0792 ❌** |
| label on pressed wash (composited over elevation) | on `#cde2ff` **4.0526 ❌** | on `#505050` **2.2165 ❌** |

Recorded, not fixed (Ruling A). Dark rest 4.16 reproduces Gate 62 §5's
"`--mapped-text-error-default`: 4.16 on dark elevation" exactly. The dark wash is
translucent, so its figures name their backdrop.

### Typography

All sizes use `.type-body-sm-semibold` — Poppins 600 / 14px / 20px lh. Confirmed from Figma for S and M; L inferred to match (size differences are achieved via padding only).

### Light mode (`:root`) — surface tokens per variant × state

| variant | state | background | border | text |
|---|---|---|---|---|
| `primary` | default | `--mapped-surface-primary-default` | `--mapped-border-primary-default` | `--mapped-text-primary-on-color` |
| `primary` | hover | `--mapped-surface-primary-default-hover` | `--mapped-border-primary-default-hover` | `--mapped-text-primary-on-color-hover` |
| `primary` | pressed | `--mapped-surface-primary-default-pressed` | `--mapped-border-primary-default-pressed` | `--mapped-text-primary-on-color-pressed` |
| `primary` | disabled | `--mapped-surface-disabled-default` | `--mapped-border-disabled-default` | `--mapped-text-disabled-on-color` |
| `secondary` | default | `transparent` | `--mapped-border-primary-default` | `--mapped-text-primary-default` |
| `secondary` | hover | `--brand-blue-50` | `--mapped-border-primary-default-hover` | `--mapped-text-primary-default-hover` |
| `secondary` | pressed | `--brand-blue-100` | `--mapped-border-primary-default-pressed` | `--mapped-text-primary-default-pressed` |
| `secondary` | disabled | `transparent` | `--mapped-border-disabled-default` | `--mapped-text-disabled-default` |
| `tertiary` | default | `transparent` | `transparent` | `--mapped-text-primary-default` |
| `tertiary` | hover | `--brand-blue-50` | `transparent` | `--mapped-text-primary-default-hover` |
| `tertiary` | pressed | `--brand-blue-100` | `transparent` | `--mapped-text-primary-default-pressed` |
| `tertiary` | disabled | `transparent` | `transparent` | `--mapped-text-disabled-default` |

Focus ring (all variants, light): `--mapped-border-primary-default` at 2px / 2px offset.

Tertiary is a **blue** ghost button (`--mapped-text-primary-default`), matching
Figma — not the neutral/gray it was before.

**Secondary/tertiary hover/press fill uses the brand blue ramp directly**
(`--brand-blue-50` / `--brand-blue-100`), *not* the shared
`--mapped-surface-primary-default-subtle-hover/-pressed` token. That shared
token is deliberately kept on the neutral `{Surface.50}` / `{Surface.200}` gray
(so it doesn't tint inputs, selects, and the ~10 other consumers), while the
buttons want the blue tint — so the buttons reference the blue directly. This
is a user-directed, buttons-only exception to the "consume mapped tokens" rule;
it's safe because dark mode overrides these to the alpha wash, so the
non-flipping brand value never reaches dark mode. **Secondary `disabled` has no
fill** (`transparent`) — it's an outlined button; only the disabled border + text show.

### Dark mode (`[data-theme="dark"]`) — token overrides per variant × state

Overrides only the vars that differ from light; everything else inherits the
light variant rule (e.g. secondary/tertiary keep transparent base fill).

| variant | state | background | border | text |
|---|---|---|---|---|
| `primary` | default | `--mapped-surface-interactive-on-color` (white) | (same as bg) | `--mapped-text-primary-default` |
| `primary` | hover | `--mapped-surface-interactive-on-color-hover` | (same as bg) | `--mapped-text-primary-default-hover` |
| `primary` | pressed | `--mapped-surface-interactive-on-color-pressed` | (same as bg) | `--mapped-text-primary-default-pressed` |
| `secondary` | default | `transparent` | `--mapped-border-interactive-on-color` (white) | `--mapped-text-primary-on-color` |
| `secondary` | hover | `--mapped-surface-alpha-hover` (white wash) | `--mapped-border-interactive-on-color-hover` | `--mapped-text-primary-on-color-hover` |
| `secondary` | pressed | `--mapped-surface-alpha-pressed` | `--mapped-border-interactive-on-color-pressed` | `--mapped-text-primary-on-color-pressed` |
| `tertiary` | default | `transparent` | `transparent` | `--mapped-text-primary-on-color` |
| `tertiary` | hover | `--mapped-surface-alpha-hover` | `transparent` | `--mapped-text-primary-on-color-hover` |
| `tertiary` | pressed | `--mapped-surface-alpha-pressed` | `transparent` | `--mapped-text-primary-on-color-pressed` |

Focus ring (dark): `--mapped-surface-interactive-on-color` (white) for all variants.
Disabled inherits the light variant's disabled tokens (they dark-flip on their own),
except `secondary`, which overrides disabled text to `--mapped-text-disabled-on-color`.
The alpha wash tokens are `--mapped-surface-alpha-hover` = `Alpha */100` and
`-pressed` = `Alpha */200` (light-based in dark, dark-based in light).

### Known Figma gaps / inferences

- **Border width**: Figma references `--border-width/xs` (1px) — no equivalent token in our system. `--brand-scale-25` (1px) used as the closest token.
- **No dedicated focus-ring token**: Figma doesn't define a focus-specific border token. `--mapped-border-primary-default` (light) and `--mapped-surface-interactive-on-color` (dark, white ring) are used for the focus outline.
- **S text-only horizontal padding**: Figma confirmed S+both-icons has `p-4px` all sides. S text-only was not separately confirmed; same 4px used throughout S.
- **L size not confirmed**: Geometry (py=12px, px=16px) inferred from the S→M progression. Verify with Figma L-size sublayer if exact spacing matters.
- **Dark-mode primary fill routed through `interactive-on-color`, not `surface-primary-default`.**
  Figma sources the dark primary's white fill from `surface/primary/default`
  (which is white in its Dark mode). We do **not** flip that shared token —
  it's consumed by 35 components, and flipping it white would repaint primary
  surfaces system-wide in dark mode. Instead the button's dark fill/border
  route through the `interactive-on-color` family, which **only** Button /
  IconButton consume (verified). Same rendered pixels (white → `#e7eaed` →
  `#cfd5dc`), zero blast radius. Approved deliberate deviation from Figma's
  literal binding.
- **RESOLVED (token layer) — the `on-color`/`interactive-on-color` dark bug that broke the old `inverse` appearance.**
  `design-tokens/Mapped/Dark.json` bound `surface.Interactive.on-color*` and
  `border.Interactive.on-color*` to `Foundations.black`, making the old inverse
  buttons render black-on-blue. Fixed those six bindings to
  `{Foundations.white}` / `{Neutral.100}` / `{Neutral.200}` (surface) and
  `{Foundations.white}` / `{Surface.100}` / `{Surface.200}` (border), matching
  Figma's Inverse-variant dark values. Zero blast radius (buttons-only family).
  Note: the broader `text.on-color.heading/body` dark bindings are still
  `Foundations.black` — not consumed by buttons, left for a separate pass.
- **Light secondary/tertiary hover/press = blue, but via the brand ramp, not the shared token.**
  The shared `surface/primary/default-subtle-hover/-pressed` stays neutral gray
  (`{Surface.50}`/`{Surface.200}`) so it doesn't tint the ~12 other consumers
  (inputs, selects, etc.). The buttons instead reference `--brand-blue-50` /
  `--brand-blue-100` directly for their light hover/press fill (user-directed,
  buttons-only). See the light-mode table note above.
- **Secondary disabled has no fill.** Figma's secondary disabled binds only
  `border/disabled/default` + `text/Disabled/*` — no surface. `--btn-bg-disabled`
  is `transparent` for secondary (was incorrectly `--mapped-surface-disabled-default`).

---

## Element Wrapper

**Figma node:** 46:920  
**Source file:** `xhA5ARVgSeD3gA41lYDqST` · **frame:** `46:920`  

A square flex container that standardises size and alignment for swappable content (Icon, Avatar, Logo). Has no background, border, or border-radius — it is purely a sizing and centering shell.

### Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `size` | `ElementWrapperSize` | `'l'` | Controls both width and height |
| `children` | `ReactNode` | — | The swappable content (icon, avatar, logo) |

### Size → token mapping

| size prop | Figma label | px | `--brand-scale-*` token |
|---|---|---|---|
| `xs` | `Xs 12` | 12px | `--brand-scale-300` |
| `s` | `S 16` | 16px | `--brand-scale-400` |
| `m` | `M 20` | 20px | `--brand-scale-500` |
| `l` | `L 24` | 24px | `--brand-scale-600` |
| `xl` | `XL 32` | 32px | `--brand-scale-800` |
| `xxl` | `XXL 40` | 40px | `--brand-scale-1000` |
| `xxxl` | `XXXL 56` | 56px | `--brand-scale-1200` |

All 7 sizes map exactly to `--brand-scale-*` tokens — no gaps.

### Geometry

| Property | Token | Value |
|---|---|---|
| Width = Height | `--brand-scale-{N}` (varies by size) | 12–56px |
| Border radius | — | none (always square) |
| Padding | — | none (container IS the bounds) |

Content is centred via `display:inline-flex; align-items:center; justify-content:center`.

### Nested instances

None. `children` is a free slot — no sub-component dependency required before building.

---

## Icon Button

**Figma node:** 140:6651 (component set), 140:6652 (M/Primary/Default instance)  
**Source file:** `xhA5ARVgSeD3gA41lYDqST` · **frame:** `148:986` (Buttons frame)

An icon-only action trigger. Shares the full variant classes with Button — same `variant × state` mapping, and the same `[data-theme="dark"]` re-mapping (no `appearance` prop). Differs only in geometry (square padding, no label) and contains a single icon slot wrapped in `ElementWrapper size="l"`.

### Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `variant` | `ButtonVariant` | `'primary'` | `'primary'` \| `'secondary'` \| `'tertiary'` |
| `size` | `IconButtonSize` | `'m'` | `'s'` \| `'m'` \| `'l'` |
| `icon` | `ReactNode` | — | The icon content; wrapped in `ElementWrapper size="l"` (24px) |
| `ariaLabel` | `string` | — | Accessible name — required in production for icon-only buttons |
| `isDisabled` | `boolean` | `false` | |
| `onClick` | `() => void` | — | |
| `previewState` | `'hover' \| 'pressed' \| 'focus'` | — | Showcase-only |

### Geometry tokens

| Property | Token | Value | Notes |
|---|---|---|---|
| Border radius | `--brand-scale-200` | 8px | Same as Button |
| Border width | `--brand-scale-25` | 1px | Same as Button |
| S padding (all sides) | `--brand-scale-100` | 4px | Square — total 32px with 24px icon |
| M padding (all sides) | `--brand-scale-200` | 8px | Square — total 40px with 24px icon |
| L padding (all sides) | `--brand-scale-300` | 12px | Square — total 48px with 24px icon |
| Icon slot size | `ElementWrapper size="l"` | 24px | `--brand-scale-600` |
| Focus outline width | `--brand-scale-50` | 2px | Same as Button |
| Focus outline offset | `--brand-scale-50` | 2px | Same as Button |

### Surface / border / text tokens — identical to Button

See the Button section above for the full light + dark token tables. Icon Button
applies the same `.btn--{variant}` classes (defined in `Button.css`), so it
inherits the exact same `--btn-*` definitions and `[data-theme="dark"]` overrides.

### Shared styling system

Both Button and Icon Button:
- Use the `.btn` CSS class for base styles + all interaction state rules (`:hover`, `:active`, `:disabled`, `:focus-visible`)
- Define `--btn-*` vars via `.btn--{variant}` classes in `Button.css` (light), re-mapped under `[data-theme="dark"] .btn--{variant}` — no inline style objects
- Add a size modifier class for padding: `.btn--{s/m/l}` (Button, h/v split) vs `.btn--icon-{s/m/l}` (Icon Button, square)

### Known Figma gaps / inferences

- **L size not confirmed from Figma**: The L icon button size (12px padding) is observed in the XML but not verified in a Figma Dev Mode inspection.
- **Dark mode**: shares Button's exact variant classes, so the resolved dark bug fix and the `interactive-on-color` routing (see Button's entry) apply identically — no Icon-Button-specific token work.

---

## Icon

**Source:** `@material-design-icons/svg` npm package — Round style  
**Not exported from Figma.** The Figma file uses Material Icons (453 icons, 5 styles, all 24×24px in the Action category). Round was chosen to match the button corner language.

A sized, colour-inheriting wrapper around a single Material Round SVG. Renders `<ElementWrapper>` + SVG; the SVG's `fill` is always `currentColor`, so the icon colour is driven entirely by the nearest CSS `color` value.

### Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `name` | `IconName` | — | Required. Key of the bundled icon registry |
| `size` | `IconSize` | `'m'` | `'xs'` \| `'s'` \| `'m'` \| `'l'` \| `'xl'` \| `'xxl'` \| `'xxxl'` |

### `xxl` — 40px (added v2.16.0, Gate 108, R108-10)

`xxl` maps to `ElementWrapper`'s existing `xxl` (`--brand-scale-1000`),
Figma's `<element>` `Size=XXL 40`. Every `card/features and education` tile in
Flow 2 holds a 40 × 40 glyph (`casestudy_02` `I956:8732;324:329`,
`I956:8623;324:374`, and the Source A main `324:372`'s `324:374`); the MVP's
Home tiles had been passing `size="m"` (20). The Gate 104 `xxxl` shape: one
union member, one map entry, no `ElementWrapper` change. Every registry glyph
renders at `xxl` exactly as at `l`, bar the wrapper's modifier (asserted over
all 121 keys).

| size | px | `ElementWrapper` | token |
|---|---|---|---|
| `xxl` | 40 | `xxl` | `--brand-scale-1000` |

### The ten Flow 2 glyphs (added v2.16.0, Gate 108, R108-1)

`savings`, `insights`, `assessment`, `flag`, `manage_accounts`, `security`,
`switch_account`, `tips_and_updates`, `emoji_events` and `smart_display`: Material
**Round** package imports, in the G56 form
(`@material-design-icons/svg/round/<name>.svg?react`). All ten were absent and
all ten exist in `@material-design-icons/svg` 0.14.15.

**All ten are imported as Round (Gate 73 G46: "every other Material key in the
registry is Round") although Figma draws five of them in another style**,
measured by geometry against the five package styles: `security` Filled;
`switch_account`, `tips_and_updates`, `emoji_events` and `smart_display`
Outlined. The MVP therefore renders a solid trophy, bulb and play-screen where
Figma draws outlined ones. Teku may swap those five instances to Round in
Figma. **Registry 111 → 121: 83 Material Round + 38 custom** (by the parser in
`Icon.test.tsx`, which this release updates from `[73, 38, 111]` to
`[83, 38, 121]`, and `Icon.xxxl.test.tsx`'s `toHaveLength(111)` to `121`).

### `xxxl` — 56px (added v2.15.0, Gate 104)

`xxxl` maps to `ElementWrapper`'s existing `xxxl` (`--brand-scale-1200`),
Figma's `<element>` `Size=XXXL 56` (`178:6041`). Its first consumer is the
MVP's high-risk transfer alert: `warning` at 56, bound to
`icon/error/default` (`casestudy_02` `801:4357`, `801:4531`). Icon has no
colour prop; the glyph takes `--mapped-icon-error-default` from its
parent's `color`. (`Size=XXL 40` was not exposed at v2.15.0; v2.16.0 adds it, above.)

| size | px | `ElementWrapper` | token |
|---|---|---|---|
| `xxxl` | 56 | `xxxl` | `--brand-scale-1200` |

### `storefront` (added v2.1.0, Gate 45 — closes gap G16)

The merchant mark, for a payee/merchant control's leading slot (`Select`
exposes it as `leadingSlot`). Sourced from `@material-design-icons/svg/round`
like the majority of the registry. **Monarch has no custom storefront drawn, so
this is the shipping asset and not a placeholder** — if a custom one is drawn
later it should replace this under the same registry key, which costs consumers
nothing.

**It is not `icon_shopping`.** That asset is a shopping **bag** (handles over a
bag body), a different noun. G16 was explicit that a near-miss must not be
substituted, and this entry exists because the registry had no storefront and
no store.

Material Round ships `storefront.svg` with no `fill` attribute of its own, so
it inherits the `fill="currentColor"` that `Icon` sets at the call site — the
same path every other Material entry takes. That is asserted in
`Icon.test.tsx`, because an asset arriving with a hardcoded fill would tint
wrongly on a themed surface and nothing else would catch it.

> **THE REGISTRY COUNT IS 106, AND THE PREVIOUS FIGURE WAS STALE.** A comment in
> `Icon.test.tsx` read "101-entry" from Gate 4 until Gate 45, and the MVP's gap
> register quoted that 101 as fact when opening G16 — a prose count nobody
> re-derived became an external figure. Re-derived from disk at Gate 45:
> **106 keys, 106 unique, 70 from `@material-design-icons/svg/round` + 36 from
> `Assets/icons-custom`** (one of the custom entries, `logo_monarch`, is a brand
> mark registered as an Icon on purpose — `Icon` tints via `currentColor` and
> `Logo` does not). This figure is dated 2026-09-09; re-run the parser rather
> than trusting it:
>
> ```bash
> node -e "const s=require('fs').readFileSync('src/components/Icon/icons.ts','utf8');const b=s.slice(s.indexOf('export const ICONS'));const k=[...b.matchAll(/^\s+([A-Za-z0-9_]+):\s*\w+,?\s*$/gm)].map(m=>m[1]);console.log('keys',k.length,'unique',new Set(k).size)"
> ```
>
> A line-scoped `grep -c` over this file does **not** answer the same question —
> it counts import lines and registry rows together.

### `photo_camera` (added v2.4.0, Gate 62)

The capture glyph, for a retake/capture control — the MVP's receipt retake
button shipped with no glyph because the registry had none. Material Round, the
base `photo_camera` and not `photo_camera_front` / `_back`, which name a
specific lens. Measured against its neighbours, not assumed: the same
`0 0 24 24` viewBox, the same 24×24 intrinsic size, no `fill` of its own (so it
inherits `fill="currentColor"` from `Icon`, asserted in `Icon.test.tsx`), and
the same `ElementWrapper` sizing path — rendered at `size="m"` inside a `Button`
it measures 20×20 in the showcase, exactly like every other `m` glyph.

> **THE REGISTRY COUNT IS NOW 107 — AND THE 106 BELOW WAS NOT A GATE 45
> FIGURE.** Re-derived with the parser in the note above, per commit:
> **103** at Gate 45's commit `67220d4`, **106** at Gate 50's `586c859`, **107**
> after Gate 62 (71 Material Round + 36 custom). The note above says 106 was
> "re-derived from disk at Gate 45" and dates it 2026-09-09; 106 is in fact the
> Gate 50 tree, so the figure was updated in place without its attribution.
> Left as written — Gate 62 removes nothing from this file — and corrected here.

### `icon_spend` (added v2.6.0, Gate 70)

The Spent glyph for the budget drilldown's info card (the MVP's G41), which
draws `icon_budget`, `icon_duration`, `icon_wallet` and `icon_Spend` in one row.
Until now the last one had no registry key, so the MVP drew that badge with its
glyph slot empty.

- **Source:** the DS Figma file's own component `icon_Spend`, symbol `235:679`
  (vector `237:688`), read through the local desktop MCP with the DS file as the
  active tab. It exists in the DS file, so the `casestudy_02` instance was not
  needed.
- **Asset:** `Assets/icons-custom/icon_spend.svg`. It is Figma's served SVG in the
  house form: `viewBox="0 0 24 24"`, root `fill="none"`, no wrapper `<g>`, and
  both paths `fill="currentColor"` where Figma served `fill="black"`. Both path
  `d` strings are byte-identical to Figma's, checked by script. The first path
  starts `M16.948 9.95L14.998 8V14.587`.
- **Key:** `icon_spend`, lowercase like its neighbours, although Figma's layer is
  `icon_Spend`.
- **Not a rename of a near miss:** its path matches neither `icon_track_spending`
  nor `icon_spending_alert`.

> **THE REGISTRY COUNT IS NOW 108** (71 Material Round + 37 custom), by the
> parser above, against 107 at `21259e4`.

### Size → token mapping

| size | px | ElementWrapper size | `--brand-scale-*` token |
|---|---|---|---|
| `xs` | 12px | `xs` | `--brand-scale-300` |
| `s` | 16px | `s` | `--brand-scale-400` |
| `m` | 20px | `m` | `--brand-scale-500` |
| `l` | 24px | `l` | `--brand-scale-600` |
| `xl` | 32px | `xl` | `--brand-scale-800` |

**`xl` added in v1.4.0.** It exposes a step `ElementWrapper` already implemented and that Figma already models (`<element>` variant `Size=XL 32`, node `49:10056`) — no new token, no new CSS. It exists because the AI FAB's interior glyph is 32×32, which is unreachable at `l` (24px). `Icon.test.tsx`'s `SIZES` array is a hardcoded literal, not derived from `IconSize`, so widening the union left it valid and untouched; `xl` is covered by its own test.

### Bundled set

**106 icons total** — 70 Material Round + 36 Custom. All keys are in `IconName` (derived from `keyof typeof ICONS`). (Icons are added on-demand as components need them, not front-loaded — this list grows across sessions; verify against `icons.ts` directly rather than trusting a stale count here if it's been a while.)

**Material Round (70):** `add`, `remove`, `close`, `check`, `edit`, `delete`, `content_copy`, `refresh`, `share`, `send`, `download`, `upload`, `open_in_new`, `attach_file`, `home`, `menu`, `arrow_back`, `arrow_forward`, `arrow_upward`, `arrow_downward`, `chevron_left`, `chevron_right`, `expand_more`, `expand_less`, `unfold_more`, `search`, `filter_list`, `sort`, `settings`, `tune`, `more_vert`, `more_horiz`, `info`, `warning`, `error`, `check_circle`, `done`, `cancel`, `remove_circle`, `help_outline`, `visibility`, `visibility_off`, `person`, `account_circle`, `group`, `login`, `logout`, `notifications`, `mail`, `dashboard`, `calendar_today`, `calendar_month`, `schedule`, `link`, `star`, `star_border`, `favorite`, `favorite_border`, `radio_button_unchecked`, `radio_button_checked`, `check_box`, `check_box_outline_blank`, `signal_cellular_alt`, `wifi`, `receipt_long`, `question_mark`, `storefront`, `link_off`, `list_alt`, `credit_card`

**Custom (36):** `icon_finance`, `icon_bank`, `icon_wallet`, `icon_stocks`, `icon_crypto`, `icon_gold`, `icon_battery_horizontal`, `icon_transfer`, `icon_receive`, `icon_buy_and_sell_crypto`, `icon_crypto_transfers`, `icon_grocery`, `icon_grocery_1`, `icon_food`, `icon_car`, `icon_healthcare`, `icon_healthcare_1`, `icon_shopping`, `icon_bills`, `icon_budget`, `icon_duration`, `icon_aiinsights`, `icon_aimage`, `icon_track_spending`, `icon_spending_alert`, `icon_scheduled_payments`, `icon_automatic_savings`, `icon_home`, `icon_more`, `icon_chevron_expand_less`, `icon_chevron_expand_more`, `icon_triangle_up`, `icon_triangle_down`, `icon_pdf`, `icon_monarchacademy`, `logo_monarch`

Add new icons by importing in `src/components/Icon/icons.ts` and adding an entry to the `ICONS` const.

### Custom icon normalization

Source SVGs in `Assets/icons-custom/` had hardcoded `fill="black"` on their path elements, which would override `currentColor` and prevent token-driven recolouring. They were normalized in a one-time rewrite via `scripts/normalize-custom-icons.mjs`:

- `fill="black"` → `fill="currentColor"` on all path/shape elements
- Files renamed to `lowercase_underscore.svg` convention (spaces and hyphens → `_`) so they can be used as static ES module imports

The `fill="none"` on each SVG's root element is intentionally left untouched. Logo SVGs in `Assets/logo/` were **not touched** — they keep their original fills because logos are full-colour brand assets, not recolourable icons.

**`logo_monarch.svg` is NOT owned by this script.** It was produced by a one-off coordinate transform of Figma's served geometry (documented below) — outside the icon pipeline, not by any script in `scripts/` — and already ships `fill="currentColor"`. The script only rewrites `fill="#000000"` / `#000` / `black`, so re-running it would be a no-op on this file — but nobody should assume the script produced it or would regenerate it. It has **no stroke handling at all**, which matters because the Figma source variant this mark came from exists in two forms, one of which carries a stroke.

### Brand mark: `logo_monarch` (a Figma **Logo** registered as a DS **Icon**)

**Figma source:** `logo_monarch / Style=Thick`, vector node `461:105`, on the DS library's `↳ Logos ( currency, flag etc )` page.

**This deliberately crosses a Figma modelling boundary.** In Figma the Monarch mark is a **Logo**, not an Icon — the Icon component set contains **zero** logo-class glyphs (verified exhaustively: 10,655 symbols on the Icon page, no name matching `monarch` or `logo`). It is registered here as an Icon anyway because:

- **`Icon` tints via `currentColor`; `Logo` does not.** `Logo` renders brand assets at their authored colours by design (see the Logo entry's "Critical rule: no colour tokens").
- **The AI FAB needs the mark white on a blue-violet gradient.** `IconObject.css` sets `color: var(--mapped-text-primary-on-color)` for exactly this, and only a `currentColor` child can inherit it. The previous `<Logo name="monarch_logo_style_thick">` ignored that and rendered `#046EFF` blue on a blue-violet gradient.

The record should say this was a considered crossing, not an oversight.

**Which variant, and why it matters.** `logo_monarch` has two Figma variants that are the *same drawing anamorphically rescaled* — `Style=Thick` is `Style=Default` scaled ×1.2000 in x and ×1.2727 in y (verified coordinate-by-coordinate; not a crop, not a redraw). They project differently into a 32px slot:

| variant | glyph in a 32px slot |
|---|---|
| `Style=Default` | 26.67 × 14.97 |
| **`Style=Thick`** (used) | **32.0 × 18.667** |

Settled by measuring the FAB's own vector in `casestudy_02`: **32 × 18.66666603088379**, corroborated by node identity (`461:105` = Thick; Default's is `461:103`) and by path-data scaling.

**Authoring transform** — from Figma's *served* geometry (`viewBox 0 0 32 18.6667`, `fill="white"`, **no stroke, no clip-path**), scaled ×0.75 onto the house viewBox and translated so the 24×14 artwork is vertically centred:

| stage | first path `d` |
|---|---|
| served (32 × 18.6667) | `M0.000642333 0.571493L3.37158 3.61919L6.22358 18.6662H3.4303…` |
| ×0.75 (24 × 14, y 0..14) | `M0.00048 0.42862L2.52868 2.71439L4.66769 13.99965H2.57273…` |
| `translate(0,+5)` (y 5..19) | `M0.00048 5.42862L2.52868 7.71439L4.66769 18.99965H2.57273…` |

Final extents **x 0..24, y 5..19** on `viewBox="0 0 24 24"` — the house convention, unanimous across all other icons.

**Deliberately NOT sourced from `Assets/logo/brand/Monarch logo, Style = Thick.svg`.** That export carries `stroke="#046EFF" stroke-width="0.4"` plus a `<g clip-path>` wrapper that Figma's own serve does not, and **zero other custom icons in this repo use stroke**. Its path `d` data is identical to the served geometry (matching to five decimals after the ×0.75), so the two agree on the drawing and differ only in the wrapper. For the record, `clip0_532_67` is `<rect width="24" height="14"/>` — exactly the artwork bounding box, so it is a **no-op for the fills** and bites only the stroke's 0.2px overhang. Dropping both was safe.

**Rendered geometry, measured** (`Icon size="xl"` inside `IconObject size="xxl"`, identical in light and dark):

| | glyph W × H | left | right | top | bottom | computed colour |
|---|---|---|---|---|---|---|
| Figma target | 32 × 18.667 | 12 | 12 | 18.667 | 18.667 | white |
| **Implementation** | **32 × 18.667** | **12** | **12** | **18.667** | **18.667** | `rgb(255,255,255)` |

No `hasPadding`, no custom sizing — `IconObject`'s existing flex centring places it exactly. (A 4px padding was measured against this and changes nothing; see the Icon Object entry.)

### Color inheritance

`Icon` sets no colour of its own — `fill="currentColor"` on the SVG root means the icon always matches the nearest CSS `color`. Usage patterns:

- **Default body text**: wrap in nothing — inherits `--mapped-text-default-default`
- **On coloured surface**: set `color: var(--mapped-text-primary-on-color)` on the parent element — icon renders white
- **Semantic colours**: set `color: var(--mapped-text-error-default-default)` / `--mapped-text-success-default-default` on the wrapper

### Composition with Button / IconButton

Button and IconButton render their icon props directly (no extra wrapper). Pass `<Icon name="..." size={buttonSize} />` as `leadingIcon` / `trailingIcon`. The Icon's own `ElementWrapper` provides the sizing and alignment.

For IconButton: the icon slot always expects `size="l"` (24px) since IconButton padding is designed around a 24px glyph.

### SVGR setup

`vite-plugin-svgr` transforms `*.svg?react` imports into React components. Configured in `vite.config.ts`. Type declarations come from `/// <reference types="vite-plugin-svgr/client" />` in `src/vite-env.d.ts`.

---

### `people` and `qr_code_scanner` (Gate 91, v2.10.0, G56)

Both are added as `@material-design-icons/svg/round/<name>.svg?react` package
imports, the registry's existing form for Material entries.

- **Source.** The DS Figma file's `people` Style=Round (`5:1557`) and
  `qr_code_scanner` Style=Round (`5:20271`).
- **Geometry, as reported by the stopped first Gate 91 session and not
  re-derived by the resumed one.** Figma's Round vectors match package
  0.14.15 segment by segment. `people`: 32 segments, worst delta 3.6e-15.
  `qr_code_scanner`: 110 segments, identical once three explicit close-path
  `Z`s, which the package omits, are ignored.
- **Registry: 109 → 111** (73 Material Round + 38 custom). `Icon.test.tsx`
  now counts this with a parser over `icons.ts` and checks it against
  `Object.keys(ICONS)`. Its prose comment, which still read "106-entry", is
  corrected in the same file.
- **Showcase.** `people` is under "People & Comms" and `qr_code_scanner` is
  under "App & Content". Both measured 20 × 20, tinted through
  `currentColor`.

## Avatar

**Figma node:** 102:2756 (Parts frame — Default + Label subsections)

A circular identity element with a three-state fallback chain: photo → initials → placeholder icon.

### Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `size` | `AvatarSize` | `'m'` | `'s'` \| `'m'` \| `'l'` \| `'xl'` |
| `src` | `string` | — | Image URL. When present, renders full-bleed photo (highest priority) |
| `name` | `string` | — | Full name. Derives initials if `initials` not provided (`"Margaret Green"` → `"MG"`) |
| `initials` | `string` | — | Explicit abbreviation, overrides `name`-derived initials |
| `alt` | `string` | — | Alt text for the photo `<img>`. Falls back to `name` |

### Fallback chain

`src` → photo state · `initials` or `name` → initials state · neither → placeholder state

### Size → token mapping

| size | px | `--brand-scale-*` token |
|---|---|---|
| `s` | 24px | `--brand-scale-600` |
| `m` | 32px | `--brand-scale-800` |
| `l` | 40px | `--brand-scale-1000` |
| `xl` | 56px | `--brand-scale-1200` |

### Shape

`border-radius: 50%` + `overflow: hidden`. Figma uses `--border-radius/round = 512px`; no equivalent exists in our token system. `50%` is used as a CSS geometric primitive (always circular regardless of dimension — not a hardcoded px value).

### State tokens

| State | Surface | Border | Text |
|---|---|---|---|
| photo | — (image fills circle) | none | — |
| initials | `--mapped-surface-primary-default-subtle` | `--brand-scale-25` (1px) solid `--mapped-border-subtlest-default` | `--mapped-text-subtle-default` |
| placeholder | `--mapped-surface-default-default` | none | — (icon inherits `currentColor`) |

### Typography (initials state)

| size | class | px | weight |
|---|---|---|---|
| `s` | `.type-body-caption-semibold` | 12px | 600 |
| `m` | `.type-body-sm-semibold` | 14px | 600 |
| `l` | `.type-body-m-semibold` | 16px | 600 |
| `xl` | `.type-body-lg-semibold` | 20px | 600 |

### Nested instances

- **photo**: raw `<img>` with `object-fit: cover` — no sub-component dependency
- **initials**: no sub-components
- **placeholder**: `<Icon name="person" size={size} />` — depends on Icon component

### `xl` — 56px (added v2.15.0, Gate 104)

**Not drawn as an Avatar variant.** Figma's Avatar sets stop at
`Size=L 40`. The high-risk alert scales the `Size=L 40` placeholder
(`102:3010`) into the `<element>` `Size=XXXL 56` slot (`casestudy_02`
`801:4611`), with `L 40`'s own bindings. So `xl` continues the s / m / l
scale, and two inner values are proposed (R104-3, R104-4):

| part | value | why |
|---|---|---|
| placeholder glyph | `Icon size="xl"`, 32px | Avatar passes its size key to Icon, as every size does (l 40 → Icon l 24, 60%). 32 is 57%; strict proportion (33.6) is off the ramp |
| initials | `.type-body-lg-semibold`, 20px / 600 | the body scale's next semibold step after l's 16px |
| surfaces, border | unchanged per kind | the same tokens as every size |

Pre-existing divergences, not changed: Figma's placeholder is an image-fill
head-and-shoulders silhouette with a `border/subtlest/default` binding; the
code draws Material `person` with no border, at every size. Figma's initials
`L 40` also binds `surface/primary/default-subtle` = `#ffffff00`
(transparent), where the code renders white in light and black in dark.

### Known Figma gaps / inferences

- **Border radius**: Figma `--border-radius/round = 512px` has no token equivalent. `border-radius: 50%` used.
- **Border width**: Figma shows `0.5px` hairline on the initials variant. No `0.5px` token; `--brand-scale-25` (1px) used — same precedent as Button's `border-width/xs` gap.
- **`--surface/default/default`**: Figma token for placeholder background. Confirmed as `--mapped-surface-default-default` in our mapped layer (resolves to a neutral gray in light mode).
- **Figma size label inconsistency**: Initials variant labels small size "S 24"; placeholder labels it "S 20" — both render at 24px. Normalised to `s = 24px` in code.

---

## Logo

**Source:** `Assets/logo/brand/`, `Assets/logo/company/`, `Assets/logo/crypto/`  
**Not from Figma tokens.** Logos are full-colour brand assets — they must never have colour tokens applied.

### Critical rule: no colour tokens

Logo SVGs preserve their original fills exactly. Do **not** pass `fill`, `color`, or `currentColor` to a Logo component or its container. The `<Logo>` component intentionally omits all colour props.

### Registration

Logos are auto-registered via `import.meta.glob` in `src/components/Logo/logos.ts`. Every `.svg` dropped into `Assets/logo/<category>/` is picked up at the next build without any code change. The `LogoName` union type must be updated manually to keep TS autocomplete in sync.

### Categories (folder-driven)

| Category | Folder | Count |
|---|---|---|
| `brand` | `Assets/logo/brand/` | 2 |
| `company` | `Assets/logo/company/` | 18 |
| `crypto` | `Assets/logo/crypto/` | 10 |

### Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `name` | `LogoName` | — | Required. Normalized filename (lowercase, non-alphanumeric → `_`) |
| `size` | `LogoSize` | `'m'` | `'xs'` \| `'s'` \| `'m'` \| `'l'` — controls height only |

### Size → token mapping

Height is constrained via token; width is `auto` to preserve each logo's natural aspect ratio.

| size | height | token |
|---|---|---|
| `xs` | 14px | `14px` literal — off the `--brand-scale` ramp (12/16), but derived directly from the Monarch mark's fixed 24:14 SVG aspect ratio to reproduce a 24px-wide mark (compact contexts, e.g. `SideNavigation`'s brand row) — not a guess |
| `s` | 32px | `--brand-scale-800` |
| `m` | 40px | `--brand-scale-1000` |
| `l` | 56px | `--brand-scale-1200` |
| `fill` | the container's height | `height: 100%` — no token of its own; the slot's token decides (Gate 97, v2.13.0) |

### `size="fill"` (Gate 97, v2.13.0, G61)

A **height** fill, unrelated to the `sizing?: 'fixed' | 'fill'` prop other
components carry (which releases a width). The logo takes 100% of its
container's height and the SVG keeps its aspect ratio (`.mn-logo > svg`:
`height: 100%; width: auto`). Built for `SelectTransfer`'s currency mark:
Figma draws it in a 20px `<element>` slot (`58:2154`) in both Flow 4 and
Flow 5, so `<ElementWrapper size="m"><Logo name="ethereum" size="fill" /></ElementWrapper>`
renders the ETH mark 20 × 20 (`--brand-scale-500`). Measured in headless
Chromium, both themes: 20 × 20 in `m`, 40 × 40 in `xxl`. `xs` / `s` / `m` / `l`
are unchanged: 129 existing Logo render paths pinned, 0 moved.

### Name normalization

Filename → `LogoName`: lowercase, replace runs of non-alphanumeric characters with `_`, strip leading/trailing `_`.

Examples: `"Monarch logo, Style = Thick.svg"` → `monarch_logo_style_thick` · `"Bili bili Inc.svg"` → `bili_bili_inc` · `"Lotus's.svg"` → `lotus_s`

### Adding a new logo

1. Drop the `.svg` into the correct `Assets/logo/<category>/` folder.
2. Add its normalized name to the `LogoName` union in `src/components/Logo/logos.ts`.

---

## Banner

**Figma node:** `801:4359` (`Frame 341`) in the case study
`v9MI8jxTaXiJA234Hkanlf`, inside the high-risk Bottom Sheet `801:4352`. A raw
frame, not an instance of any DS component. Built at Gate 102 (v2.14.0,
proposed R102-8).

### Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `tone` | `'error'` | — (required) | Widens later without a break |
| `title` | `string` | — (required) | First paragraph ("Warning") |
| `description` | `string` | — | Second paragraph ("High-Risk Transfer"); omitted, no paragraph renders |
| `id` | `string` | — | On the root |
| `className` | `string` | — | After the tone modifier |

### Token mapping

| part | Figma binding | token |
|---|---|---|
| fill | `surface/error/default` | `--mapped-surface-error-default` (`--alias-error-600`, `#bc3f42`, both themes) |
| text | `text/on-color/heading` | `--mapped-text-on-color-heading` (`#ffffff`, both themes) |
| type | `header/h6` | `.type-header-h6` (20/24, 600) on both paragraphs |
| padding | raw 16 (vertical); none horizontal | `--brand-scale-400` on all sides (horizontal: flagged, see below) |
| radius | raw 8 | `--brand-scale-200` |
| paragraph gap | `Scale/600` paragraph spacing | `gap: --brand-scale-600` (24px) |

Centred (`align-items` and `text-align`). Theme-invariant: both tokens
resolve the same in light and dark, so there is no dark block.

### Figma notes

- **Horizontal padding is not drawn.** Figma's text is auto-width and never
  wraps, so its frame needs none. Code text can wrap, so the 16px vertical
  padding is applied on all four sides to keep a wrapped line off the edge.
  With the drawn copy the result is identical: 311 × 104.
- **Foreign binding:** the last two letters of "High-Risk Transfer" carry
  `Neutral01` (`#ffffff`) on a text range. Mapped to the same on-colour token.
- **Token value:** Figma resolves `surface/error/default` to `#eb4f52`
  (Error.500); this DS maps it to Error.600 `#bc3f42`. Not changed (Ruling A,
  R102-6).

### Accessibility

No `role`, no live region, never focusable: two paragraphs read in order. A
consumer inserting one in response to an event wraps it in its own
`role="alert"` container.

### Measured (headless Chromium, both themes)

| | light | dark |
|---|---|---|
| root | 311 × 104, `rgb(188, 63, 66)` | same |
| "Warning" | x 111.66, y 16, w 87.69, 600 20px/24px, white | same |
| "High-Risk Transfer" | x 61.16, y 64, w 188.69 | same |
| white on fill | **5.3463** | **5.3463** |

Figma: frame 311 × 104, text frame x 61, y 16, w 189, h 72.

---

## Blanket

**Figma node:** 158:3308  
**Source frame:** node 155:250

Full-screen fixed overlay used to visually separate modal/drawer content from the page behind it. Clicking the blanket typically closes the overlaying element.

### Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `onClick` | `() => void` | — | Close handler for clicking outside the modal |

### Token mapping

| Property | Token | Notes |
|---|---|---|
| Background | `--mapped-blanket-default-default` | Semi-transparent dark fill — light: `#091e427d`, dark: `#10121499` |
| z-index | `100` (hardcoded) | Above page content, below modal content |

### Geometry

| Property | Value |
|---|---|
| Position | `fixed; inset: 0` |

### Known Figma inconsistencies

- Figma shows fixed pixel dimensions (409×428) — these are artboard demo sizes; real Blanket is always full-screen.

---

## Divider

**Figma node:** 191:13048 (2px), 191:13653 (1px)  
**Source frame:** node 191:12980 (Parts frame)

A visual separator line. Figma specifies a vertical orientation only; horizontal is added as a standard extension.

### Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `weight` | `1 \| 2` | `1` | Line thickness in px |
| `orientation` | `'horizontal' \| 'vertical'` | `'horizontal'` | Figma only specifies vertical; horizontal added for standard use |

### Token mapping

| Property | Token |
|---|---|
| Color | `--mapped-border-subtle-default` |
| Weight 1 | `--brand-scale-25` (1px) |
| Weight 2 | `--brand-scale-50` (2px) |

### Known Figma inconsistencies

- Figma Parts frame shows only vertical dividers (width × height: 5×47px, 6×47px). Horizontal orientation is a standard extension not in Figma source — marked as inferred.
- Figma wrapper has 2px horizontal padding (`--scale/50`) around the line; omitted in code since it's demo scaffolding.

---

## Chips

**Figma node:** 105:321–105:347  
**Source frame:** node 105:101

Status lozenge (Atlassian Lozenge pattern). The leading glyph inherits
`currentColor` from the container.

### Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `appearance` | `ChipsAppearance` | `'default'` | See table below |
| `isBold` | `boolean` | `false` | `false` = subtle tinted fill; `true` = solid saturated fill with white text |
| `label` | `string` | `'LABEL'` | Visible text |
| `icon` | `ReactNode` | `<Icon name="done" size="s" />` | Leading glyph. **Omitting it renders the same checkmark as before**, so no existing call site changes |

**`icon` (added v1.3.0).** The `done` checkmark was previously rendered
**unconditionally**, so a `removed` or `moved` chip still displayed a tick —
harmless for the demand met so far, wrong in general. Exposed as a real
`ReactNode` slot rather than a boolean or an icon-name string, per the rule
the `Link` regression established: a slot hard-coded to one icon behind a flag
is not swappable. In-repo precedent is `SummaryItem`'s `icon` default.

Because a React default applies only to `undefined`, **`icon={null}` renders no
glyph at all** — the escape hatch a `removed` chip needs, at no extra API cost.
Verified: omitted → checkmark present; `null` → no `svg`, label intact.

### Appearance × Bold → token mapping

| appearance | isBold | Background token | Text/icon token |
|---|---|---|---|
| `default` | false | `--alias-surface-100` | `--mapped-text-subtle-default` |
| `default` | true | `--alias-neutral-800` | `--mapped-text-primary-on-color` |
| `inprogress` | false | `--alias-primary-100` | `--mapped-text-primary-default-hover` |
| `inprogress` | true | `--mapped-surface-primary-default` | `--mapped-text-primary-on-color` |
| `moved` | false | `--alias-warning-100` | `--mapped-text-warning-default-hover` |
| `moved` | true | `--mapped-surface-warning-default` | `--mapped-text-warning-on-color` |
| `new` | false | `--alias-interactive-100` | `--mapped-text-interactive-default-hover` |
| `new` | true | `--mapped-surface-interactive-default` | `--mapped-text-interactive-on-color` |
| `removed` | false | `--alias-error-100` | `--mapped-text-error-default-hover` |
| `removed` | true | `--mapped-surface-error-default` | `--mapped-text-error-on-color` |
| `success` | false | `--alias-success-100` | `--mapped-text-success-default-hover` |
| `success` | true | `--alias-success-400` | `--mapped-text-success-on-color` |

### Geometry tokens

| Property | Token | Value |
|---|---|---|
| Gap (icon→text) | `--brand-scale-50` | 2px |
| Padding (horizontal) | `--brand-scale-100` | 4px |
| Border radius | `--brand-scale-200` | 8px |

### Typography

`.type-body-caption-semibold` — Poppins SemiBold 12px

### Known Figma inconsistencies

- **Subtle background tokens at alias layer only**: `--alias-surface-100`, `--alias-neutral-800`, `--alias-primary-100`, `--alias-warning-100`, `--alias-interactive-100`, `--alias-error-100`, `--alias-success-100` are alias-layer tokens with no mapped equivalent and **no dark-mode flip**. These will render the same color in both themes. (Confirmed from Figma source — only light-mode values specified.) **Measured live 2026-08-11**, all six appearances: byte-identical in both themes (`default` `rgb(242,242,242)`, `inprogress` `rgb(205,226,255)`, `moved` `rgb(255,232,218)`, `new` `rgb(223,219,240)`, `removed` `rgb(251,220,220)`, `success` `rgb(215,241,223)`) — pale tints that stay pale on a black page. Note these are **static appearance backgrounds, not interactive states**: `Chips.css` contains no `:hover`/`:active`/`:focus`/`--selected`/`--pressed` selector at all, so this is not the alias-in-interactive-state bug `CLAUDE.md` bans. Still open as a token-layer question; deliberately not changed in the v1.3.0 prop batch, since it would be a visual change.
- **success bold uses green/400**: Figma maps success bold background to `--green/400` (`--alias-success-400`), not green/500. Only level in the system that uses a 400 shade for a bold background. Preserved as-is.
- Figma component description says `🧬 <Lozenge appearance="default">Label</Lozenge>` — named "Chips" in our system to match the Figma frame name.

---

## Label

**Figma node:** 39:145–39:163  
**Source frame:** node 73:2778

Form field label with optional required indicator and leading/trailing icon slots.

### Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `label` | `string` | `'Label'` | Visible text |
| `size` | `'m' \| 's'` | `'s'` | m = 16px / s = 14px body |
| `tone` | `'default' \| 'subtle'` | `'default'` | Governs **both** the text and the icon slots — added v1.4.0 |
| `isRequired` | `boolean` | `false` | Shows `*` in error color after label text |
| `iconBefore` | `ReactNode` | — | Leading icon slot (Figma uses `help_outline`) |
| `iconAfter` | `ReactNode` | — | Trailing icon slot (Figma uses `help_outline`) |

### Token mapping

| Element | `tone="default"` | `tone="subtle"` |
|---|---|---|
| Label text | `--mapped-text-default-default` | `--mapped-text-subtle-default` |
| Icon color | `--mapped-icon-default-default` | `--mapped-icon-subtle-default` |
| Required `*` | `--mapped-text-error-default` | `--mapped-text-error-default` (**untoned**) |

### Tone (v1.4.0)

`tone` exists because Figma's section-header `Label` binds `text/subtle/default` on the text node **and** `icon/subtle/default` on the leading `<element>` slot — both `#6b7786` — while the component hardcoded the `default` pair. One prop drives both halves because the source binds them together; the consumer wanted both, not an app-side icon wrapper.

**`default` emits no modifier class**, so the pre-v1.4.0 output is byte-identical: React renders exactly `class="mn-label"` whether `tone` is omitted or set to `'default'`.

The icon rule reaches the slot **only by inherited `color`** — consumers pass a rendered `<Icon>`, whose `<svg>` carries `fill="currentColor"`, and `ElementWrapper` sets no colour of its own. Measured on the rendered `<svg>` element itself:

| | light default | light subtle | dark default | dark subtle |
|---|---|---|---|---|
| `.mn-label__text` | `rgb(54,60,67)` | `rgb(107,119,134)` | `rgb(207,213,220)` | `rgb(134,149,167)` |
| `<svg>` element | `rgb(54,60,67)` | **`rgb(107,119,134)`** | `rgb(207,213,220)` | **`rgb(134,149,167)`** |
| `.mn-label__required` | `rgb(235,79,82)` | `rgb(235,79,82)` | `rgb(188,63,66)` | `rgb(188,63,66)` |

Light subtle resolves to **`#6b7786`**, matching Figma's binding exactly. The dark value is the DS token's own mapping — **Figma binds only the light value**, so dark is not Figma-verified.

**The section-header glyph is a bare 16×16 icon, not an `IconObject` badge.** Figma's `Label` leading slot is a plain `<element>` with a single bound variable (`icon/subtle/default`) and no fill, background or corner radius — an `IconObject` would bring all three. Recorded because an early triage described it as a badge, which would have been a much larger change.

### Typography

| Size | Label class | Required `*` class |
|---|---|---|
| m | `type-body-m-semibold` (16px) | `type-body-m-semibold` (same size) |
| s | `type-body-sm-semibold` (14px) | `type-body-caption-semibold` (12px — smaller) |

### Geometry tokens

| Property | Token | Value |
|---|---|---|
| Gap between elements | `--brand-scale-100` | 4px |

### Known Figma inconsistencies

- **Required `*` size differs by size**: In size s, the asterisk is caption (12px) while label text is body-sm (14px). In size m, both share the same body/m font. Preserved as-is from Figma.
- Figma shows `help_outline` as the default icon; in code the icon slots are ReactNode for flexibility.

---

## Toggle

**Figma node:** 59:2721  
**Source file:** `xhA5ARVgSeD3gA41lYDqST` · **frame:** `59:2721`

A binary on/off control rendered as a sliding pill track. Uses a hidden native `<input type="checkbox" role="switch">` for semantics; all visual state is driven via CSS sibling combinators.

### Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `size` | `ToggleSize` | `'m'` | `'m'` \| `'l'` |
| `isChecked` | `boolean` | `false` | Controlled; triggers `onChange` |
| `isDisabled` | `boolean` | `false` | |
| `onChange` | `(checked: boolean) => void` | — | |
| `ariaLabel` | `string` | — | Required for icon-only / standalone usage |

### Track × state → token mapping

| state | track background token |
|---|---|
| unchecked default | `--mapped-icon-subtlest-subtlest` |
| unchecked hover | `--mapped-icon-subtlest-subtlest-hover` |
| checked default | `--mapped-surface-primary-default` |
| checked hover | `--mapped-surface-primary-default-hover` |
| disabled (any) | `--mapped-icon-disabled-default` |
| focus ring | `--mapped-border-primary-default` (2px outline, 2px offset) |

### Dot tokens

| Property | Token | Notes |
|---|---|---|
| Background | `--mapped-text-primary-on-color` | Resolves to `#ffffff` in both light and dark |
| Shadow | `--shadow-subtle` | Depth cue — same as card shadow |

### Geometry tokens

| Property | Token | Resolved value |
|---|---|---|
| Track border-radius | `--brand-scale-1800` | 512px → always pill |
| Dot offset (top/left unchecked) | `--brand-scale-50` | 2px |
| **m** track width | `--brand-scale-800` | 32px |
| **m** track height | `--brand-scale-400` | 16px |
| **m** dot size | `--brand-scale-300` | 12px |
| **m** dot checked left | `calc(--brand-scale-800 - --brand-scale-300 - --brand-scale-50)` | 18px |
| **l** track width | `46px` (literal) | 46px — off the ramp (1000=40px/1100=48px); see note below |
| **l** track height | `--brand-scale-600` | 24px |
| **l** dot size | `--brand-scale-500` | 20px |
| **l** dot checked left | `--brand-scale-600` | 24px |

### Known Figma inconsistencies

- **l track width = 46px**: no `--brand-scale-*` token resolves to 46px (nearest ramp steps: 1000=40px, 1100=48px). Previously implemented as `calc(var(--brand-scale-1100) - var(--brand-scale-50))` (48−2=46) — an **audit-flagged HIGH finding**, since this is exactly CLAUDE.md's banned pattern (a calc() curve-fit between unrelated scale tokens fabricating a relationship that doesn't exist in the source). Fixed: now a plain `46px` literal with a FAIL-LOUD comment in `Toggle.css`, pending a Figma Variables fix.
- **Figma dot is an image asset**: The Figma file shows the dot as a raster image asset. Replaced with pure CSS (`border-radius: 50%`, `--shadow-subtle`).
- **No `checked-hover` mapped surface token prior to investigation**: Initial build used `--alias-primary-600` directly. Corrected to `--mapped-surface-primary-default-hover` after confirming the mapped token exists and resolves to `alias-primary-500` in dark mode (vs 600 in light mode) — dark-mode behaviour was wrong before the fix.

---

## Progress Stepper

**Figma node:** 275:4076 (Parts), 275:3988 (component)  
**Source file:** `xhA5ARVgSeD3gA41lYDqST`

A horizontal series of fixed-width pill bars showing progress through a numbered sequence. Active bars (steps completed + current) render in primary blue; future bars render in neutral gray.

### Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `totalSteps` | `number` | `7` | Number of bars to render |
| `currentStep` | `number` | `1` | Steps 1 through `currentStep` render as active |
| `ariaLabel` | `string` | `` `Step {currentStep} of {totalSteps}` `` | Accessible name for the `role="progressbar"`. The dots are anonymous, so without this the bar would have **no** accessible name — the generated fallback prevents that (audit F3). |

### State → token mapping

| state | token |
|---|---|
| Active (completed/current) | `--mapped-icon-primary-default` |
| Inactive (future) | `--mapped-surface-default-default` |

### Geometry tokens

| Property | Token | Resolved value |
|---|---|---|
| Bar width | `--brand-scale-600` | 24px |
| Bar height | `--brand-scale-100` | 4px |
| Bar border-radius | `--brand-scale-1800` | 512px → pill |
| Gap between bars | `--brand-scale-100` | 4px |

### Accessibility

`role="progressbar"` on container with `aria-valuenow`, `aria-valuemin=1`, `aria-valuemax` wired to props.

### Known Figma inconsistencies

None recorded.

---

## Tag

**Figma node:** 105:690  
**Source file:** `xhA5ARVgSeD3gA41lYDqST`

A filter/selection pill rendered as a `<button>`. Two appearances (default on white; overlay on dark surfaces) × two sizes. The "selected" state maps to Figma's "Focus" visual (blue fill).

### Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `label` | `string` | `'Tag'` | Visible text |
| `appearance` | `TagAppearance` | `'default'` | `'default'` \| `'overlay'` |
| `size` | `TagSize` | `'m'` | `'m'` \| `'s'` |
| `isSelected` | `boolean` | `false` | Blue fill — maps to Figma "Focus" state |
| `isDisabled` | `boolean` | `false` | |
| `iconBefore` | `ReactNode` | — | Leading icon slot |
| `iconAfter` | `ReactNode` | — | Trailing icon slot |
| `onClick` | `() => void` | — | |

### Default appearance — state × token mapping

| state | background | border | text/icon |
|---|---|---|---|
| default | `transparent` | `transparent` | `--mapped-text-subtle-default` |
| hover | `color-mix(--mapped-border-primary-default 10%, transparent)` | `--mapped-border-primary-default-hover` | `--mapped-text-primary-default-hover` |
| press | `color-mix(--mapped-border-primary-default 20%, transparent)` | `--mapped-border-primary-default-pressed` | `--mapped-text-primary-default-pressed` |
| selected | `--mapped-surface-primary-default` | `--mapped-surface-primary-default` | `--mapped-text-primary-on-color` |
| disabled | `transparent` | `--mapped-border-disabled-default` | `--mapped-text-disabled-default` |
| focus ring | — | `--mapped-border-primary-default` (2px / 2px offset) | — |

### Overlay appearance — state × token mapping

| state | background | text/icon |
|---|---|---|
| default | `--mapped-surface-overlay-default` | `--mapped-text-primary-on-color` |
| hover | `--mapped-surface-overlay-hover` | `--mapped-text-primary-on-color` |
| press | `--mapped-surface-overlay-label-pressed` | `--mapped-text-primary-on-color` |
| disabled | `--mapped-surface-overlay-default` (opacity 0.5) | `--mapped-text-primary-on-color` |
| focus ring | — | `white` (hardcoded — overlay is always on dark surface) |

### Geometry tokens

| Property | Token | Resolved value |
|---|---|---|
| Border radius | `--brand-scale-100` | 4px |
| Size m padding | `--brand-scale-100` (v) `--brand-scale-50` (h) | 4px / 2px |
| Size s padding | `--brand-scale-50` (all) | 2px |
| Icon/label gap | `--brand-scale-100` | 4px |

### Typography

| size | class | px |
|---|---|---|
| m | `type-body-sm` | 14px regular |
| s | `type-body-caption` | 12px regular |

### Known Figma inconsistencies

- **Hover/press tint backgrounds — no mapped subtle-primary-tint token exists**: `--mapped-surface-primary-default-subtle-hover` resolves to `alias-surface-50` (neutral gray), not a blue tint. Figma source uses `color.blue.50` (#e6f1ff ≈ 10% primary over white) for hover and `color.blue.100` (#cde2ff ≈ 20%) for press. **Superseding the earlier alias fallback**: now derived via `color-mix(in srgb, var(--mapped-border-primary-default) N%, transparent)` (10% hover / 20% press), matching the ToggleChip precedent — this dark-flips correctly, whereas the previous `--alias-primary-50/100` were frozen across themes. Flag for a future Figma Variables addition of proper subtle-primary-tint tokens.
- **Overlay focus ring**: Now uses `--mapped-text-primary-on-color` (was hardcoded `white`). Overlay context is always dark, so it resolves to #ffffff either way; the token form keeps Tag free of raw color literals.

---

## Icon Object

**Figma node:** 221:20  
**Source file:** `xhA5ARVgSeD3gA41lYDqST`

A container that pairs a colored background (circle or square) with an icon child. All 12 solid colors use their brand-400 level; the AI color uses a three-stop gradient.

### Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `color` | `IconObjectColor` | `'gray'` | 12 solid + `'ai'` gradient — see table |
| `shape` | `IconObjectShape` | `'circle'` | `'circle'` \| `'square'` |
| `size` | `IconObjectSize` | `'xl'` | `'xs'` \| `'s'` \| `'m'` \| `'l'` \| `'xl'` \| `'xxl'` |
| `children` | `ReactNode` | — | Icon slot; container sets `color: var(--mapped-text-primary-on-color)` so icons inherit white via `currentColor` |
| `ariaLabel` | `string` | — | When provided, renders `role="img"` |

### Color → token mapping

| color | background token |
|---|---|
| `slate` | `--brand-slate-400` |
| `blue` | `--brand-blue-400` |
| `gray` | `--brand-gray-400` |
| `red` | `--brand-red-400` |
| `orange` | `--brand-orange-400` |
| `green` | `--brand-green-400` |
| `teal` | `--brand-teal-400` |
| `purple` | `--brand-purple-400` |
| `cyan` | `--brand-cyan-400` |
| `yellow` | `--brand-yellow-400` |
| `lime` | `--brand-lime-400` |
| `violet` | `--brand-violet-400` |
| `ai` | `linear-gradient(132.61deg, --brand-blue-400 7.662%, --brand-blue-500 27.411%, --brand-violet-500 78.849%)` |

### Size → token mapping

| size | token | resolved px |
|---|---|---|
| `xs` | `--brand-scale-400` | 16px |
| `s` | `--brand-scale-500` | 20px |
| `m` | `--brand-scale-600` | 24px |
| `l` | `--brand-scale-800` | 32px |
| `xl` | `--brand-scale-1000` | 40px |
| `xxl` | `--brand-scale-1200` | 56px |

**`xs` (added v1.3.0)** extends the existing ratio scale downward using
`--brand-scale-400`, a token that **already existed** — no new token was
introduced and the ramp's shape is unchanged. Demand: Flow 11's `education`
checklist renders the badge at 16×16 six times. The default (`xl`) is
untouched, so no existing call site changes. Verified 16px in both themes.

### Shape → border-radius

| shape | token | value |
|---|---|---|
| `circle` | `--brand-scale-1800` | 512px → always circular |
| `square`, `l` / `xl` / `xxl` | `--brand-scale-200` | 8px = `border-radius/md` |
| `square`, `xs` / `s` / `m` | `--brand-scale-100` | 4px = `border-radius/sm` — **v2.7.0 (Gate 73, G47)**; was 8px, which made the 16px square a circle. Figma: `s` `289:1169`, `m` `289:1145` (DS set `221:20`); `xs` has no DS variant, source is the app instance `I1266:14342;901:8394` |

### Icon color inheritance

Container sets `color: var(--mapped-text-primary-on-color)` (resolves to `#ffffff` in both light and dark). Child `<Icon>` SVGs use `fill="currentColor"` and inherit white.

### Known Figma inconsistencies

- **No mapped token for brand-400 backgrounds**: The 12 solid colors use brand-layer tokens directly. No `--mapped-surface-[color]-default` equivalents exist in the mapped layer for these specific colors/levels.
- **AI gradient**: Extracted from Figma as `linear-gradient(132.61deg, blue-400 → blue-500 → violet-500)`. Uses brand tokens, not alias or mapped. Its `blue-400` first stop **stays at `-400` by decision** (Phase 5.4) — decorative, no text sits on it, and Figma specifies `Blue/400` there.
- **⚠️ `IconObject` no longer shares a palette level with `CardFeaturesAndEducation`.** As of Phase 5.4 the card moved to `-500` while `IconObject` stays on `-400`, so **blue, orange, green and purple resolve to different values in the two components**. This is deliberate, not drift: a card title is text (4.5:1) while an `IconObject` glyph is non-text (3:1), so the two were resolved separately. `IconObject`'s own level is **undecided and deliberately unchanged** — see the "Deliberate divergence" note under `Card`.
- **⚠️ White glyphs on the `-400` swatches fail WCAG AA, in both themes.** Measured across all twelve hues: only `purple` (4.18) approaches 4.5:1, and **8 of 12 fall below even 3:1** for a non-text glyph (`yellow` 1.41, `lime` 1.50, `gray` 1.64, `orange` 1.99, `cyan` 2.03, `green` 2.12, `teal` 2.19, `slate` 2.36). The ratios are identical in light and dark because `--brand-*` never dark-flips — confirmed empirically, not assumed. **Open, not decided** — unlike the card, `IconObject` has had no ramp decision made. Grouped with the `Card` and `TrendIndicator` contrast findings as one token-layer item.

---

## Checkbox

**Figma node:** 148:2139 (component set), 148:2110 (Parts)  
**Source file:** `xhA5ARVgSeD3gA41lYDqST`

A form control with three selection states (unchecked/checked/indeterminate) and error/required/disabled modifiers. Indeterminate state is set via `inputRef.current.indeterminate` in a `useEffect` — HTML does not support a declarative `indeterminate` attribute.

### Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `label` | `string` | `'Label'` | |
| `size` | `CheckboxSize` | `'m'` | `'m'` \| `'l'` |
| `isChecked` | `boolean` | `false` | |
| `isIndeterminate` | `boolean` | `false` | Sets `input.indeterminate`; renders dash icon; `aria-checked="mixed"` |
| `isInvalid` | `boolean` | `false` | Red border + red fill when marked |
| `isRequired` | `boolean` | `false` | Appends `*` in error color **and** sets `required` + `aria-required` on the input |
| `isDisabled` | `boolean` | `false` | |
| `onChange` | `(checked: boolean) => void` | — | |
| `id` | `string` | — | Forwarded to `<input>` |

### Box × state → token mapping

| state | background | border | icon color |
|---|---|---|---|
| unchecked default | `--mapped-surface-page` | `--mapped-border-default-default` | — |
| unchecked hover | `--mapped-surface-primary-default-subtle-hover` | `--mapped-border-disabled-default` | — |
| unchecked press | `--mapped-surface-primary-default-subtle-pressed` | `--mapped-border-subtlest-default` | — |
| checked/indeterminate default | `--mapped-surface-primary-default` | `--mapped-surface-primary-default` | `--mapped-text-primary-on-color` |
| checked/indeterminate hover | `--mapped-surface-primary-default-hover` | `--mapped-border-primary-default-hover` | `--mapped-text-primary-on-color` |
| checked/indeterminate press | `--mapped-surface-primary-default-pressed` | `--mapped-border-primary-default-pressed` | `--mapped-text-primary-on-color` |
| invalid unchecked | `--mapped-surface-page` | `--mapped-border-error-default` | — |
| invalid checked | `--mapped-surface-error-default` | `--mapped-surface-error-default` | `--mapped-text-primary-on-color` |
| disabled | `--mapped-surface-page` (opacity 0.5) | `--mapped-border-disabled-default` | — |
| disabled checked | `--mapped-icon-disabled-default` | `--mapped-icon-disabled-default` | — |
| focus ring | — | `--mapped-border-primary-default` (2px / 2px offset) | — |

### Required asterisk

`color: --mapped-text-error-default`

### Geometry tokens

| Property | Token | Resolved value |
|---|---|---|
| Box-wrap (m) | `24×24px` — `--brand-scale-600` would be 24px but expressed as literal in CSS |
| Box-wrap (l) | `32×32px` — `--brand-scale-800` |
| Visual box | `inset: 25%` inside box-wrap — m: 12×12px; l: 16×16px |
| Box border-radius | `--brand-scale-50` | 2px |
| Label gap | `--brand-scale-100` | 4px |

### Typography

Label: `type-body-sm` (14px regular). Required asterisk: `type-body-caption-semibold` (12px 600).

### Known Figma inconsistencies

- **Figma shows checkmarks/states as image assets**: Pure CSS + inline SVG used instead. SVG paths: checkmark `M1 4L3.5 6.5L9 1` (10×8 viewBox), dash `x1=1 y1=1 x2=9 y2=1` (10×2 viewBox).
- **Required `*` uses `color.text.danger` (#ae2e24) in Figma**: No matching token in our system. Mapped to `--mapped-text-error-default` as closest semantic equivalent. Confirmed inconsistency.
- **Initial build used alias fallbacks for hover/press-checked**: `--alias-primary-600/700` used directly, bypassing `--mapped-surface-primary-default-hover/pressed`. Fixed after token investigation confirmed mapped tokens exist and resolve correctly in both light and dark mode.

---

## Radio

**Figma node:** 149:9752 (component set), 149:9736 (Parts)  
**Source file:** `xhA5ARVgSeD3gA41lYDqST`

A single radio button. Intended to be used in groups via shared `name` attribute on the native `<input>`. Visual structure: hidden native input → 24px icon-wrap → 14×14px circle → 6px inner dot (when checked).

### Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `label` | `string` | `'Label'` | |
| `isChecked` | `boolean` | `false` | Controlled |
| `isInvalid` | `boolean` | `false` | Red border |
| `isRequired` | `boolean` | `false` | Appends `*` in error color **and** sets `required` + `aria-required` on the input |
| `isDisabled` | `boolean` | `false` | |
| `onChange` | `(checked: boolean) => void` | — | Matches Toggle/Checkbox signature |
| `name` | `string` | — | Groups radios for mutual exclusion |
| `value` | `string` | — | Form value |
| `id` | `string` | — | |
| `layout` | `'inline' \| 'row'` | `'inline'` | Gate 97 (G66). `row` = the Network Fee row: [label above description] … [trailing] [16px] [control]. See "Layout: row" below |
| `description` | `string` | — | `row` only; ignored in `inline` |
| `trailingLabel` | `string` | — | `row` only; ignored in `inline` |

### Circle × state → token mapping

| state | background | border | dot |
|---|---|---|---|
| unchecked default | `--mapped-surface-page` | `--mapped-border-subtlest-default` | — |
| unchecked hover | `--mapped-surface-primary-default-subtle-hover` | `--mapped-border-subtlest-default` | — |
| unchecked press | `--mapped-surface-primary-default-subtle-pressed` | `--mapped-border-subtlest-default` | — |
| checked default | `--mapped-surface-primary-default` | `--mapped-surface-primary-default` | `--mapped-text-primary-on-color` |
| checked hover | `--mapped-surface-primary-default-hover` | `--mapped-border-primary-default-hover` | `--mapped-text-primary-on-color` |
| checked press | `--mapped-surface-primary-default-pressed` | `--mapped-border-primary-default-pressed` | `--mapped-text-primary-on-color` |
| invalid unchecked | `--mapped-surface-page` | `--mapped-border-error-default` | — |
| invalid checked | `--mapped-surface-error-default` | `--mapped-surface-error-default` | `--mapped-text-primary-on-color` |
| disabled | `--mapped-surface-disabled-default` | `--mapped-border-disabled-default` | — |
| disabled checked | `--mapped-icon-disabled-default` | `--mapped-icon-disabled-default` | — |
| focus ring | — | `--mapped-border-primary-default` (2px / 2px offset, radius: `--brand-scale-1800`) | — |

### Required asterisk

`color: --mapped-text-error-default`

### Geometry tokens

| Property | Token | Resolved value |
|---|---|---|
| Icon-wrap size | `24×24px` (explicit) | — |
| Circle size | `14×14px` (explicit) | — |
| Circle border-radius | `--brand-scale-1800` | 512px → always round |
| Inner dot size | `6×6px` (explicit) | — |
| Label gap | `--brand-scale-100` | 4px |

### Typography

Label: `type-body-sm` (14px regular). Required asterisk: `type-body-caption-semibold` (12px 600).

### Known Figma inconsistencies

- **Circle and dot sizes (14px, 6px) have no exact token**: `--brand-scale-300 = 12px`, `--brand-scale-400 = 16px` — 14px falls between them. Similarly 6px has no token. Sizes set as explicit pixel values.
- **Required `*` color**: Same as Checkbox — Figma `color.text.danger` (#ae2e24) has no token match; `--mapped-text-error-default` used.
- **Initial build used alias fallbacks for hover/press-checked**: `--alias-primary-600/700` used directly, same class of bug as Checkbox. Fixed after token investigation.

### Layout: row (Gate 97, v2.13.0, G66)

**Figma:** the Network Fee sheet's rows `1063:13768` / `1063:13778` in
`casestudy_02` (`1266:14399`), **detached frames**, 343 × 56. No DS component
draws this row, so its shape is the review thread's ruling (R97-2 to R97-4).

ONE `<label>` wraps the whole row (one native radio, no ARIA wiring), so a tap
anywhere selects it and the name is the row's text: "Regular 60+ Min RM 4.60".
Group rows by `name` inside a consumer `role="radiogroup"` (or `fieldset`)
for native arrow keys. Markup order: `__text` [`__row-label`, `__description`]
→ `__trailing` → the hidden input → `__icon-wrap` (control last).

| Element | Token / class |
|---|---|
| Label (top line) | `--mapped-text-subtle-default`, `.type-body-caption` (12/16 regular) |
| Description | `--mapped-text-default-default`, `.type-body-m` (16/24 regular) |
| Trailing label | `--mapped-text-default-default`, `.type-body-m`, `nowrap` |
| Disabled text (all three) | `--mapped-text-disabled-default` |
| Block padding | `--brand-scale-200` (8px) top and bottom, 0 inline |
| Gaps (text ↔ trailing, trailing ↔ control) | `--brand-scale-400` (16px) |
| Row radius | `--brand-scale-200` (8px), shapes the focus ring only |
| Focus ring (whole row) | `--brand-scale-50` solid `--mapped-border-primary-default`, offset `--brand-scale-50`, under `:has(.mn-radio__input:focus-visible)`; the control's own small ring is off in `row` |
| Control | unchanged: the circle × state table above |

No fill, no border, and no hover, pressed or selected tint on the row
(R97-4): none is drawn. The control keeps the radio atom's own states.
Measured in headless Chromium, both themes: 343 × 56; Tab and arrow keys ring
the whole row; a mouse click or a touch tap shows no ring. `inline` is
unchanged: 48 Radio, 46 MenuItem, 14 Menu and 10 OptionList render paths
pinned, 0 moved.

### Layout: tile (Gate 119, v2.19.0, R119-2)

**Figma:** `_09` Make the app easier for you, Contrast/Theme (`892:8440`): three
choices `892:8481` / `8508` / `8495`, each 86 × 187.39, in a 311-wide row with
4px padding and `space-between`. A choice is the preview (86 × 135.386, raw app
artwork), then the radio above its label. The selection is a 4px
`border/primary/default` border **on the preview** (`892:8482`). There is no
card chrome.

| Prop | Type | Default | Notes |
|---|---|---|---|
| `layout` | `'inline' \| 'row' \| 'tile'` | `'inline'` | `tile` added |
| `media` | `ReactNode` | — | `tile` only: the app's artwork, rendered `aria-hidden`. Ignored in `inline` and `row` |

ONE `<label>` wraps the tile: `__media`, then `__tile-text` [the hidden input,
`__icon-wrap`, `__tile-label`]. `description` and `trailingLabel` are ignored.
`mn-radio--checked` is emitted by the tile branch only. Group tiles by `name`
inside a consumer `role="radiogroup"` for native arrow keys.

| Element | Token / class |
|---|---|
| Tile | column, gap `--brand-scale-200` (8px); radius `--brand-scale-200` (shapes the ring only); no fill, border, padding or shadow |
| Media | radius `--brand-scale-200`, `overflow: hidden`; the app sets its size |
| Selection ring | `::after` on the media, `--brand-scale-100` (4px) solid `--mapped-border-primary-default`, `inset: 0`, above the artwork |
| Ring, checked + disabled (undrawn) | `--mapped-icon-disabled-default` |
| Control ↔ label | column, centred, gap `--brand-scale-100` (4px) |
| Label, unselected | `--mapped-text-subtlest-subtlest`, `.type-body-caption` (2.36:1 on white in light: G101, shipped as drawn) |
| Label, selected | `--mapped-text-primary-default`, `.type-body-caption-semibold` |
| Label, disabled | `--mapped-text-disabled-default` |
| Focus ring (whole tile) | `--brand-scale-50` solid `--mapped-border-primary-default`, offset `--brand-scale-50`, under `:has(.mn-radio__input:focus-visible)`; the control's own small ring is off in `tile` |
| Control | unchanged: the circle × state table above |

No tile hover or pressed state (none drawn). Measured in headless Chromium, both
themes, at 320 / 375 / 430: each tile 86 × 187.38 at x = 4 / 112.5 / 221 in the
311 row, matching Figma; Tab rings the checked tile, ArrowRight moves the
selection and the ring, a pointer press selects with no ring; the accessible
names are the labels alone. `inline` and `row` are unchanged: 24 Radio render
paths hash-pinned with and without `media`, 0 moved.

---

## Tab

**Figma node:** 67:1987 (`Code parts / <Tab>`)
**Source file:** `xhA5ARVgSeD3gA41lYDqST` · **frame:** `149:9246` (Parts documentation frame)

A single interactive tab unit. Intended to be composed inside a `Tabs` container with `role="tablist"`. Draws its label text directly — does not compose the Label component. No Icon or Badge instances.

### Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `label` | `string` | `'Tab'` | Visible text |
| `isSelected` | `boolean` | `false` | Controlled by parent Tabs |
| `onClick` | `() => void` | — | |
| `previewState` | `'hover' \| 'pressed' \| 'focus'` | — | Showcase-only: forces a visual state |
| `ariaControls` | `string` | — | ID of the controlled tab panel |
| `id` | `string` | — | Forwarded to `<button>` |

### State × token mapping

| state | isSelected | background | text token | underline | shadow |
|---|---|---|---|---|---|
| default | false | `transparent` | `--mapped-text-subtlest-subtlest` | — | — |
| default | true | `--mapped-surface-primary-default-subtle` | `--mapped-text-default-default` | `--mapped-border-primary-default` ⚠️ | `--shadow-subtlest` |
| hover | false | `--mapped-surface-primary-default-subtle-hover` | `--mapped-text-subtle-hover` | — | `--shadow-subtlest` |
| press | false | `transparent` | `--mapped-text-subtle-subtle-pressed` | — | — |
| focus | false | `--mapped-surface-primary-default-subtle` | `--mapped-text-subtle-subtle-pressed` | — | focus ring |
| focus | true | `--mapped-surface-primary-default-subtle` | `--mapped-text-default-default` | `--mapped-border-primary-default` | focus ring |

Focus ring: `--mapped-border-primary-default`, 2px outline, 2px offset (per a later
Figma update — was 0 offset originally; the ring now renders at ~10px via the
tab's own 8px corners + the 2px offset, concentric, no separate radius override needed)

### Geometry tokens

| Property | Token | Resolved value |
|---|---|---|
| Padding H | `--brand-scale-400` | 16px |
| Padding V | `--brand-scale-200` | 8px |
| Container border-radius | `--brand-scale-200` | 8px |
| Underline height | `--brand-scale-50` | 2px |
| Underline inset (left/right) | `--brand-scale-200` | 8px |
| Underline bottom offset | `--brand-scale-100` | 4px |
| Underline border-radius | `--brand-scale-50` | 2px |

### Typography

`.type-body-caption-semibold` — Poppins 600 / 12px

### Known Figma inconsistencies

- **`color.border.selected` (#0c66e4) missing from token source** ⚠️: Figma uses this Atlassian token for the underline on `default + isSelected`. No equivalent exists in our mapped layer (nearest blues: `--brand-blue-500 = #046eff`, `--brand-blue-600 = #0358cc`). `--mapped-border-primary-default` (#046eff) used as fallback. Fix requires adding `color.border.selected` to Figma Variables → Token Studio sync.
- **`Snackbar / Text (Paragraph)` in Parts frame (110:4145)**: An annotation/example element with Figma description "This should be replaced by your own slot component, this is just an example." Not a component dependency — not built.
- **Node 149:9246 is the Parts documentation frame**, not the Tab component itself. The actual component is node 67:1987.
- **Only 6 of 8 `state × isSelected` combinations exist in Figma** (67:1987): `default/false`, `default/true`, `hover/false`, `press/false`, `focus/false`, `focus/true`. There is no `hover+isSelected` or `press+isSelected` variant in the source. Code intentionally mirrors this gap — `.tab:hover:not(.tab--selected)` and `.tab:active:not(.tab--selected)` only apply hover/press styling when the tab is unselected, so a selected tab shows no extra hover/press feedback beyond its selected appearance. Inferred, not explicitly specified.

---

## Tabs

**Figma node:** 70:1995 (`Tabs`)
**Source file:** `xhA5ARVgSeD3gA41lYDqST` · **frame:** `149:9124` (Components documentation frame)

A controlled wrapper that composes multiple `Tab` instances inside a `role="tablist"` container. All visual tokens live in the child `Tab` component — `Tabs` itself has no surface, border, shadow, or typography tokens of its own.

### Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `tabs` | `TabItem[]` | — | Array of `{ id: string; label: string }` |
| `selectedId` | `string` | — | Controlled selected tab ID |
| `onChange` | `(id: string) => void` | — | Called on tab click |
| `ariaLabel` | `string` | — | `aria-label` on the `role="tablist"` div |
| `isScrollable` | `boolean` | `false` | Overflow horizontally instead of shrinking. Scrollbar indicator hidden, scrolling preserved. |

`TabItem` type: `{ id: string; label: string }`

### Nested components

- **`Tab`** (67:1987) — imported from `../Tab`. Each `TabItem` maps to one `<Tab>` with `isSelected`, `tabIndex` (roving), and `onClick` wired.

### Keyboard & ARIA

- **Roving tabindex**: exactly one tab is in the tab order (`tabIndex=0`) — the selected tab, or the first tab if selection is absent/unmatched; all others are `tabIndex=-1`, per the WAI-ARIA tablist pattern.
- **Arrow keys**: `ArrowRight`/`ArrowLeft` move selection (automatic activation) to the next/previous tab, wrapping at the ends, and move focus to that tab.
- **Scroll-into-view (`isScrollable` only)**: arrow-key navigation past the visible edge calls `scrollIntoView({ behavior: 'smooth', inline: 'nearest', block: 'nearest' })` on the newly selected tab. This lives in `Tabs` rather than a consumer wrapper because only `Tabs` knows which tab selection moved to. Called optionally (`?.`) — jsdom does not implement `scrollIntoView`.
- **`aria-controls` removed**: the earlier build wired `aria-controls="panel-<id>"` to tabpanels that don't exist (Tabs renders no panels). The dangling reference was removed rather than pointing at absent elements. `Tab` retains an optional `ariaControls` prop for callers who *do* render real panels.

### Token mapping

No colour, typography or shadow tokens at the Tabs level — all delegated to `Tab`. Container CSS:

```css
.mn-tabs { display: flex; align-items: center; }
```

The scrollable variant consumes one spacing token:

| Element | Token |
|---|---|
| `.mn-tabs--is-scrollable` padding / negative margin | `--brand-scale-100` (4px) |

**Why the padding exists.** `overflow-x: auto` promotes `overflow-y` from `visible` to `auto` (CSS Overflow §3 — a non-`visible` value on one axis forces the other), which turns the bar into a scrollport that clips on *all four* edges. That would cut off `Tab`'s focus ring (`--brand-scale-50` outline + `--brand-scale-50` offset = 4px of outset) and the selected tab's `--shadow-subtlest`. The variant pads by exactly that 4px and pulls the same amount back off the margin, so the outer footprint and left edge are identical to the non-scrollable bar. Verified in-browser: ring clearance `0px` in both themes — the padding matches the ring outset exactly, with nothing to spare. **If `Tab`'s focus outline or offset ever grows, this padding must grow with it** or the ring starts clipping again.

Scrollbar indicator suppression is `scrollbar-width: none` / `-ms-overflow-style: none` / `::-webkit-scrollbar { display: none }`. `overflow-x: auto` is retained — only the indicator is hidden, never the scroll behavior (verified: `scrollLeft` reaches `scrollWidth - clientWidth`, indicator height `0`).

### Known Figma inconsistencies

- **Figma node 149:9124 is a Components documentation frame** containing a section header, label, and a single `Tabs` instance (70:1995) — the actual composable component. All annotation scaffolding (purple header, "Tab" label chip) is irrelevant to the code output.
- **Figma renders 4 hardcoded `Tab` children** in the Parts frame. In code, Tabs is data-driven via the `tabs` prop array.

---

## Button Group

**Figma node:** 70:2317 (`Button group`)
**Source file:** `xhA5ARVgSeD3gA41lYDqST` · **frame:** `148:1570` (Components documentation frame)

A composite that pairs a leading "more actions" trigger with a row of primary action buttons. Figma models this as a `count` variant (`"2"` | `"3"`) with a fixed number of hardcoded `Button` children; the code version is data-driven via a `buttons` array so it supports any count ≥ 2, matching the pattern used for `Tabs`.

### Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `buttons` | `ButtonGroupItem[]` | — | Array of `{ label, id?, onClick?, isDisabled? }` — one `Button` per item |
| `onMoreClick` | `() => void` | — | Click handler for the leading `IconButton` trigger |
| `moreAriaLabel` | `string` | `'More actions'` | `aria-label` on the leading `IconButton` |
| `ariaLabel` | `string` | `'Button group'` | Accessible name for the wrapping `role="group"` |

`ButtonGroupItem` type: `{ label: string; id?: string; onClick?: () => void; isDisabled?: boolean }`

The wrapper is a `role="group"` with `aria-label`. React keys use `item.id` when provided, falling back to `` `${label}-${index}` `` (labels alone aren't unique — the showcase intentionally repeats "Button"), so pass `id` for stable identity when items can reorder.

### Nested components

- **`IconButton`** (from `../IconButton`) — leading trigger, `variant="tertiary"` `size="m"`, icon = `more_horiz` (`Icon name="more_horiz" size="l"`). Figma's "icon / button" element has no background/border in any screenshot, matching `tertiary`'s transparent default state.
- **`Button`** (from `../Button`) — one per `buttons` entry, `variant="primary"` `size="m"`, `appearance="default"` (Figma: `type="Primary"`, `state="Default"`).

### Token mapping

No new tokens introduced — `ButtonGroup` only lays out its children:

```css
.button-group { display: inline-flex; align-items: center; gap: var(--brand-scale-100); /* 4px, Figma Scale/100 */ }
```

All surface/border/text/focus tokens are inherited unchanged from `IconButton` and `Button`'s existing token tables (see their respective entries above).

### Known Figma inconsistencies

- **Figma node 148:1570 is a Components documentation frame** containing a section header, a "Button groups" label chip, and the `Button group` instance (70:2317) plus a hidden description box. Only 70:2317 is the real component.
- **Figma models count as a fixed variant** (`Count=2` / `Count=3`, each with hardcoded `Button` children). Code uses a data-driven `buttons` array instead, so any length ≥ 2 works without adding new variants — consistent with the `Tabs` composite pattern.
- **No unique tokens**: every visual property (icon color, button surface/border/text, radius, gap) already exists in the `IconButton`/`Button` token tables; `ButtonGroup` itself only needs `Scale/100` for the inter-item gap.

---

## Toggle Chip

**Figma node:** 12:137 (`filter/chips/toggle`, labeled "Toggle chip")
**Source file:** `xhA5ARVgSeD3gA41lYDqST` · **frame:** `148:2290` (Components documentation frame)

A single-selection toggle chip — button-like pill that flips between an unselected outline state and a selected primary-tinted state. Component: `ToggleChip` (singular), folder `src/components/ToggleChip/`.

**Out of scope, not built:** the same documentation frame (148:2290) also contains a second, unrelated component — `Field` (228:1296), labeled "Chip" — a removable tag with an "×" affordance. It is not nested inside `filter/chips/toggle`, does not match our existing `Chips` component (a status/appearance tag, different purpose), and was explicitly excluded from this build. Noted for future consideration.

### Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `label` | `string` | `'Chip'` | |
| `isSelected` | `boolean` | `false` | |
| `iconLeft` | `ReactNode` | — | Swappable icon slot |
| `iconRight` | `ReactNode` | — | Swappable icon slot |
| `onClick` | `() => void` | — | |
| `previewState` | `'hover' \| 'pressed' \| 'focus'` | — | Showcase only, forces a visual state |

### Variant × state → token mapping

| Figma variant | Border | Background | Label text |
|---|---|---|---|
| `default`, any icon combo | `--mapped-border-subtle-default` | transparent | `--mapped-text-default-default` |
| `Selected`, any icon combo | `--mapped-border-primary-default` | `color-mix(in srgb, var(--mapped-border-primary-default) 10%, transparent)` | `--mapped-text-primary-default` |

Icons are caller-supplied `ReactNode` slots (e.g. `<Icon name="..." />`), coloring via `currentColor` inheritance — **the color is set once on the root `.toggle-chip`** (`color: var(--mapped-text-default-default)`, overridden to `--mapped-text-primary-default` when `.toggle-chip--selected`), and `.toggle-chip__label`/`.toggle-chip__icon` both inherit it via `color: inherit`. This guarantees the icon always matches the label/border in every state without a second token. **Fixed** — icons previously had no color set at all (defaulted to black), so a selected chip's icon didn't follow its blue label/border.

### Geometry

| Property | Token | Px |
|---|---|---|
| Border width | `--brand-scale-25` | 1px |
| Border radius | `--brand-scale-200` | 8px |
| Vertical padding (all variants) | `--brand-scale-300` | 12px |
| Horizontal padding, no icons | `--brand-scale-400` both sides | 16px / 16px |
| Horizontal padding, one icon | `--brand-scale-300` (icon side) / `--brand-scale-400` (opposite side) | 12px / 16px |
| Horizontal padding, both icons | `--brand-scale-250` both sides | 10px / 10px |
| Icon↔label gap (icon present) | `--brand-scale-200` | 8px |
| Icon size | `--brand-scale-400` | 16px |
| Focus outline width/offset | `--brand-scale-50` | 2px |

### Deliberate UX addition: hover/press states

Figma's source (12:137) defines only 2 states — `default` and `Selected` — with **no hover or press variant at all**, for either selection state. This differs from the Tab gap (where Figma defines hover/press but omits only the `hover+selected`/`press+selected` combo): here the omission is total.

**Decision:** added hover/press feedback for the **unselected** state (`--mapped-surface-subtle-hover`/`-pressed` background, `--mapped-text-default-hover`/`-pressed` text, inherited by the icon).

This is a **case-by-case UX call, not a CLAUDE.md mandate and not an automatic extension of the Tag precedent** — CLAUDE.md's "map interaction states to tokens" rule governs which token layer to use once a state is needed, it does not mandate inventing states absent from Figma. Future components with similarly sparse interaction-state source should be evaluated individually, not assumed to get the same treatment automatically.

**REVISED — selected+hover/press added.** Originally the selected state was excluded from hover/press entirely (`:not(.toggle-chip--selected)` on both rules), matching Tab's precedent of respecting Figma's omitted combos. User feedback: a selected toggle chip is still clickable (to deselect) and needs the same interaction feedback as unselected — the omission read as a bug, not a deliberate omission, once live. Fixed by deepening the same border-derived tint on hover/press:

| Selected state | Background |
|---|---|
| default | `color-mix(in srgb, var(--mapped-border-primary-default) 10%, transparent)` |
| hover | `color-mix(in srgb, var(--mapped-border-primary-default) 16%, transparent)` |
| pressed | `color-mix(in srgb, var(--mapped-border-primary-default) 24%, transparent)` |

The 16%/24% steps are not Figma-sourced (Figma has no selected-hover/press variant at all, per above) — chosen to read as a visible brighten/darken of the existing 10% tint, consistent in direction with how the unselected state darkens on press. Border/text color unchanged across selected states.

### Known Figma inconsistencies

- **Figma node 148:2290 is a Components documentation frame** containing two unrelated components ("Toggle chip" / `filter/chips/toggle` and "Chip" / `Field`) plus section-header/label scaffolding. Only `filter/chips/toggle` (12:137) is in scope here.
- **Property value typos in the component set itself**: `iconLeft`/`iconRight` Figma variant values are inconsistently named `"True"` / `"False"` / `"Fals"` (typo) across different variant combinations — a source-side naming defect, not a code issue. Normalized to booleans in the React API.
- **RESOLVED v1.3.0 — the both-icons `10px` was never off-ramp.** This entry previously read: *"not a value on our `--brand-scale` ramp (nearest: `--brand-scale-200`=8px, `--brand-scale-300`=12px). No token matches."* **That claim was wrong when written, not merely stale.** `--brand-scale-250` sits between 200 and 300 and is exactly `10px` — present in `globals.css` and in `design-tokens/Brand/Value.json` (`Scale.250 = 10`), and already consumed for 10px in ten places across the DS at the time, **including `Field.css:12` for padding**. The FAIL-LOUD literal and its comment have been replaced with `var(--brand-scale-250)`. **Pure substitution — computed padding measured `10px` in both themes before and after, unchanged.** No Figma Variables fix is needed; there was never a gap. (The rejection of the `calc()` curve-fit still stands on its own merits — averaging two unrelated steps to manufacture a number remains banned.)
- **Selected-state background has no matching opacity/tint token**: Figma uses `rgba(4,110,255,0.1)` (10%-opacity primary blue), and no rgba/opacity token exists anywhere in the token source. Resolved with `color-mix(in srgb, var(--mapped-border-primary-default) 10%, transparent)` — derived from a real mapped token (dark-mode safe) rather than a hardcoded rgba(). **First use of `color-mix()` in this codebase** — accepted as the standard pattern for future missing-opacity-token cases. Flag for a future Figma Variables addition of a proper tint/overlay token.

---

---

## Filter Chip

**Figma node:** 228:1296 (`filter/chips`, labeled "Filter Chip") — component set on the
`❖ Filter Chips` page (13:183), sibling to `filter/chips/toggle` (12:137 → `ToggleChip`).

**NOT the component this repo shipped as `FilterChip` before v2.0.0.** That one was the
40-tall bordered filter-sheet control and is now `ToggleChip`; this name was freed and
reused. No deprecated alias exists, deliberately — an alias would point at the wrong
component.

Summarises a filter currently in force; dismissed to clear that facet. Component:
`FilterChip`, folder `src/components/FilterChip/`.

### Variants

Four, over two independent boolean axes (`Icon_left` × `Icon_right`), all height 24:

| Figma variant | node | width | code |
|---|---|---|---|
| Default | 228:1294 | 55 | `<FilterChip label />` |
| Variant2 (Icon_right) | 228:1297 | 67 | `+ onDismiss` |
| Variant3 (Icon_left) | 228:1311 | 67 | `+ icon` |
| Variant4 (both) | 228:1321 | 79 | `+ icon + onDismiss` |

**The geometry is derived, then confirmed against all four widths.** With a 31px label
box, padding 4px vertical / 12px on a plain side / 8px on an icon side, 4px gap and
12×12 icons, the model reproduces 55 / 67 / 67 / 79 exactly. Height 24 = 4 + 16
(caption line-height) + 4, which is also the proof that **the source carries no border**
— 1px would make it 26.

### Token mapping

| Figma | value | token | note |
|---|---|---|---|
| radius `Scale/200` | 8 | `--brand-scale-200` | exact |
| padding vertical `Scale/100` | 4 | `--brand-scale-100` | exact |
| padding, plain side `Scale/300` | 12 | `--brand-scale-300` | exact |
| padding, icon side `Scale/200` | 8 | `--brand-scale-200` | exact |
| gap `Scale/100` | 4 | `--brand-scale-100` | exact |
| icon box | 12×12 | `--brand-scale-300` | exact; `<Icon size="xs" />` |
| label type `body/caption-semibold` | Poppins SemiBold 12/16 | `.type-body-caption-semibold` | exact |
| `Dropshadow_default` | `0 0 10px #00000008` | `--shadow-subtlest` | **exact** |
| `icon/default/default` | `#363c43` | `--mapped-icon-default-default` | **exact** in light; flips `#cfd5dc` dark |
| `Neutral02` (label) | `#6b7280` | `--mapped-text-subtle-default` | **TOKEN GAP — see below** |
| background | `surface/elevation/default` = `#ffffff` | `--mapped-surface-elevation-default` | **exact** — confirmed from source, Gate 41 |

### Token-source gap: the label colour

Figma binds the label to `Neutral02` = `#6b7280`. **Nothing in this repo resolves to that
value in any layer** — verified by resolving every declared custom property (brand, alias
and mapped) in both themes. Per the token-source gap protocol no raw value was minted.

Bound instead to `--mapped-text-subtle-default`, which carries the same semantic role
("subtle text") and resolves `#6b7786` light / `#8695a7` dark. That is a 0.4% deviation in
light, and unlike a frozen `#6b7280` it **dark-flips**. Flag for a Figma Variables
addition of a `Neutral02`-backed text token.

Measured on `--mapped-surface-elevation-default`: **4.5572 light / 4.9513 dark**. Both
clear the 4.5 a 12px label needs, but **light clears it by only 0.0572** — this pairing has
almost no headroom and should be re-measured if either token moves. (Figma's own
`#6b7280` would have been 4.8345.)

### Confirmed from source: the background

**Confirmed at Gate 41 (2026-09-02). This entry previously recorded the fill as
INFERRED; it is not — the source binds it.** All four variants (`228:1294` /
`228:1297` / `228:1311` / `228:1321`) carry the Figma variable
`surface/elevation/default` = `#ffffff`, identically. There is **no per-variant
difference**, so the fill stays out of the component's API.

The mapping is closed end to end and exact: `surface/elevation/default` →
`Mapped/Light.json` `surface.elevation.default` = `{Foundations.white}` →
`--mapped-surface-elevation-default: var(--alias-foundations-white)` →
`var(--brand-white)` → `#ffffff`. Dark takes `{Surface.900}` →
`--alias-surface-900` → `--brand-gray-900` → `#262626`. Figma's value and the
light resolution agree exactly — **deviation 0**. `FilterChip.css`'s binding was
already correct and was **not changed**; the contrast figures above stand
unaltered.

**Why the earlier read missed it — the part worth keeping.** `get_variable_defs`
was called on the **component set** (`228:1296`) and returned no fill variable.
Called on any individual **variant symbol** it returns the binding immediately.
A component set is a container for its variants and does not carry their fills,
so **an empty `get_variable_defs` on a component-set node is not evidence that a
property is unbound.** Query a variant.

**The backing rectangle `228:1295` is documentation chrome, not a product
surface.** It is a sibling of the chip frame inside the documentation frame
`148:2290`, is bound to `surface/Default/default` `#e5e5e5`, and is wider and
taller than the chip row it sits behind (435×75 at x=-6, against the frame's
349×64 at x=0). It exists so that white, borderless, shadow-only chips are
visible on a white documentation page — it corroborates the white fill rather
than standing in for it. Do not map it to a token the component consumes.

### API decisions

- **The root is NOT interactive.** The only action the source models is dismissal.
  Making the root a button as well would nest a button inside a button — an a11y
  violation jest-axe fails. A clickable filter pill is `ToggleChip`, not this.
- **`onDismiss` is optional**, because Figma models `Icon_right` as a variant axis with a
  False case. Supplying it is what renders the dismiss button.
- **The dismiss button is a real `<button>`** with `aria-label` defaulting to
  `Remove <label>`, overridable via `dismissLabel`.
- **Both glyph slots are real `ReactNode` slots**, not booleans behind one hard-coded
  icon (the `Link` mistake). `dismissIcon` defaults to `<Icon name="close" size="xs" />`.

### Deliberate addition beyond source

Figma models no interaction state for this component. Hover/press feedback was added
**on the dismiss button only** — a real button with no pointer feedback reads as
decorative. The chip body stays inert. The hover rule is wrapped in
`@media (hover: hover)` per the Gate 40 touch-safe hover guard.

`:active` binds `--mapped-icon-default-label-pressed`, **not** a `-pressed` sibling:
there is no `--mapped-icon-default-pressed` in this DS. In `Mapped/Light.json` the
`icon.default` family is `default`=Neutral.800, `hover`=Neutral.900,
`"Label - pressed"`=Neutral.950 — so this token *is* the family's pressed step,
continuing the same ramp; the name is a Figma artefact. All three icon states measure
≥ 6.41 against the chip surface in both themes.


## Link

**Figma node:** 73:128 (`❖ Link`)
**Source file:** `xhA5ARVgSeD3gA41lYDqST` · **frame:** `73:123` (Components documentation frame)

A leaf hyperlink component — renders a real `<a>` tag. Built as a dependency for Breadcrumbs. No nested component instances (icons come through the `iconBefore`/`iconAfter` slots below, and a hidden non-visual Figma artifact is excluded from the build — see inconsistencies below).

**Revised for Breadcrumbs (post-initial-build):** `iconBefore`/`iconAfter` were originally booleans hardcoding an `open_in_new` icon internally — this violated the composition rule that swappable content must be exposed as `ReactNode` slots, not hardcoded behind a flag. Discovered when Breadcrumbs turned out to reuse the same `❖ Link` part with different icons per instance (`home`, `chevron_right`, none). Fixed to `React.ReactNode`, defaulting to `open_in_new` (preserves original standalone-Link behavior); pass `null` to render no icon. Also added `isCurrent?: boolean` for Breadcrumbs' terminal item (see its own entry).

### Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `label` | `string` | `'Link'` | |
| `href` | `string` | `'#'` | |
| `appearance` | `'default' \| 'subtle' \| 'inverse'` | `'default'` | |
| `size` | `'s' \| 'm'` | `'s'` | See size-inversion note below |
| `weight` | `'regular' \| 'semibold'` | `'regular'` | 600 at either size: `s` 14px, `m` 12px (since v2.15.0). Added v1.4.0 |
| `hasVisited` | `boolean` | `false` | Only meaningful for `default`/`subtle`; `inverse` has no visited variants in source |
| `isCurrent` | `boolean` | `false` | Forces underline without a color/interaction change — sets `aria-current="page"`. Added for Breadcrumbs' terminal item. |
| `iconBefore` / `iconAfter` | `React.ReactNode` | `<Icon name="open_in_new" size="s" />` for both | Pass `null` to render no icon |
| `target` | `'_blank' \| '_self'` | `'_blank'` | `rel="noopener noreferrer"` auto-applied when `_blank` |
| `onClick` | `(e) => void` | — | |
| `previewState` | `'hover' \| 'pressed' \| 'focus'` | — | Showcase only |

### Variant → token mapping (as implemented)

| Appearance | State | Visited | Text token | Underline |
|---|---|---|---|---|
| default | default | false | `--mapped-text-primary-default` | no |
| default | hover | false | `--mapped-text-primary-default-hover` | yes |
| default | press | false | `--mapped-text-primary-default-pressed` | yes |
| default | default | true | `--mapped-text-interactive-default` | yes |
| default | hover | true | `--mapped-text-interactive-default` (same as default+visited) | yes |
| default | press | true | `--mapped-text-interactive-default-pressed` | yes |
| subtle | default | false | `--mapped-text-subtle-default` | no |
| subtle | hover | false | `--mapped-text-subtle-default` (unchanged) | yes |
| subtle | press | false | `--mapped-text-subtle-subtle-pressed` | yes |
| subtle | default/hover | true | `--mapped-text-interactive-default` | yes |
| subtle | press | true | `--mapped-text-interactive-default-pressed` | yes |
| inverse | default | false only | `--mapped-text-primary-on-color` (white) | no |
| inverse | hover/press | false only | `--mapped-text-primary-on-color` (unchanged) | yes |

Icons inherit color via `currentColor` from the label — no separate icon-color token.

### Geometry

| Property | Token | Px |
|---|---|---|
| Icon↔label gap | `--brand-scale-100` | 4px |
| Icon size (both s and m link sizes) | `Icon size="s"` → `--brand-scale-400` | 16px |
| Focus outline width/offset | `--brand-scale-50` | 2px |
| Typography, Size=S | `.type-body-sm` | 14px / 20px, regular |
| Typography, Size=M | `.type-body-caption` | 12px / 16px, regular |

### Weight (v1.4.0) — size × weight matrix

| size | `weight="regular"` | `weight="semibold"` |
|---|---|---|
| `s` | `.type-body-sm` (400 / 14px) | `.type-body-sm-semibold` (600 / 14px) |
| `m` | `.type-body-caption` (400 / 12px) | `.type-body-caption-semibold` (600 / 12px) — source `895:8555`, Gate 104 |

`weight` exists because Figma's section-header "See all" binds the `body/sm-semibold` composite (600 / 14 / 20) and the component had no route to weight 600 — `size='s'` produced weight 400 only. Verified on three separate `❖ Link` instances in `casestudy_02` (`1307:19423`, `1344:9703`, `1344:9793`), all binding `body/sm-semibold` + `text/primary/default` `#046eff`. Real callers: `SectionHeader.tsx` in the MVP, reached from four "See all" headers.

**`m` is weight-invariant BY SOURCE, not by omission.** Figma models the 12px link only as `body/caption` (400 / 12 / 16) — node `1344:9986`, the System-message inline link, which also binds `text/primary/on-color` white. There is no semibold caption link to map, so inventing one would be fabricating source.

> **Correction (Gate 104, v2.15.0, 2026-11-11): this paragraph is now
> historical.** A semibold caption link IS drawn: the high-risk alert's
> explainer link (`casestudy_02` `895:8555`, a raw text node) binds
> `body/caption-semibold` (12px / 600) + `text/primary/default`. R104-5 (= L1)
> therefore filled the cell: `size="m"` + `weight="semibold"` renders
> `.type-body-caption-semibold`, an explicit exception to the additive rule for
> that one path (no component in this repo passed it). The `m` row of the
> matrix above and the `weight` row of the props table are updated. The
> "belongs in a major release" note under "`LinkSize` naming quirk" referred to
> filling this column; that was ruled otherwise. The `s` / `m` naming
> inversion itself is untouched and still parked for a major release.

`Link.css` declares **no `font-weight` of its own** — the typography class swap is the only mechanism.

**Line-height parity across the responsive breakpoint** — `.type-body-sm` and `.type-body-sm-semibold` reference the *same* `var(--responsive-font-copy-body-sm-line-height)`, so semibold tracks regular exactly and introduces no new inconsistency:

| viewport | `.type-body-sm` | `.type-body-sm-semibold` |
|---|---|---|
| ≥ 768px | 20px | 20px |
| < 768px | 16px | 16px |

### `LinkSize` naming quirk — mapping is CORRECT, names are inverted

**`'s'` renders 14px and `'m'` renders 12px.** The option named "m" is *smaller* than the one named "s", which reads backwards.

**This is a naming inversion over a correct mapping, not a rendering defect.** Figma genuinely has two link treatments — `body/sm` (14px) and `body/caption` (12px) — and the two sizes map onto them correctly, confirmed against live nodes in both directions. An earlier triage logged this as a rendering bug; that was wrong and is retracted here.

**Not being renamed.** A rename is breaking for every existing consumer and buys nothing but intuition. If it is ever revisited it belongs in a major release, alongside filling in `m`'s semibold column (which would need a Figma source that does not currently exist).

**Watch out when reading `get_variable_defs` on a `❖ Link`.** Every instance returns `Link/fontSize: 14`, `Link/fontWeight: "Regular"`, `Link/lineHeight: 20`, `color/link/default: #0c66e4`. **These do not describe the visible label.** They belong to a hidden `0.01px`, `opacity-0` "URL (Hidden)" placeholder inside the component (its text is the literal string "Eurorack"). The proof is invariance: those values are byte-identical across `1344:9703` (visible 600 / 14) and `1344:9986` (visible 400 / 12) — a variable set that stays constant while the visible typography changes cannot be describing it.

### Known Figma inconsistencies

- **`Size=M` renders smaller than `Size=S`** (12px vs 14px) — backwards from the usual S<M convention. Preserved literally in the `size: 's' | 'm'` prop rather than silently relabeling; naming is confirmed from source, not a code defect.
- **Hover+visited reuses the plain `--mapped-text-interactive-default` token** instead of the existing `--mapped-text-interactive-default-hover` — confirmed via the actual Figma instance (73:171), not a code shortcut. Replicated exactly rather than "fixed."
- **`inverse` appearance never demonstrates `hasVisited=true`** in source — always renders `--mapped-text-primary-on-color` regardless of the `hasVisited` prop. If a caller passes `hasVisited` with `appearance="inverse"`, the prop is accepted but has no visual effect (matches source, not a bug).
- **Hidden `URL (Hidden)` element excluded from the build**: every Figma instance contains a non-visual paragraph (`opacity-0`, `size-[0.01px]`) carrying Atlassian tokens (`color.link`, `color.link.pressed`, `color.link.visited`, `color.text.subtle`, `color.text.inverse`) that don't exist in our token source. Confirmed via screenshot and design-context inspection that it renders nothing visible — treated as a Figma-internal artifact, not a missing-token gap requiring a fallback.

---

## Breadcrumbs

**Figma node:** 102:2959 (`Breadcrumbs`)
**Source file:** `xhA5ARVgSeD3gA41lYDqST` · **frame:** `88:243` (Components documentation frame)

A composite that renders a sequence of `Link` instances (`appearance="subtle"`) separated by `chevron_right` icons, with an optional leading icon (e.g. `home`) on any item. No variants in source — a single fixed 3-item example instance.

### Nested components

- **`Link`** (from `../Link`) — one per breadcrumb item, `appearance="subtle"` `size="s"`.
- **`Icon`** (from `../Icon`) — `chevron_right` as the separator (passed into each non-last item's `iconAfter` slot), plus any caller-supplied leading icon (e.g. `home`) passed into `iconBefore`.

### Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `items` | `BreadcrumbItem[]` | — | `{ label, href?, icon? }` — `icon` is a leading `ReactNode`, typically only used on the first item |
| `ariaLabel` | `string` | `'Breadcrumb'` | `aria-label` on the wrapping `<nav>` |

### Token mapping

No tokens of its own — everything is delegated to `Link` (`appearance="subtle"` token table) and `Icon`. Layout:

```css
.breadcrumbs { display: flex; align-items: flex-start; gap: 0; }
```

`gap: 0` because the trailing chevron on each non-last item abuts the next item directly, per Figma (confirmed — no spacing between the separator and the next label).

### Terminal item — `isCurrent`

The last breadcrumb in the Figma source (102:2959) renders with underline present by default, visually identical to `Link`'s `subtle` **hover** state, despite not being hovered in the snapshot. This surfaced a real gap in `Link`'s original API (no way to force underline outside the showcase-only `previewState`), resolved by adding `Link`'s new `isCurrent` prop (see Link's own entry) rather than misusing `previewState` for production behavior. `Breadcrumbs` sets `isCurrent` on its last item automatically, which also sets `aria-current="page"`.

### Known Figma inconsistencies

- **Figma node 88:243 is a Components documentation frame** — the actual component is the single `Breadcrumbs` instance (102:2959), not the frame itself.
- **Only a single fixed 3-item example exists in source** — no variant axis for item count. Code is data-driven via the `items` array, consistent with the `Tabs`/`ButtonGroup` pattern of generalizing beyond Figma's fixed example count.
- **Discovered Link's icon-slot API defect during this build**: `Link`'s `iconBefore`/`iconAfter` were originally hardcoded to `open_in_new` behind a boolean, but Breadcrumbs' nested `❖ Link` instances use different icons per position (`home`, `chevron_right`, none) — proof the slots needed to be swappable `ReactNode` content. Fixed retroactively in `Link` (see Link's own entry); not a Breadcrumbs-specific inconsistency, but recorded here since this build is what surfaced it.
- **Terminal item's forced underline** (see `isCurrent` above) — Figma shows this as the resting state of that instance, not an explicit "current page" variant; there's no component description confirming design intent versus a frozen-hover artifact. Treated as intentional (current-page indicator) per the recommended fix, not verified against explicit Figma documentation.

---

## Loader

**Figma node:** 108:131 (`.animation`, internally labeled "Progress bar")
**Source file:** `xhA5ARVgSeD3gA41lYDqST` · **frame:** `107:2970` (Components documentation frame)

A rotating spinner. No nested component instances.

**First CSS `@keyframes` animation in this codebase** — flagged and confirmed with the user before building, same governance as `color-mix()` for Toggle Chips.

### Why this couldn't be read from source like other components

Every other component in this batch had clean vector data or literal pixel/color values to read directly from Figma's generated code. Loader's source (`Step=1`/`Step=2`/`Step=3`, static snapshots of a Prototype-mode rotation) is a **rasterized PNG background** with an SVG dot **stamped on top 5 times at the identical position** — an apparent flattening artifact in the Figma file, not clean vector geometry. There is no path data to read a stroke-width or arc-angle from, and no motion data (duration/easing) exists in static frames at all.

**What was confirmed from source:**
- Container size: 32×32px (all three Step frames and the standalone instance agree)
- Color: `surface/primary/default` = `#046eff`, confirmed via `get_variable_defs` — maps to `--mapped-surface-primary-default`

**What was visually estimated, not sourced** (flagged to the user before building, approved as "build with reasonable estimates"):
- Stroke width: `3px` — no vector data to measure exactly
- Rotation speed: `0.8s linear infinite` — a conventional spinner speed, not derived from the static frames, which can't encode timing

### Implementation

```css
.loader {
  width: var(--brand-scale-800); /* 32px, matches source container exactly */
  height: var(--brand-scale-800);
  border-radius: 50%;
  border: 3px solid transparent;
  border-top-color: var(--mapped-surface-primary-default);
  animation: loader-spin 0.8s linear infinite;
}
@keyframes loader-spin { to { transform: rotate(360deg); } }
```

Standard border-trick spinner: a transparent circle with one edge colored, rotated continuously — reproduces "a colored arc sweeping around a fixed ring" without needing the unrecoverable exact arc geometry from source.

### Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `ariaLabel` | `string` | `'Loading'` | Sets `role="status"` + `aria-label` on the spinner element |

### Known Figma inconsistencies

- **Source uses a rasterized PNG + duplicated flattened SVG elements**, not clean vector paths — first component in this batch where exact geometry couldn't be extracted rather than merely being off the token ramp (contrast with Toggle Chips' literal-10px case, where the *value* was knowable but token-less; here the *value itself* isn't reliably knowable from source).
- **Stroke width (`3px`) and rotation speed (`0.8s linear`) are estimates**, not sourced values — recorded here explicitly so they aren't mistaken for confirmed design decisions in the future. If exact values become available (e.g. a cleaner Figma export or designer input), update this component and this note together.
- **Container size and color ARE real, confirmed source values** (32px, `surface/primary/default`) — only the stroke/motion values are estimated.

---

## Field

**Figma node:** 39:1367 (`Field` component set)
**Source file:** `xhA5ARVgSeD3gA41lYDqST` · **frame:** `149:2515` (Components documentation frame)

A text input. Bordered box → leading icon · [optional floating label + input] ·
trailing icon. Re-read per-variant via `get_design_context` (all values below
are confirmed from source, not inferred — an earlier draft that inferred from
screenshots got padding, the focus ring, invalid width, disabled text, and the
Subtle appearance wrong).

### Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `appearance` | `'standard' \| 'subtle'` | `'standard'` | Subtle = transparent until focus |
| `label` | `string` | — | Floating label (Figma `Label=True`); real `<label htmlFor>` |
| `placeholder` | `string` | — | |
| `value` / `defaultValue` | `string` | — | Controlled / uncontrolled |
| `onChange` | `(value: string) => void` | — | Passes the new string |
| `leadingIcon` / `trailingIcon` | `React.ReactNode` | — | Icon slots (`<Icon>`, 20px) |
| `isCompact` | `boolean` | `false` | Square, icon-only field |
| `isDisabled` | `boolean` | `false` | |
| `isInvalid` | `boolean` | `false` | Sets `aria-invalid`; 2px error border |
| `isRequired` | `boolean` | `false` | `required` + `aria-required`; visual `*` |
| `id` | `string` | — | Forwarded to `<input>`; auto-generated via `useId()` if omitted |
| `name` | `string` | — | Forwarded to `<input>` |
| `type` | `string` | `'text'` | Forwarded to `<input type>` |
| `ariaLabel` | `string` | — | Accessible name when no visible `label` |
| `previewState` | `'hover' \| 'focus'` | — | Showcase only |

### Variant axes

`Appearance` (Standard/Subtle) × `Label` (T/F) × `Is compact` (T/F) ×
`State` (Default/Hover/Focus/Typing/Filled) × `Is disabled` × `Is Invalid`.
In code, State is interaction-driven — `:hover`, `:focus-within` (persists until
blur), and placeholder-vs-value colour are native; the rest are props.

### State → token mapping (Standard, confirmed)

| State | Background | Border | Value/placeholder text |
|---|---|---|---|
| Default | `--mapped-surface-primary-default-subtle` | 1px `--mapped-border-subtlest-default` | placeholder `--mapped-text-subtle-default` |
| Hover | `--mapped-surface-primary-default-subtle-hover` | 1px `--mapped-border-primary-default-subtle-hover` | `--mapped-text-subtle-default` |
| Focus | `--mapped-surface-primary-default-subtle` | 2px `--mapped-border-primary-default` + glow ring | placeholder `--mapped-text-subtle-default` |
| Typing | same + glow ring | 2px `--mapped-border-primary-default` | value `--mapped-text-default-default` |
| Filled | `--mapped-surface-primary-default-subtle` | 1px `--mapped-border-subtlest-default` | value `--mapped-text-default-default` |
| Invalid | `--mapped-surface-primary-default-subtle` | 2px `--mapped-border-error-default` | `--mapped-text-default-default` |
| Disabled | `--mapped-surface-disabled-default` | 1px `--mapped-border-disabled-default` | `--mapped-text-disabled-on-color` (icons `--mapped-icon-disabled-on-color`) |

**Subtle appearance:** transparent background and border at rest *and* on hover;
only Focus adds the 2px blue border + glow ring. Invalid/disabled apply the same
error/disabled tokens as Standard.

**Focus glow ring** (`::after`): `inset -4px` (`--brand-scale-100`), `2px`
(`--brand-scale-50` = Border Width/sm) solid `--mapped-surface-primary-default`,
`border-radius --brand-scale-250` (10px = border-radius/lg), `opacity 0.25`. It
persists via `:focus-within` until the input blurs — the "stays blue until you
click away" behaviour.

Icons colour via `--mapped-icon-subtle-default` (currentColor through `<Icon>`).

### Geometry (confirmed)

| Property | Token | Px |
|---|---|---|
| Horizontal padding | `--brand-scale-300` | 12px |
| Vertical padding (no label / labeled) | `--brand-scale-250` / `--brand-scale-200` | 10px / 8px |
| Radius | `--brand-scale-200` | 8px (border-radius/md) |
| Border width (default / focus·invalid) | `--brand-scale-25` / `--brand-scale-50` | 1px / 2px |
| Icon↔stack gap | `--brand-scale-200` | 8px |
| Label→input gap | `--brand-scale-50` | 2px |
| Icon size | via `<Icon size="m">` | 20px |
| Compact | `--brand-scale-300` padding, square | 44×44 |
| Demo width | — | 240px (caller-controlled in practice) |

`box-sizing: border-box` keeps the box stable as the border grows 1→2px on focus.

### Typography

Label: `.type-body-caption` (12px). Input/placeholder: `.type-body-m` (16px).

### Known Figma inconsistencies

- **Caret** in the Focus/Typing variants uses Atlassian `color.text` (#172b4d),
  a token with no equivalent in our system — irrelevant in code because a real
  `<input>` renders its own caret (`caret-color: --mapped-text-default-default`).
- **`border/default` (#e5e5e5)** appears in the set's aggregate `get_variable_defs`
  but was not used by any variant actually read (Standard all states, Subtle
  default/hover/focus, labeled, compact) — likely a leftover/unused token in the
  Figma set. Not applied.
- **`get_design_context` reliability**: the tool times out (~300s) when called on
  the whole component set or with `forceCode`, but returns fine on individual
  variant nodes — that per-variant approach is how this entry was sourced.

---

### Inside a `FormField` (Gate 91, v2.10.0)

`Field` reads `FormField`'s context. Outside a `FormField` it renders v2.9.0's
markup byte for byte: 27 render paths are pinned by sha256 in
`Field.formField.test.tsx`. Inside one:

| | outside (unchanged) | inside a `FormField` |
|---|---|---|
| visible `label` | floating label rendered | **not rendered**, and no `mn-field--labeled`. The wrapper's label replaces it |
| accessible name | `<label for>` or `ariaLabel` | `aria-labelledby` = the wrapper's label. `ariaLabel` is dropped |
| `aria-describedby` | none | the ids of the messages shown, error first |
| `aria-invalid` | `isInvalid` | `isInvalid` **or** an error line is present |
| visual invalid state | `isInvalid` | `isInvalid` only. Figma's `Input` draws its error line beside a `Field` at `Is Invalid=False`, so the wrapper never repaints the control |
| compact | role="img" box | unchanged. It has no input to wire |

**Figma disagreement, recorded.** `Input`'s default control is `Field`
`Label=True` (`39:1085`), so the DS file draws the wrapper's label and the
Field's floating label together. The rule here is that a control inside a
`FormField` renders no second visible label. The case study never puts `Field`
inside an `Input`.

### Message line on a bare `Field` (Gate 102, v2.14.0)

Outside a `FormField`, `Field` can carry its own message line (R102-1). Figma
draws no message on the `Field` set (`39:1367`: 35 variants, none taller than
58px), so the line follows the DS `Input` (`191:11583`), which does: its
`Frame 441` stacks the Field and `<Error message>` with gap `Scale/100`.

| Prop | Type | Default | Notes |
|---|---|---|---|
| `error` | `ReactNode` | — | Error line (`FieldMessage tone="error"`). Sets `aria-invalid="true"`; its id joins `aria-describedby`. Replaces `helper` while present. Does **not** add `mn-field--invalid`: pass `isInvalid` for the red border |
| `helper` | `ReactNode` | — | Helper line (`FieldMessage tone="helper"`), linked the same way. Hidden while `error` shows |
| `ariaDescribedBy` | `string` | — | Caller's description id(s), kept first in `aria-describedby` |
| `inputMode` / `maxLength` / `autoComplete` | — | — | Passed to the `<input>` |

`undefined`, `null`, `false` and `''` render no line (`isPresent`, shared
with `FormField`). Inside a `FormField`, `error` and `helper` are ignored and
`ariaDescribedBy` is kept first, before the wrapper's ids (R102-2). A compact
field ignores all four message props.

| part | token / value |
|---|---|
| wrapper `.mn-field-group` (only while a line shows) | flex column, `align-items: flex-start`, gap `--brand-scale-100` (4px), `width: min-content` (hugs the 240px box; a long line wraps under it) |
| `.mn-field-group--fill` (with `sizing="fill"`) | `width: 100%`, `flex: 1 1 0`, the same as `.mn-field--fill` |
| the box inside | unchanged; `flex: none` holds it at its content height on the column axis |
| the line | `FieldMessage`, unchanged (see Field Message) |

Measured in the showcase (headless Chromium, both themes): box 343 × 60
(62 with `isInvalid`), line 4px below it, hugging its text (201.19px for
"We couldn’t find this account."). Accessible name "Account Number",
description = the line, `invalid` true for the error and false for the
helper, read through the accessibility tree. Error glyph and text are
FieldMessage's own figures.

### Read-only (Gate 119, v2.19.0, R119-3)

**Undrawn in Figma.** The `Field` set (`39:1367`) has no read-only variant, and
the `_05` review screen (`890:9872`) draws its five values as plain Filled
fields. The look is the review thread's ruling (F2 = B).

| Prop | Type | Default | Notes |
|---|---|---|---|
| `isReadOnly` | `boolean` | `false` | Native `readOnly` on the `<input>`. Focusable, selectable, announced as read-only; `onChange` never fires from typing. Ignored by `isCompact`. Not `isDisabled` |

`mn-field--readonly` is added last in the class list, so every v2.18.0 class
string is unchanged with the prop off (27 FIELD_CASES hash-pinned, 0 moved).

| part | token / value |
|---|---|
| fill (standard and subtle) | `--mapped-surface-subtlest-default` |
| border | unchanged at rest; hover and focus restate it (no hover tint, no typing border) |
| glow (`::after`) | none |
| focus ring | `--brand-scale-50` solid `--mapped-border-primary-default`, offset `--brand-scale-50`, under `:has(.mn-field__input:focus-visible)` |
| invalid | keeps its 2px `--mapped-border-error-default` border while focused |
| cursor / caret | `default` / `transparent` |

Every rule is a new class or `:has()` on a new class, guarded
`:not(.mn-field--disabled)`; no v2.18.0 selector or declaration is edited. The
hover override sits inside `@media (hover: hover)`; the forced `--hover` override
is ungated, like every forced state.

Measured (headless Chromium, both themes): fill `#f9f9f9` light / `#131313` dark;
border stays 1px `#cacaca` / `#bdbdbd` on hover and focus; no glow; ring 2px
`#046eff` offset 2px. Typing changes nothing. **Chromium matches
`:focus-visible` on any text input it focuses, read-only included, so the ring
also shows after a pointer press** (a button or radio press shows none).

### Trailing action (Gate 119, v2.19.0, R119-4)

**Figma:** `_08` Create A Password (`891:9536`, `891:9512`): a `Field` whose
trailing `<element>` (Size M, 20 × 20) holds `visibility_off` in
`icon/subtle/default`. No hit area and no revealed state are drawn.

| Prop | Type | Notes |
|---|---|---|
| `trailingAction` | `{ icon: IconName; label: string; onClick: () => void; isPressed?: boolean }` | In a union with `trailingIcon`: one or the other, by type. Ignored by `isCompact` |

A `<button type="button">` with the decorative span's classes
(`mn-field__icon mn-field__action`), so its box is the span's 20 × 20 and its
glyph colour is the span's token. The glyph is `Icon` at `size="m"`. `label` is
the accessible name and should stay constant ("Show password"); `isPressed`
makes it a toggle with `aria-pressed`. Never pass a changing name AND
`isPressed`. The button is disabled with the field.

| part | token / value |
|---|---|
| UA chrome | stripped: no margin, padding, border or background; `font: inherit` |
| radius | `--brand-scale-100` (shapes the ring only) |
| hit area | `::after`, `inset: calc(-1 * var(--brand-scale-300))`: 20 + 2 × 12 = 44 × 44, out of flow |
| focus ring | `--brand-scale-50` solid `--mapped-border-primary-default`, offset `--brand-scale-50` |
| field while the action has keyboard focus | its resting border (1px subtlest; transparent for subtle; 2px error for invalid) and no glow, by `:has(.mn-field__action:focus-visible)` |

`:focus-within` is not edited, so a POINTER press on the action still lights the
typing border and glow (G103). Measured (headless Chromium, both themes, 320 /
375 / 430): the button's rect equals the decorative span's; `elementFromPoint`
hits it 21px out from its centre in all four directions and misses at 23px; the
field stays 60 tall; Tab order is input → button; Enter and Space toggle
`aria-pressed`.

## Select

**Figma node:** 42:949 (`Select` component set)
**Source file:** `xhA5ARVgSeD3gA41lYDqST` · **frame:** `149:4539` (Components documentation frame)

The base of the input/select family — a **searchable combobox** trigger. Same
box as `Field` plus a built-in trailing chevron (`icon_chevron_expand_more`).
Rendered as `<div>` wrapping a real `<input role="combobox">`; the dropdown
`<Menu>` is an **app-provided slot** (Figma marks its own menu as a replaceable
example). First of three sets read from this frame; `Select / Transfer` and
`Select / Wallet Account` extend it via slots (built separately).

**Showcase composition**: `menuSlot` is populated with a real `<Menu
searchBar={false}>` wrapping `<MenuItem type="default">` rows (one per
option). `searchBar` is `false` because filtering already happens through
this component's own input — a second search field inside the menu would
duplicate it.

### Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `appearance` | `'standard' \| 'subtle'` | `'standard'` | Subtle = transparent until focus |
| `label` | `string` | — | Floating caption; real `<label htmlFor>` |
| `placeholder` | `string` | — | |
| `value` | `string` | — | Search query while typing, or the chosen value's label |
| `onSearchChange` | `(value: string) => void` | — | Fires as the user types; app filters its menu |
| `searchable` | `boolean` | `true` | `false` → read-only input (plain select) |
| `isOpen` / `onOpenChange` | `boolean` / `(o) => void` | — | Controlled open state (uncontrolled if omitted) |
| `menuSlot` | `React.ReactNode` | — | Dropdown content, rendered below when open |
| `leadingSlot` | `React.ReactNode` | — | Leading decoration (wrap in `ElementWrapper`) |
| `isSelected` | `boolean` | `false` | Figma `Selected` — persistent blue border + ring |
| `isDisabled` / `isInvalid` | `boolean` | `false` | |
| `id` | `string` | — | Forwarded to `<input>`; auto-generated via `useId()` if omitted |
| `name` | `string` | — | Forwarded to `<input>` |
| `ariaLabel` | `string` | — | Accessible name when no visible `label` |
| `previewState` | `'hover' \| 'focus'` | — | Showcase only |
| `sizing` | `'fixed' \| 'fill'` | `'fixed'` | **Added v2.1.0 (Gate 45)** — see below |

### `sizing` (added v2.1.0, Gate 45 — closes gap G15)

`.mn-select` declares `width: 320px`, and its own comment called that value
"caller-controllable" while `SelectProps` exposed **neither a `sizing` prop nor
a `className`**. There was no mechanism to control it with, so the comment was
not true. Measured in the MVP: the control rendered **320 wide in a 343 column**,
23px short, at both 375 and 430. This is gap B2 on `Field` again, on a different
component.

| | |
|---|---|
| values | `'fixed'` (default, today's 320px box) and `'fill'` |
| modifier | `.mn-select--fill`, declared **after** the base rule — equal specificity (0,1,0), so source order is what makes it win |
| releases | `width: 100%` |
| also sets | `flex: 1 1 0` |

**`width: 100%`, not CardBalance's `width: auto`.** This follows `Field.sizing`
(v2.0.0) rather than `CardBalance.sizing` (v1.11.0), for Field's reason:
`.mn-select` declares a hard `width`, not a `max-width`, so releasing it to
`auto` would size the control to its **content** — narrower than `'fixed'`, the
exact trap CardBalance's own comment warns about. `box-sizing: border-box` sits
on `.mn-select__control`, and the root box carries no padding or border of its
own, so 100% needs no adjustment.

**`'fixed'`, not `'hug'`** — the default is a literal 320px box, not a
hug-contents one, so Figma's `hug` would name behaviour this component does not
have. Same reasoning CLAUDE.md records for the two `Card` instances.

**Nothing outranks `'fill'` here, and that is a real difference from `Field`.**
`Field` had to declare `--fill` **before** `--compact` so that `isCompact` with
`sizing="fill"` stayed a square icon-only box. `Select` exposes no compact
variant and no other geometry-owning prop, so there is no shape contract to
order against and no ordering hazard to preserve.

**Verify by DECLARATION, not by pixels.** Any container at or under 320px
renders both modes identically and proves nothing — the standing rule for this
prop family. The unit tests assert the modifier composes correctly alongside the
`appearance` modifier; they cannot assert width, because `vitest.config.ts` sets
no `test.css` option and no stylesheet is ever applied in jsdom.

> **NOT FIXED, and deliberately: `SelectTransfer` and `SelectWalletAccount`
> carry the identical literal.** `SelectTransfer.css:9` and
> `SelectWalletAccount.css:16` both declare `width: 320px` with the same
> "caller-controllable" comment, and neither exposes a `sizing` prop or a
> `className` either. They are **independent components** — own root classes,
> they do not compose `Select` — so this fix does not reach them. G15 names
> `.mn-select` only; the two siblings are registered as **new gap G19** and were
> not touched at Gate 45.

### State → token mapping

| State | Background | Border | Text |
|---|---|---|---|
| Default | `--mapped-surface-primary-default-subtle` | 1px `--mapped-border-subtlest-default` | placeholder `--mapped-text-subtle-default` |
| Hover | `--mapped-surface-primary-default-subtle-hover` | 1px `--mapped-border-primary-default-subtle-hover` | subtle |
| Focus / Typing | `--mapped-surface-primary-default-subtle` | 2px `--mapped-border-primary-default` + glow ring | value `--mapped-text-default-default` (typing), caret native |
| Filled | `--mapped-surface-primary-default-subtle` | 1px `--mapped-border-subtlest-default` | value `--mapped-text-default-default` |
| Selected | `--mapped-surface-primary-default-subtle` | 2px `--mapped-border-primary-default` + glow ring | value `--mapped-text-default-default` |
| Invalid | `--mapped-surface-primary-default-subtle` | 2px `--mapped-border-error-default` | value default |
| Disabled | `--mapped-surface-disabled-default` | 1px `--mapped-border-disabled-default` | `--mapped-text-disabled-default` (chevron `--mapped-icon-disabled-default`) |

Placeholder-vs-value colour is native (`input` colour = `--mapped-text-default-default`,
`::placeholder` = `--mapped-text-subtle-default`). Chevron: `--mapped-icon-subtle-default`.

**Focus/Selected glow ring** (`::after`): `inset -4px` (`--brand-scale-100`), 2px
(`--brand-scale-50`) solid `--mapped-surface-primary-default`, `border-radius
--brand-scale-250` (10px), `opacity 0.25` — identical to Field.

### Geometry (confirmed)

| Property | Token | Px |
|---|---|---|
| Padding | `--brand-scale-200` / `--brand-scale-300` | 8px / 12px |
| Radius | `--brand-scale-200` | 8px |
| Border (default / focus·invalid) | `--brand-scale-25` / `--brand-scale-50` | 1px / 2px |
| Gap (row / label→input) | `--brand-scale-200` / `--brand-scale-50` | 8px / 2px |
| Chevron | `<Icon size="m">` | 20px |
| Demo width | — | 320px (caller-controllable) |

Typography: label `.type-body-caption` (12px), value/input `.type-body-m` (16px).

### Accessibility

Real `<input role="combobox">` with `aria-expanded` and `aria-controls` set
**only while the menu is open** (no dangling reference). `aria-autocomplete="list"`
is conditional on `searchable` (default `true`) — when `searchable={false}`
(read-only, plain-select mode) it's omitted, not set to `"list"`.
Chevron is a `tabIndex={-1}` toggle button with an `aria-label`. Keyboard menu
navigation belongs to the app-provided menu.

### Known Figma inconsistencies / decisions

- **Disabled uses `text/icon-disabled-default` (#cfd5dc), not the `on-color`
  variant** — differs from Field's disabled choice; confirmed per-variant from
  source, so Select is not a blind copy of Field.
- **`Typing` state = searchable/open** — real editable input + caret + an open
  menu. The menu is an app slot (Figma: *"we suggest creating your own slot
  component"*); Select owns only the query/open state and exposes `menuSlot`.
  Select does not own option data or filtering.
- **`get_design_context` reliability**: times out on the whole set / parallel
  calls; reliable one variant at a time — how this was sourced.

---

## Select / Transfer

**Figma node:** 189:2229 (`Select / Transfer`)
**Source file:** `xhA5ARVgSeD3gA41lYDqST` · **frame:** `149:4539` (Components documentation frame)

Amount input + currency picker, used for currency/crypto transfers. Extends
`Select`'s combobox model: two independent slot-driven dropdowns (amount
menu, currency menu), both app-provided per Figma's own annotation.

**Showcase composition**: both `menuSlot` (recipient search) and
`currencyMenuSlot` are populated with a real `<Menu searchBar={false}>`
wrapping `<MenuItem type="default">` rows — `searchBar` is `false` on both
for the same reason as `Select` (the amount input is its own search field)
and because the currency list is short and fixed (no search needed). The
currency rows additionally pass a flag swatch via `iconSlot`.

> **Provenance note**: initially built with several appearance/state
> combinations extrapolated rather than individually read (disclosed at the
> time). This entry reflects a full confirmation pass — every state listed
> below with "CONFIRMED" was read directly from its own Figma variant node,
> not inferred. Three of those confirmations **overturned** the original
> extrapolation (Hover, Invalid, and the disabled text token) — see "Known
> Figma inconsistencies" for what changed and why it wasn't guessable.

### Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `appearance` | `'standard' \| 'subtle' \| 'attention'` | `'standard'` | Attention = underline style |
| `label` | `string` | — | Caption label above the amount |
| `caption` | `string` | — | Gate 97 (G64). A description of the value in the label slot, e.g. "0.313 ETH". See "`caption`" below |
| `placeholder` / `value` | `string` | — | Amount field |
| `onAmountChange` | `(value: string) => void` | — | |
| `currencyLabel` | `string` | — | Currency code, e.g. `"MYR"` |
| `currencyFlag` | `React.ReactNode` | — | Wrap in `<ElementWrapper size="m">` (20px) — the Malaysian flag asset isn't in the codebase yet, so the showcase uses a placeholder |
| `onCurrencyClick` | `() => void` | — | Opens the currency picker |
| `currencyMenuSlot` / `menuSlot` | `React.ReactNode` | — | App-provided dropdowns (currency / amount) |
| `isCurrencyOpen` / `isOpen` + `onOpenChange` | `boolean` | — | Controlled open state for each menu |
| `isSelected` / `isDisabled` / `isInvalid` | `boolean` | `false` | |
| `id` | `string` | — | Forwarded to the amount `<input>`; auto-generated via `useId()` if omitted |
| `ariaLabel` | `string` | — | |
| `previewState` | `'hover' \| 'focus'` | — | Showcase only |

### State → token mapping — Standard / Subtle

Same box tokens as `Select` (shared box: default/hover/focus/invalid/disabled
all match). `justify-content: space-between` (amount left, currency picker
right). Amount typography: `.type-body-lg` (20px, regular). See `Select`'s
entry for the full box token table; not repeated here.

### State → token mapping — Attention (all CONFIRMED, read per-variant)

| State | Border | Text (label/amount/currency) | Shape |
|---|---|---|---|
| Default | bottom-only 2px `--mapped-border-primary-default` | `--mapped-text-subtle-default` (label/currency), placeholder subtle / value `--mapped-text-default-default` | underline, top-rounded (`8px/8px/0/0`) |
| Hover | bottom-only 2px `--mapped-border-primary-default-hover` | **all text** → `--mapped-text-subtle-hover` (label, amount, divider, currency) | underline (unchanged shape) |
| Focus | **unchanged from Default** — no color/width/ring change | unchanged from Default | underline (unchanged) |
| Typing | same as Focus + value/caret shown | value → `--mapped-text-default-default` (same convention as Default's filled value) | underline (unchanged) |
| Filled | same as Default, value present | value → `--mapped-text-default-default` | underline (unchanged) |
| Selected | identical to Filled | identical to Filled | underline (unchanged) |
| Currency Focus | unchanged from Default | **only** the currency label/code → `--mapped-text-subtle-hover`; amount side untouched | underline (unchanged) |
| Currency Typing | same as Currency Focus (typing happens in the nested menu's own search field, not this control) | same as Currency Focus | underline (unchanged) |
| **Invalid** | **full box** — 2px `--mapped-border-error-default` on **all 4 sides** | unchanged from Default | **shape changes** to a full 8px-radius box (not underline) |
| Disabled | bottom-only 2px `--mapped-border-disabled-default` | **all text** → `--mapped-text-disabled-on-color` (not `-default`); flag `opacity: 0.5` | underline (unchanged) |

Divider: `--mapped-text-default-default` at rest, `--mapped-text-subtle-hover`
on hover, `--mapped-text-disabled-on-color` when disabled. Chevron mirrors the
currency label's color logic (`--mapped-icon-subtle-hover` on currency-focus).

### Geometry (confirmed)

Same box padding/radius/gaps as `Select`. Attention-specific: amount uses
`.type-header-h5` (24px), label uses `.type-body-caption-semibold`, and the
divider is 2px (`--brand-scale-50`) wide with `--brand-scale-50` margin on
each side.

### Accessibility

Amount input: `role="combobox"`, `aria-expanded`, `aria-controls` (only when
open), `aria-autocomplete="list"`. Currency chevron: `aria-haspopup="listbox"`,
`aria-expanded={isCurrencyOpen}`, `aria-controls` (only when open). Both
dropdowns are app slots — keyboard navigation within them is the app's
responsibility.

### Known Figma inconsistencies

- **Hover is a full text+border repaint, not just a border-color change** —
  confirmed via 189:9675; every text node (label, amount, divider, currency)
  moves to `text/subtle/hover`. This was NOT the original implementation
  (which had no Attention-specific hover rule at all) and would not have
  been guessable from Default alone.
- **Invalid changes shape entirely** — confirmed via 189:9666: switches from
  the underline style to a full bordered box (2px error, all 4 sides, full
  8px radius), unlike every other Attention state which keeps the underline
  unchanged. The original implementation only recolored the bottom border —
  wrong. This is the most surprising finding in this component; there was no
  way to predict it from adjacent states.
- **Focus/Selected/Filled/Typing/Currency-Focus/Currency-Typing all leave the
  border completely unchanged** (`#046eff`, same as Default) — confirmed
  across 189:9693, 189:9746, 189:9657, 189:9707. Attention never gets the
  glow ring that Standard/Subtle get on focus. This makes sense in hindsight
  (Attention's Default already looks "active"/emphasized) but was flagged
  and verified rather than assumed.
- **Attention's disabled text token differs from Standard/Subtle's** —
  `text/disabled/on-color` (#b6bfca) vs `text/disabled/default`. Standard/
  Subtle's disabled token for *this* component was not individually
  re-confirmed (it reuses `Select`'s confirmed choice for the shared box) —
  flagged as a lower-confidence assumption than the Attention finding, which
  was read directly.
- **`get_design_context` reliability**: whole-set and parallel calls time
  out at ~300s; single-variant sequential calls succeed reliably. All ten
  Attention state variants plus the Standard/Subtle base were read this way.

### Inside a `FormField` (Gate 91, v2.10.0)

`SelectTransfer` reads `FormField`'s context. Outside a `FormField` it renders
v2.9.0's markup byte for byte: 28 render paths are pinned by sha256 in
`SelectTransfer.formField.test.tsx`. Inside one:

- **The caption `label` is not rendered**, in every appearance. Flow 4's
  amount (`I1266:14392;1057:11149;191:11587`) sets `Label#41:8` false inside
  `Input` Type=Transfer, so the wrapper's "Transfer Amount" is the only
  label.
- **The amount combobox is named by `aria-labelledby`**, pointing at the
  wrapper's label. `ariaLabel` is dropped.
- **`aria-describedby`** lists the messages shown, error first.
- **`aria-invalid="true"` while an error line shows.** `combobox` supports
  it. The visual invalid state stays on `isInvalid`.
- **The currency button is not touched.** It keeps its own name, "Choose
  currency", and is not described by the field's messages.

### `caption` (Gate 97, v2.13.0, G64)

Flow 5 (`1266:14398`) turns the `Label` text layer (`191:13389`) on inside the
`Input` and fills it with the converted token quantity, "0.313 ETH". That text
describes the value; it does not name the field. So:

- It renders in the label slot, in the same position and with the same
  per-appearance type class (`.type-body-caption-semibold` in attention,
  `.type-body-caption` otherwise), **inside or outside** a `FormField`.
- It is a `<span id>`, never a `<label>`, and reuses `.mn-select-transfer__label`
  (`--mapped-text-subtle-default`, plus the existing hover and disabled
  recolours). No new token.
- Its id is **appended** to the input's `aria-describedby`, after the
  FormField's error and helper ids. Measured through Chromium's accessibility
  tree: name "Transfer Amount", description "More than your balance 0.313 ETH".
- Outside a FormField, with both `label` and `caption`, the caption takes the
  slot and `label` names the input through `aria-label`.
- No live region, so typing does not re-announce it.

Without `caption` nothing changes: 76 SelectTransfer render paths pinned,
0 moved, and the Gate 91 suppression of `label` inside a FormField stands.

## Select / Wallet Account

**Figma node:** 189:5871 (`Select / Wallet Account`)

A button-style trigger displaying a chosen wallet/account (name/wallet on the
left, amount/amtCrypto on the right, chevron — no logo). All 14 variants (2
appearances × 7 states) were read individually from Figma — no extrapolation.

> **Architectural note**: unlike `Select`/`Select / Transfer`, the trigger is
> never an editable text input. In the "Typing" state the trigger's own
> content stays completely unchanged from Default (still all
> `text/subtle/default`) — only the border upgrades to 2px primary and a menu
> opens below. The actual search UI lives entirely inside the app-provided
> `menuSlot`; Figma's own example menu composes a real `Field` instance (with
> a search icon) above a scrollable option list, confirming `Field` composes
> correctly as a nested child here. The root element is a real `<button>`,
> not an `<input>`.

> **Showcase composition**: `menuSlot` is populated with a real `<Menu
> searchBar={true}>` (matching Figma's own search+list example) wrapping
> `<MenuItem type="crypto">` rows — `crypto` type's four fields
> (`labelCrypto`/`labelWallet`/`labelAmount`/`labelAmountCrypto`) are an exact
> match to this trigger's own row shape and to the wallet-account data used
> here. `type="account"` (single `trailingLabel` + radio dot) does not fit
> this data and was not used.

> **Corrected finding — the trigger never shows a logo.** The raw
> `get_design_context` dump exposed an `iconLeft` boolean toggle on the
> trigger, which an earlier pass of this build mistakenly treated as a real,
> usable variant and exposed as a `logoSlot` prop (first nested inside the
> box, then moved beside it after initial pushback). A direct screenshot of
> all 14 variants (`get_screenshot` on 189:5871) shows `iconLeft` is `false`
> in every actual named variant — no real trigger instance in the file ever
> shows a logo. The `iconLeft` toggle exists in the generated code only
> because this component's prop shape is shared with the dropdown's `<item>`
> row, where the logo genuinely is always shown. `logoSlot` has been removed
> from this component entirely; the logo belongs to the (not yet built)
> Menu/Option item rows.

### Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `appearance` | `'standard' \| 'subtle'` | `'standard'` | |
| `state` | `'default' \| 'filled' \| 'selected'` | `'default'` | Ignored while `isOpen` is true (Typing takes over) |
| `labelCrypto` / `labelWallet` | `string` | — | Left column: name (semibold) / wallet (regular) |
| `labelAmount` / `labelAmtCrypto` | `string` | — | Right column: both semibold |
| `showChevron` | `boolean` | `true` | Chevron is always the same literal icon — not a slot |
| `menuSlot` | `React.ReactNode` | — | App-provided dropdown; Figma's example composes `Field` + option list |
| `isOpen` / `onOpenChange` | `boolean` / fn | — | Controlled open state — drives Typing visuals |
| `isDisabled` / `isInvalid` | `boolean` | `false` | |
| `id` | `string` | — | Forwarded to the trigger `<button>`; auto-generated via `useId()` if omitted |
| `ariaLabel` | `string` | — | Falls back to `"{labelCrypto} — {labelWallet}"` |
| `previewState` | `'hover'` | — | Showcase only |

### State → token mapping (all 14 variants confirmed individually)

| Appearance | State | Background | Border | Name/Amount text | Wallet/AmtCrypto text |
|---|---|---|---|---|---|
| Standard | Default | `--mapped-surface-primary-default-subtle` | 1px `--mapped-border-subtlest-default` | `--mapped-text-subtle-default` | `--mapped-text-subtle-default` |
| Standard | Filled | unchanged | unchanged | `--mapped-text-default-default` | `--mapped-text-subtle-default` |
| Standard | Invalid | unchanged | 2px `--mapped-border-error-default` | `--mapped-text-default-default` | `--mapped-text-subtle-default` |
| Standard | Hover | `--mapped-surface-primary-default-subtle-hover` | 1px `--mapped-border-primary-default-subtle-hover` | `--mapped-text-subtle-hover` | `--mapped-text-subtle-hover` |
| Standard | Disabled | `--mapped-surface-disabled-default` | 1px `--mapped-border-disabled-default` | `--mapped-text-disabled-on-color` | `--mapped-text-disabled-on-color` |
| Standard | Typing (open) | unchanged | 2px `--mapped-border-primary-default` | unchanged | unchanged |
| Standard | Selected | unchanged | 2px `--mapped-border-primary-default` | `--mapped-text-default-default` | `--mapped-text-subtle-default` |
| Subtle | Default | transparent | none | `--mapped-text-subtle-default` | `--mapped-text-subtle-default` |
| Subtle | Filled | transparent | none | `--mapped-text-default-default` | `--mapped-text-subtle-default` |
| Subtle | Invalid | transparent | 2px `--mapped-border-error-default` | `--mapped-text-default-default` | `--mapped-text-subtle-default` |
| Subtle | Hover | transparent (unchanged) | none (unchanged) | `--mapped-text-subtle-hover` | `--mapped-text-subtle-hover` |
| Subtle | Disabled | transparent | **none** | `--mapped-text-disabled-default` | `--mapped-text-disabled-default` |
| Subtle | Typing (open) | transparent | 2px `--mapped-border-primary-default` | unchanged | unchanged |
| Subtle | Selected | transparent | 2px `--mapped-border-primary-default` | `--mapped-text-default-default` | `--mapped-text-subtle-default` |

No glow ring on Typing/Selected — confirmed absent from every relevant Figma
read (unlike `Select`/`Select / Transfer`'s shared `::after` ring).

Chevron color was not given an explicit token in any of the 14 raw Figma
reads (exported as a flat image asset). By your approval, it tracks the
adjacent text tone per state: `--mapped-icon-subtle-default` (Default),
`--mapped-icon-subtle-hover` (Hover), `--mapped-icon-disabled-on-color`
(Standard Disabled), `--mapped-icon-disabled-default` (Subtle Disabled) — an
inferred choice, not directly confirmed, flagged here for visibility.

### Geometry (confirmed)

320px demo width (caller-controllable), `--brand-scale-200` (8px) gap,
`--brand-scale-200 --brand-scale-300` (8px/12px) padding, `--brand-scale-200`
(8px) radius — same box geometry as `Select`. Name/Amount: `.type-body-m-semibold`
(16px). Wallet: `.type-body-sm` (14px, regular — the only regular-weight line,
a confirmed asymmetry against amtCrypto). AmtCrypto: `.type-body-sm-semibold`
(14px). Chevron: 20px via `Icon size="m"`.

### Accessibility

Root is a real `<button>` (not `role="combobox"` on an `<input>`, since there's
no editable text in the trigger): `aria-haspopup="listbox"`, `aria-expanded`,
`aria-controls` (only when open), `aria-invalid`, `aria-label` (explicit prop
or a composed fallback from `labelCrypto`/`labelWallet`). `disabled` attribute
handles both the visual and interactive disabled state natively.

### Known Figma inconsistencies

- **Trigger never becomes an editable input** — "Typing" only upgrades the
  border and opens a menu; the crypto/wallet/amount text is pixel-identical
  to Default. This is a structural difference from `Select`/`Select /
  Transfer` (both of which turn their trigger into a live text input on
  Typing) and drove the `<button>`-not-`<input>` root element choice.
- **Subtle-Disabled diverges from Standard-Disabled** — drops the border
  entirely (Standard keeps a 1px disabled border) and uses
  `text/disabled/default` instead of `-on-color`, since Subtle never has a
  colored surface for "on-color" to sit against. Confirmed via 189:6216,
  not assumed from Standard's pattern.
- **No glow ring on this trigger's Typing/Selected states** — every other
  Select-family component gets a `::after` glow ring on focus-equivalent
  states; this component's 14 reads showed none. The ring seen in Figma's
  Typing-state screenshot belongs to the *nested* `Field` component inside
  the menu, not this component's own box.
- **Chevron color is inferred, not confirmed** — see mapping table above.
- **No trigger variant ever shows a logo** — see the corrected finding above.
  The raw code-gen exposes an `iconLeft` toggle (shared with the dropdown's
  `<item>` row prop shape), but every real named variant in the file has it
  `false`; confirmed by screenshotting the full 14-variant set, not just the
  code dump. `logoSlot` was removed from the component after being added
  twice on a wrong premise (once inside the box, once beside it). The "logo
  belongs to the Menu/Option item rows" prediction has since been confirmed —
  see the crypto-type `MenuItem` composition noted above.

### `leadingSlot` (Gate 91, v2.10.0, G54)

> **Correction (Gate 91):** the "Corrected finding" above is wrong about the
> component, and right only about its 14 variants at rest. `icon left`
> (`icon left#39:29`) is a real BOOLEAN property of the set `189:5871`, and
> it defaults to **false**. Every variant carries the slot: an `<element>`
> Size=XXL 40 (`49:4365`), the first child of `Frame 322`, hidden while the
> boolean is off. Flow 4 turns it on for both account pickers
> (`1266:14392`, `1266:14393`, `1266:14388`): Margaret's photo on From,
> Rachum's photo on To. The earlier `logoSlot` was removed on the premise that
> no instance ever shows it, and the case study now shows one.

| Prop | Type | Default | Notes |
|---|---|---|---|
| `leadingSlot` | `React.ReactNode` | — | Rendered as `<span class="mn-select-wallet-account__leading" aria-hidden="true">` inside `__main`, before `__stack`. Pass a 40px node, e.g. `<Avatar size="l" />` |

| part | value | token |
|---|---|---|
| slot box | 40 × 40, flex, centred, `flex-shrink: 0` | `--brand-scale-1000` |
| slot → stack gap | 8px | `--brand-scale-200` (the existing `__main` gap, Figma `Scale/200`) |
| vertical position | centred in the 48px group (Figma y = 4) | `__main`'s `align-items: center` |

- **The accessible name never reads from the slot.** The slot is
  `aria-hidden`, and the button's name still comes from `ariaLabel` or
  `labelCrypto — labelWallet`.
- **Measured in the showcase:** slot 40 × 40, 4px from the top of a 48px
  group, stack 8px to its right.
- **Without the prop, the markup is v2.9.0's byte for byte.** 27 render paths
  are pinned in `SelectWalletAccount.formField.test.tsx`.
- **Recorded:** `Avatar` renders a `<div>`, so a consumer's avatar puts a
  `<div>` inside the trigger `<button>`. A button may hold phrasing content
  only, so that HTML is non-conforming. Browsers and axe accept it.
  `MenuItem type="account"` has the same nesting inside its row. Changing
  `Avatar` is outside Gate 91.
- **Recorded:** an initials `Avatar` `l` measures 41.6px at DPR 1.25, against
  the slot's 40. Its 1px border sits outside the content box. The same
  artefact Gate 86 measured on `m`, and pre-existing.

### Inside a `FormField` (Gate 91, v2.10.0)

- **Name:** `aria-labelledby` lists the wrapper's label id, then the button's
  own id. A self-reference resolves to the button's `aria-label`, so the name
  is "From Main Account — 6235474597 • MN": the visible label first, then the
  existing name (WCAG 2.5.3).
- **Description:** `aria-describedby` lists the messages shown, error first.
- **No `aria-invalid` from the wrapper.** `button` does not support it in
  ARIA 1.2, so the described-by error line carries the meaning. The existing
  `isInvalid` prop is unchanged and still sets it, as it did at v2.9.0.

## Form Field

**Figma node:** `191:11583` (`Input`): `58:2198` Type=Default and
`191:11584` Type=Transfer. Built at Gate 91 (v2.10.0, G57) under ruling
R91D-7: field messages belong to the form row, not to each control, as
Teku's Figma models them.

A label, ONE control, then an error line and/or a helper line. The control
reads the wrapper's label id, message ids and error state from a context that
only `FormField` provides. That is the composition Chakra (`Field.Root` +
`Field.HelperText` / `Field.ErrorText`) and React Aria (`TextField` +
`description` / `FieldError`) publish.

### Nested components

`Label` (the real component, `tone="subtle"`), `FieldMessage` ×2, and the
swapped control. Figma's `Instance#191:3` swap defaults to `Field` `39:1085`,
and its preferred values are the `Field` set only. The case study swaps in
`Select / Wallet Account` (From) and `Select / Transfer` (amount). All three
read the context.

### Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `label` | `string` | — (required) | The visible label |
| `type` | `'default' \| 'transfer'` | — (required) | Figma `Type` |
| `error` | `ReactNode` | — | Shown when present. `''`, `null` and `false` count as absent |
| `helper` | `ReactNode` | — | Shown below the error line when both are present |
| `children` | `ReactElement` | — (required) | Exactly one control, passed WITHOUT its own `label` |

### Layout → token mapping

| part | Type=Default | Type=Transfer | token |
|---|---|---|---|
| root gap (label → body) | 10px | 12px | `--brand-scale-250` / `--brand-scale-300` |
| label | `Label` size S, start-aligned | `Label` size M, centred | — |
| label colour | `text/subtle/default` | same | `Label tone="subtle"` → `--mapped-text-subtle-default` |
| body gap (control → error → helper) | 4px | 4px | `--brand-scale-100` |
| messages | start-aligned, hug | start-aligned, hug (Figma `counterAlign MIN`) | — |

The label wrapper and the body are flex boxes (THE WRAPPER RULE). A control
fills the row only with its own `sizing="fill"`. Its default width is kept
otherwise.

### Accessibility

- **Name.** `aria-labelledby`, not `<label for>`. `Label` renders a `<div>`,
  and a `<label>` may hold phrasing content only, so wrapping it would be
  invalid HTML. Changing `Label` was outside the gate. The cost: clicking the
  label does not focus a text input. The computed name is the same.
- **Description.** `aria-describedby` = error id, then helper id, only for
  the messages shown. None is added without a message.
- **Invalid.** `aria-invalid="true"` on the two inputs (textbox, combobox)
  while the error line shows. Not on the wallet `button` (unsupported in ARIA
  1.2).
- **Computed names inside a `FormField`** (testing-library):
  `textbox "Amount"`, `combobox "Transfer Amount"`,
  `button "From Main Account — 6235474597 • MN"`.
- **No live region.** Messages are announced through `aria-describedby`.
- axe passes on every control × {no message, helper, error, both}.

### Known Figma notes

- **`Frame 445` (`191:13564`) is not built.** It is a hidden frame inside
  Type=Transfer holding a `<Transfer amount>` Single×Currency. No case-study
  instance of `Input` contains it. Flow 4 draws "Your new balance" as a
  sibling of the `Input`, so compose `TransferAmount` beside the
  `FormField`.
- **Label overridden in Figma.** `Label`'s own text is `text/default/default`.
  `Input` overrides it to `text/subtle/default` in both variants and in every
  case-study instance.
- **The case study hides Label's before/after elements and its asterisk**
  (`elemBeforelabel`, `elemAfterlabel`, `Is required` all false), although the
  DS component shows the after-element by default. None is rendered.
- **The DS default control draws two labels.** `Field` `Label=True` inside the
  wrapper. See the Field entry's Gate 91 note.

## Field Message

**Figma nodes:** `279:4741` (`<Error message>`), `279:4770`
(`<Helper message>`). Built at Gate 91 (v2.10.0, G57).

### Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `tone` | `'error' \| 'helper'` | — (required) | |
| `children` | `ReactNode` | — (required) | The message |
| `id` | `string` | — | Passed to the root, for `aria-describedby`. `FormField` supplies one |

### Tone → token mapping

| tone | glyph (16px, `Icon size="s"`) | glyph token | text style | text token |
|---|---|---|---|---|
| error | `error` | `--mapped-icon-error-default` | `.type-body-caption-semibold` | `--mapped-text-error-default` |
| helper | `help_outline` | `--mapped-icon-subtle-default` | `.type-body-caption` | `--mapped-text-subtle-default` |

Row: flex, `align-items: center`, gap `--brand-scale-100` (Scale/100). The
glyph colour is set on the root and reaches the `<svg>` through
`currentColor`. The text sets its own token.

### Accessibility

No `role` and no `aria-live`. The control announces the message through
`aria-describedby`, so a live region would announce it twice. The glyph's
`<svg>` is `aria-hidden`.

### Measured (showcase, `getComputedStyle`, both themes)

| | light | dark |
|---|---|---|
| error text on page | `#bc3f42` on `#ffffff` **5.3463** | `#eb4f52` on `#000000` **5.7727** |
| error text on `#262626` (elevation / page-secondary) | — | **4.1600** ❌ (under 4.5 for 12px) |
| error glyph on page | `#eb4f52` **3.6378** | `#bc3f42` **3.9279** |
| helper text on page | `#6b7786` **4.5572** | `#8695a7` **6.8706** |

Ruling A: measured and recorded, not changed. **The 3.81:1 dark figure
carried from Gate 26 does not reproduce** on any surface measured here. The
failing dark cell is 4.16, on `#262626`, which CLAUDE.md's Gate 62 §5 already
records.

### Not built

Figma's hidden `*` text and hidden trailing `<element>`. Both are
`visible: false` in both components and are never shown in any instance.

## Text area

**Figma node:** 53:2473 (`Text area` component set)
**Source file:** `xhA5ARVgSeD3gA41lYDqST` · **frame:** `149:7117` (Components documentation frame)

A multi-line sibling of `Field` — same box tokens and state behavior, no icon
slots, real `<textarea>` instead of `<input>`. All 14 variants (2 appearances
× 7 states) read individually from Figma — no extrapolation.

> **Screenshot correction**: the raw `get_design_context` dump toggles
> `justify-content: center` on/off per state (centered for Default/Hover/Focus,
> top-aligned for Filled/Invalid/Disabled/Typing), which read like a real
> layout difference. A screenshot of the full 14-variant set (and of Default
> alone) shows text is **always top-aligned** — the class difference has no
> visible effect (the inner stack's height is intrinsic to one line, so
> centering it is a no-op). No centering logic was implemented; this is a
> case of the raw code-gen output not matching the actual rendered design.

### Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `appearance` | `'standard' \| 'subtle'` | `'standard'` | Subtle = transparent until focus |
| `label` | `string` | — | Floating label (Figma `Label=True`); real `<label htmlFor>` |
| `placeholder` | `string` | — | |
| `value` / `defaultValue` | `string` | — | Controlled / uncontrolled |
| `onChange` | `(value: string) => void` | — | Passes the new string |
| `isDisabled` | `boolean` | `false` | |
| `isInvalid` | `boolean` | `false` | Sets `aria-invalid`; 2px error border |
| `id` | `string` | — | Forwarded to `<textarea>`; auto-generated via `useId()` if omitted |
| `name` | `string` | — | Forwarded to `<textarea>` |
| `ariaLabel` | `string` | — | Accessible name when no visible `label` |
| `previewState` | `'hover' \| 'focus'` | — | Showcase only |

No `isRequired` — Figma's source has no required indicator for this
component (unlike `Field`), so none was added.

### State → token mapping (Standard, confirmed)

| State | Background | Border | Value/placeholder text |
|---|---|---|---|
| Default | `--mapped-surface-primary-default-subtle` | 1px `--mapped-border-subtlest-default` | placeholder `--mapped-text-subtle-default` |
| Hover | `--mapped-surface-primary-default-subtle-hover` | 1px `--mapped-border-primary-default-subtle-hover` | `--mapped-text-subtle-default` |
| Focus | `--mapped-surface-primary-default-subtle` | 2px `--mapped-border-primary-default` + glow ring | placeholder `--mapped-text-subtle-default` |
| Typing | same + glow ring | 2px `--mapped-border-primary-default` | value `--mapped-text-default-default` |
| Filled | `--mapped-surface-primary-default-subtle` | 1px `--mapped-border-subtlest-default` | value `--mapped-text-default-default` |
| Invalid | `--mapped-surface-primary-default-subtle` | 2px `--mapped-border-error-default` | `--mapped-text-default-default` |
| Disabled | `--mapped-surface-disabled-default` | 1px `--mapped-border-disabled-default` | `--mapped-text-disabled-on-color` |

**Subtle appearance:** transparent background and border at rest *and* on
hover — identical to `Field`'s Subtle behavior. Focus/Typing still gain the
2px border + glow ring; Invalid still gains the 2px error border (bg stays
transparent). **Subtle-Disabled diverges from Standard-Disabled**: no border
at all (fully transparent) and `--mapped-text-disabled-default` instead of
`-on-color` — the same divergence already confirmed on
`SelectWalletAccount`'s Subtle-Disabled, recurring here.

**Focus/Typing glow ring** (`::after`): identical to Field/Select — `inset
-4px` (`--brand-scale-100`), 2px (`--brand-scale-50`) solid
`--mapped-surface-primary-default`, `border-radius --brand-scale-250` (10px),
`opacity 0.25`. Focus vs Typing is native placeholder-vs-value coloring, not
a separate CSS state.

### Geometry (confirmed)

| Property | Token | Px |
|---|---|---|
| Padding | `--brand-scale-200` / `--brand-scale-300` | 8px / 12px |
| Radius | `--brand-scale-200` | 8px (border-radius/md) |
| Border width (default / focus·invalid) | `--brand-scale-25` / `--brand-scale-50` | 1px / 2px |
| Label→textarea gap | `--brand-scale-50` | 2px |
| Demo width / height | — | 400px / 160px (caller-controllable); `min-height: 56px` floor |

`box-sizing: border-box` keeps the box stable as the border grows 1→2px.
`resize: none` — Figma's box shows no resize handle, so none was added.

### Typography

Label: `.type-body-caption` (12px). Value/placeholder: `.type-body-m` (16px).

### Known Figma inconsistencies

- **`justify-content` toggle has no visible effect** — see the screenshot
  correction above. Not implemented.
- **No `isRequired`** — absent from this component's Figma source, unlike
  `Field`.
- **No icon slots** — Figma's Text area has no leading/trailing icon, unlike
  `Field`.
- **`get_design_context` reliability**: whole-set/parallel calls time out at
  ~300s; single-variant sequential calls succeed reliably — all 14 variants
  were read this way.

## Date Picker

**Figma node:** 54:1550 (`Date Picker` component set)

A single-line date input, no label slot (confirmed absent from all 14
variants — unlike `Field`/`Select`). Same box tokens as `Select`. The trailing
icon swaps between `calendar_month` (browse) and `cancel` (clear) depending on
state; the calendar dropdown is an app-provided slot, matching the Select
family's pattern.

> **Architecture decision**: Figma's Focus state renders a complete
> interactive calendar (month header with prev/next navigation, weekday row,
> full day grid) — not a placeholder example like Select's menu. By your
> direction, this was built as a slot (`calendarSlot`), consistent with the
> rest of the family, rather than implementing a full calendar widget inside
> this component. A real `Calendar`/date-grid component is still deferred
> (unlike `Menu`/`MenuItem`, which are now built).

> **Showcase composition**: `calendarSlot` wraps the custom day-grid content
> in a real `<Menu searchBar={false} isOptionList={false}>` for chrome only
> (elevation surface + shadow), not for its option-list behavior — a calendar
> grid isn't a list of `MenuItem` rows, so no `MenuItem`s are used here.
> `isOptionList={false}` matters as of `Menu`'s listbox/keyboard-nav fix — it
> defaults to `true`, which would otherwise wrap the calendar grid in
> `role="listbox"` semantics it doesn't have. `Menu`'s default width (426px,
> sized for option lists) doesn't fit a 240px calendar, so the wrapping
> element sets a `--menu-width: 240px` custom property, which `Menu.css`
> reads via `width: var(--menu-width, 426px)` — the intended caller-override
> mechanism already documented in that file.

> **Keyboard-accessible popup (audit-flagged MEDIUM finding, fixed)**: the
> calendar previously had no keyboard trigger — only a mouse click on
> `.datepicker__control` could open it, despite the input claiming
> `aria-haspopup="dialog"`. Fixed: `ArrowDown`/`Enter` on the input opens the
> calendar, `Escape` closes it while open. The popup container also gained
> `role="dialog"` (it previously had none, despite being the target the input's
> `aria-haspopup="dialog"` referred to via `aria-controls`).

> **Icon-swap logic (non-obvious, confirmed per-variant)**: the trailing icon
> is `cancel` (clear button) *only* in **Filled** and **Invalid**. Every other
> state — including **Hydrate**, which has a real value — shows
> `calendar_month`. A value being present does not by itself trigger the
> clear icon; being focused overrides it back to the calendar icon. Rule
> implemented in code: `showClearIcon = (hasValue && !isFocused) || isInvalid`.

> **"Hydrate" state**: a new state name not seen elsewhere in this family.
> Visually: 2px primary border + glow ring (like Focus), a real value in
> `text/default/default`, no caret rendered, calendar closed. Implemented
> as *not* a separate CSS state — it's just `:focus-within` (same mechanism
> as Focus) combined with native input value coloring, identical to how
> `Field`/`Select` handle their own Typing state. No dedicated `--hydrate`
> class exists in the CSS.

### Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `appearance` | `'standard' \| 'subtle'` | `'standard'` | |
| `label` | `string` | — | Visible label inside the control, above the date. **Omitting it renders exactly what it did before** — no label element, no `--labeled` class |
| `placeholder` | `string` | `'mm/dd/yyyy'` | |
| `value` / `defaultValue` | `string` | — | Controlled / uncontrolled |
| `onChange` | `(value: string) => void` | — | Passes the new string |
| `onClear` | `() => void` | — | Wired to the clear icon; falls back to clearing internal state if uncontrolled |
| `calendarSlot` | `React.ReactNode` | — | App-provided calendar, rendered below when open |
| `isOpen` / `onOpenChange` | `boolean` / fn | — | Controlled open state |
| `isDisabled` / `isInvalid` | `boolean` | `false` | |
| `id` | `string` | — | Forwarded to `<input>`; auto-generated via `useId()` if omitted |
| `name` | `string` | — | Forwarded to `<input>` |
| `ariaLabel` | `string` | — | Accessible name **when there is no visible `label`** |
| `previewState` | `'hover' \| 'focus'` | — | Showcase only |

No `isRequired`, no `iconLeft` slot — neither exists in Figma's source. The
left icon toggle (`iconLeft`) is `false` in every one of the 14 variants,
mirroring the dormant `iconLeft` finding on `SelectWalletAccount`.

### `label` (added v1.3.0) — and the correction it carries

⚠️ **This entry previously stated "this component has no visible label."** That
was true of the component and read as if it were true of the demand. It was
not. Four instances across Flows 10–12 (`1321:8566`, `1321:8583`,
`1321:11429`, `1321:15497`) all render a **titled** date field — `{Title}` (16
tall) above `mm/dd/yyyy` (24 tall) plus a trailing icon, 56 tall, **and no
calendar surface on any of them**.

Read carefully, that demand is *not* a `Field` usage, despite the shapes being
near-identical: Flow 12's DOB field renders the **filled state with the clear
✕**, which is this component's `showClearIcon = (hasValue && !isFocused) ||
isInvalid` rule — behaviour `Field`'s static `trailingIcon` cannot express —
and `1321:8583` carries a caret and a focus ring, so it is a real text-entry
control. Hence a `label` prop here rather than a swap to `Field`.

**Implementation mirrors `Field` exactly** — same markup shape
(`<label htmlFor>` above the input inside the stack), same tokens
(`--mapped-text-subtle-default`, `.type-body-caption`, 2px stack gap), same
association. One labelling convention in the DS, not two.

**Accessible-name rule** (identical to `Field.tsx`):
`aria-label={label ? undefined : ariaLabel}`. Verified as a *computed* name,
all three cases:

| Supplied | Computed accessible name | `aria-label` emitted |
|---|---|---|
| `label` only | the label | no |
| `ariaLabel` only | the ariaLabel | yes |
| **both** | **the label wins** | no |

### DELIBERATE DIVERGENCE — 60px against Figma's 56

**Measured, not estimated:** a labelled `DatePicker` renders **60px**, exactly
matching a labelled `Field` (measured: both 60, label colour and 2px stack gap
identical in both themes). Figma's `Date range picker` is **56**.

Figma reaches 56 with **6px vertical padding and a 4px label→value gap**. 6px
is off the `--brand-scale` ramp (4/8), and a 4px gap would fork the DS's
labelling convention away from `Field`'s 2px. **Mirroring `Field` was chosen
over matching the height** — one convention, every value on-ramp, no literal.

**2px of the 4px gap is inherited, not introduced:** `Field` itself renders 60
against its own Figma node's 58. Recorded so the delta isn't later
misattributed to this change.

### State → token mapping (Standard, confirmed)

| State | Background | Border | Text | Icon |
|---|---|---|---|---|
| Default | `--mapped-surface-primary-default-subtle` | 1px `--mapped-border-subtlest-default` | placeholder `--mapped-text-subtle-default` | `calendar_month` |
| Hover | `--mapped-surface-primary-default-subtle-hover` | 1px `--mapped-border-primary-default-subtle-hover` | unchanged | `calendar_month` |
| Focus | `--mapped-surface-primary-default-subtle` | 2px `--mapped-border-primary-default` + glow ring | placeholder unchanged | `calendar_month` |
| Hydrate | unchanged | 2px `--mapped-border-primary-default` + glow ring | value `--mapped-text-default-default`, no caret | `calendar_month` |
| Filled | unchanged | 1px `--mapped-border-subtlest-default` | value `--mapped-text-default-default` | `cancel` |
| Invalid | unchanged | 2px `--mapped-border-error-default` | value `--mapped-text-default-default` | `cancel` |
| Disabled | `--mapped-surface-disabled-default` | 1px `--mapped-border-disabled-default` | `--mapped-text-disabled-on-color` | `calendar_month`, `--mapped-icon-disabled-on-color` |

**Subtle appearance:** transparent background and border at rest *and* on
hover — identical to `Field`/`Select`. Focus/Invalid still gain the border
treatment; **Subtle-Disabled diverges from Standard-Disabled** — no border at
all, `--mapped-text-disabled-default`/`--mapped-icon-disabled-default`
instead of `-on-color` — the same divergence already confirmed on
`SelectWalletAccount` and `TextArea`.

Icon color tracks the adjacent text tone per state (established convention
from `SelectWalletAccount`'s chevron).

### Geometry (confirmed)

| Property | Token | Px |
|---|---|---|
| Padding | `--brand-scale-200` / `--brand-scale-300` | 8px / 12px |
| Radius | `--brand-scale-200` | 8px |
| Border (default / focus·invalid) | `--brand-scale-25` / `--brand-scale-50` | 1px / 2px |
| Gap | `--brand-scale-200` | 8px |
| Icon | `<Icon size="m">` | 20px |
| Demo width | — | 240px (caller-controllable) — this component is shorter than `Field`/`Select`'s 320px demo |

Typography: value/placeholder `.type-body-m` (16px). No label typography (no label slot).

### Accessibility

Real `<input>`. `aria-haspopup="dialog"` (not `aria-autocomplete="list"` like
`Select` — the popup here is a calendar grid, not an autocomplete list, so
the ARIA popup type was adapted rather than copied). `aria-expanded`,
`aria-controls` (only when the calendar is open), `aria-invalid`. Clear icon
is a real `<button>` with `aria-label="Clear date"`, `tabIndex={-1}`.

### Known Figma inconsistencies

- **Focus renders a full built calendar in Figma, built as a slot in code**
  — see the architecture decision above. Deliberate scope decision, not a
  fidelity gap.
- **Icon-swap rule is non-obvious** — see above; confirmed per-variant, not
  guessable from adjacent states (Hydrate does *not* show the clear icon
  despite having a value).
- **`calendar_month` icon added this session** — didn't exist in the Icon
  set; added from the already-installed `@material-design-icons/svg`
  package (same source as every existing icon), no new dependency.
- **No `Invalid` + `Focus`/`Hydrate` combination was read** — Invalid was
  only confirmed on top of Default. The clear-icon rule
  (`isInvalid` always shows `cancel`) is the safest interpretation
  consistent with every confirmed data point, not a directly-read
  combination.
- **`get_design_context` reliability**: whole-set/parallel calls time out;
  single-variant sequential calls succeed — all 14 variants read this way.
  Two reads (Focus, Subtle-Focus) returned large payloads due to the nested
  calendar grid and required paging through the persisted tool output.

## Time Picker

**Figma node:** 54:10462 (`Time Picker` component set)

A single-line time input, sibling of `DatePicker` — same box tokens, no
label slot. All 14 variants (2 appearances × 7 states, including the same
`Hydrate` state name) read individually — **not** assumed from `DatePicker`,
and several confirmed rules genuinely diverge from it.

**Showcase composition**: `timesSlot` is populated with a real `<Menu
searchBar={false}>` wrapping `<MenuItem type="default">` rows (one per time
option) — no search bar, since the option list here is static (unlike
`Select`, this trigger's own input doesn't filter the list).

> **Confirmed divergences from `DatePicker`** (read independently, not
> copied): (1) single `remove_circle` icon that fades via opacity, not a
> two-icon swap like calendar_month/cancel; (2) the icon-visibility rule is
> simpler — `hasValue && !isFocused`, no `isInvalid` override needed;
> (3) **Hydrate hides the icon** here, the opposite of `DatePicker` where
> Hydrate showed the calendar icon; (4) **Subtle-Hover gains a background
> tint** (no border), unlike `DatePicker`/`Field`/`TextArea`'s fully inert
> Subtle-Hover.

> **Corrected token — Disabled background.** Figma's Standard-Disabled
> background uses `--border/on-color` (resolves to white), not
> `--surface/disabled/default` (#f9f9f9) — every sibling in this family
> (`Field`, `Select`, `DatePicker`) uses the latter for Disabled. A
> border-family token applied to a background property, breaking an
> otherwise-universal pattern, was flagged as a likely Figma authoring slip.
> By explicit approval, normalized to `--mapped-surface-disabled-default` to
> match the established pattern. Border itself was normal
> (`--border/disabled/default`) and is used as-is.

### Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `appearance` | `'standard' \| 'subtle'` | `'standard'` | |
| `placeholder` | `string` | `'1:00 PM'` | |
| `value` / `defaultValue` | `string` | — | Controlled / uncontrolled |
| `onChange` | `(value: string) => void` | — | Passes the new string |
| `onClear` | `() => void` | — | Wired to the clear icon; falls back to clearing internal state if uncontrolled |
| `timesSlot` | `React.ReactNode` | — | App-provided time-option list, rendered below when open |
| `isOpen` / `onOpenChange` | `boolean` / fn | — | Controlled open state |
| `isDisabled` / `isInvalid` | `boolean` | `false` | |
| `id` | `string` | — | Forwarded to `<input>`; auto-generated via `useId()` if omitted |
| `name` | `string` | — | Forwarded to `<input>` |
| `ariaLabel` | `string` | — | This component has no visible label |
| `previewState` | `'hover' \| 'focus'` | — | Showcase only |

No `isRequired`, no `iconLeft` slot — neither exists in Figma's source
(`iconLeft` is `false` in every one of the 14 variants).

### State → token mapping (Standard, confirmed)

| State | Background | Border | Text | Clear icon |
|---|---|---|---|---|
| Default | `--mapped-surface-primary-default-subtle` | 1px `--mapped-border-subtlest-default` | placeholder `--mapped-text-subtle-default` | hidden |
| Hover | `--mapped-surface-primary-default-subtle-hover` | 1px `--mapped-border-primary-default-subtle-hover` | unchanged | hidden |
| Focus | `--mapped-surface-primary-default-subtle` | 2px `--mapped-border-primary-default` + glow ring | placeholder unchanged | hidden |
| Hydrate | unchanged | 2px `--mapped-border-primary-default` + glow ring | value `--mapped-text-default-default`, no caret | **hidden** |
| Filled | unchanged | 1px `--mapped-border-subtlest-default` | value `--mapped-text-default-default` | visible |
| Invalid | unchanged | 2px `--mapped-border-error-default` | value `--mapped-text-default-default` | visible |
| Disabled | `--mapped-surface-disabled-default` (corrected, see above) | 1px `--mapped-border-disabled-default` | `--mapped-text-disabled-on-color` | hidden |

**Subtle appearance:** transparent border at rest; **Subtle-Hover gains a
background tint** (`surface-primary-default-subtle-hover`, no border) — a
confirmed divergence from `DatePicker`. Focus/Invalid still gain the border
treatment; Subtle-Disabled drops the border entirely and uses
`--mapped-text-disabled-default`/`--mapped-icon-disabled-default` instead of
`-on-color`, same divergence already confirmed across this family.

Clear icon color tracks the adjacent text tone per state (established
convention).

### Geometry (confirmed)

| Property | Token | Px |
|---|---|---|
| Padding | `--brand-scale-200` / `--brand-scale-300` | 8px / 12px |
| Radius | `--brand-scale-200` | 8px |
| Border (default / focus·invalid) | `--brand-scale-25` / `--brand-scale-50` | 1px / 2px |
| Gap | `--brand-scale-200` | 8px |
| Icon | `<Icon size="m">` | 20px |
| Demo width | — | 240px (caller-controllable) |

Typography: value/placeholder `.type-body-m` (16px). No label typography.

### Accessibility

Real `<input>`. `aria-haspopup="listbox"` (the popup here is a plain option
list, unlike `DatePicker`'s `dialog`-type calendar). `aria-expanded`,
`aria-controls` (only when the list is open), `aria-invalid`. Clear icon is
a real `<button>` with `aria-label="Clear time"`, `tabIndex={-1}`, and is
both `disabled` and `aria-hidden` when not showing (so it's never focusable
or clickable while invisible).

### Known Figma inconsistencies

- **Disabled background token corrected** — see above; flagged and approved,
  not silently changed.
- **Icon-visibility and Subtle-Hover rules diverge from `DatePicker`** — see
  the divergences note above. Confirmed independently, not inherited.
- **`remove_circle` icon added this session** — didn't exist in the Icon
  set; added from the already-installed `@material-design-icons/svg`
  package, no new dependency.
- **Menu confirmed as an app-provided slot** via Figma's own annotation
  ("🎰 Example Slot for Select `<Menu>`..."), same as `Select` — unlike
  `DatePicker`'s calendar, which had no such annotation and required an
  explicit architecture decision.
- **`get_design_context` reliability**: whole-set/parallel calls time out;
  single-variant sequential calls succeed — all 14 variants read this way.

## Menu Item

**Figma node:** 43:1222 (`<item>` component set, inside the "Parts" annotation
frame at 149:8609) — the shared row atom every Select-family dropdown
(`Select`, `SelectTransfer`, `SelectWalletAccount`, `TimePicker`'s
`timesSlot`) composes its `optionsSlot`/`timesSlot` content from. The wider
`Menu` dropdown chrome that wraps these rows is now built too — see `## Menu`
below.

22 variants read individually across 3 axes (not fully crossed):

| `type` | `state` × `isSelected` combos |
|---|---|
| `default` | default/false, hover/false, press/false, default/true |
| `crypto` | default/false, hover/false, press/false, default/true |
| `account` | default/false, hover/false, press/false, default/true |
| `checkbox` | default/false, hover/false, press/false, default/true, **press/true** |
| `radio` | default/false, hover/false, press/false, default/true, **press/true** |

Only `checkbox`/`radio` have a press+selected combo in Figma's source.

### Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `type` | `'default' \| 'crypto' \| 'account' \| 'checkbox' \| 'radio'` | `'default'` | |
| `label` | `string` | `'Label'` | default/checkbox/radio row text; account's primary name |
| `isSelected` | `boolean` | `false` | |
| `onSelect` | `(id?: string) => void` | — | Fires on click, Enter, or Space, passing the row's `id` (if provided) — matches the `(id) => void` convention used elsewhere (`Navigation`'s `onSelect`); `id` is optional since MenuItem rows don't always carry a caller-assigned identifier |
| `iconSlot` | `React.ReactNode` | — | Leading badge for `default`/`crypto` — app-provided, not a fixed component (Figma names these `<element>`, a generic swappable slot; the raster demo images inside — a flag photo, a crypto coin logo — are placeholder content, not real component instances) |
| `showIcon` | `boolean` | `true` | Maps to Figma's `icon` toggle |
| `avatarSrc` / `avatarName` / `avatarInitials` | `string` | — | `type="account"` — forwarded to `Avatar` (`size="m"`, 32px, matches Figma exactly) |
| `trailingLabel` | `string` | `'Label'` | `type="account"` — text beside the trailing selection dot |
| `labelCrypto` / `labelWallet` / `labelAmount` / `labelAmountCrypto` | `string` | `'Crypto'` / `'Wallet'` / `'$0,000.00'` / `'0.00 ETH'` | `type="crypto"` |
| `id` | `string` | — | Forwarded to the row |
| `tabIndex` | `number` | `0` | Roving-tabindex target — managed by `Menu` when `MenuItem` rows are nested inside one (only the active row gets `0`, the rest `-1`); defaults to `0` so `MenuItem` stays independently tabbable when used standalone, outside `Menu` |
| `previewState` | `'hover' \| 'pressed'` | — | Showcase only |

No `isDisabled` — Figma's source defines no disabled state for `<item>`, so
none was added (per the inferred-states rule).

### Nested components (reused, not reimplemented)

- **`Avatar`** (`size="m"`) — `account` type's leading photo
- **`Radio`** — the `radio` type itself, and again for `account`'s trailing
  selection dot (Figma instances the same `<RadioIcon>` part in both places)
- **`Checkbox`** — the `checkbox` type's leading control

All three are wrapped with the `inert` HTML attribute (+ `aria-hidden`) when
nested — the row (`role="option"`) owns click/keyboard/selection semantics
alone, so the nested control never becomes a second focusable/interactive
target. Neither `Checkbox` nor `Radio` needed any code changes to reuse this
way.

> **Disclosed trade-off:** because the nested `Checkbox`/`Radio` are `inert`,
> they never receive a real `:active`, so their own internal glyph can't show
> Figma's darker pressed-blue fill in the one checkbox/radio press+selected
> variant — only the row's background gets the correct pressed tint (10% →
> 20% color-mix). Fixing this fully would require adding a forced-visual
> "pressed" prop to `Checkbox`/`Radio` themselves; not done here since it
> wasn't asked for. Flagged, not silent.

### State → token mapping (confirmed)

| State | Background | Label text |
|---|---|---|
| Default | `--mapped-surface-primary-default-subtle` | `--mapped-text-default-default` |
| Hover | `--mapped-surface-primary-default-subtle-hover` | `--mapped-text-default-default` |
| Press | `--mapped-surface-primary-default-subtle-pressed` | `--mapped-text-default-default` |
| Selected | `color-mix(in srgb, var(--mapped-border-primary-default) 10%, transparent)` | `--mapped-text-primary-default` |
| Selected + press (checkbox/radio only) | `color-mix(in srgb, var(--mapped-border-primary-default) 20%, transparent)` | `--mapped-text-primary-default` |

Same derivation already used by `Tag`/`ToggleChip`'s selected state — chosen
over a raw literal or a new mapped token so it dark-flips automatically. The
math lines up exactly: 20% of `--mapped-border-primary-default` (#046eff)
over transparent = `rgb(205,226,255)` = `#cde2ff`, the literal `Blue/100`
value Figma used for the press+selected combo; 10% ≈ `#e6f0ff` vs Figma's
`#e6f1ff` (1-unit rounding, imperceptible).

### Geometry (confirmed)

| Property | Token | Px |
|---|---|---|
| Padding (default/crypto/account) | `--brand-scale-300` all sides | 12px |
| Padding (checkbox/radio) | `--brand-scale-400` left, `--brand-scale-300` right/top/bottom | 16px / 12px |
| Gap (default/crypto/account) | `--brand-scale-200` | 8px |
| Gap (checkbox/radio) | `--spacing-none` | 0 |
| Radius | `--brand-scale-50` | 2px |
| Leading icon (`default`) | — | 20px (`--brand-scale-500`) |
| Leading icon (`crypto`) | — | 40px (`--brand-scale-1000`) |
| Leading avatar (`account`) | `Avatar size="m"` | 32px |

Typography: `default`/`checkbox`/`radio` label `.type-body-sm` (14px);
`crypto`/`account` primary text `.type-body-m-semibold` (16px); `crypto`'s
secondary lines `.type-body-caption` (12px).

### Accessibility

Row is `role="option"`, `aria-selected={isSelected}`, `tabIndex={0}`. Click,
Enter, and Space all fire `onSelect`. Nested `Checkbox`/`Radio` are `inert` +
`aria-hidden` (see trade-off note above) so their native `<input>` never
becomes a duplicate tab stop or announces redundant checked state — the
row's own `aria-selected` is the single source of truth for assistive tech.

### Known Figma inconsistencies

- **Selected-state background bypasses the token layers.** Figma's own
  variable set contains a correctly-named `surface/primary/default-subtle-selected`
  variable (`#f2f2f2`) that matches our `--mapped-surface-primary-default-subtle-selected`
  token exactly by name — but the `<item>` fill isn't bound to it. It's bound
  directly to a raw `Blue/50`/`Blue/100` swatch instead. Resolved via the
  color-mix derivation above, by explicit approval — not a silent fix.
- **"default" type dimmed its label text on hover/press in Figma**
  (`text/subtle/default` instead of `text/default/default`) — but `crypto`'s
  hover state (read independently) leaves text untouched, and `Checkbox`'s
  own press state *darkens* text, the opposite direction. Confirmed as a
  Figma binding slip isolated to the `default` type and normalized so all
  types keep constant text color across default/hover/press, by explicit
  approval.
- **Minor token-family mixing, not corrected (values matched, so no
  functional change):** `crypto`'s selected-state text color is bound to
  `--icon/primary/default` rather than a text-family token; `radio`'s
  press+selected trailing label is bound to `--icon/primary/default-pressed`.
  Both resolve to the same hex as their text-family equivalents
  (`--text/primary/default` / `--text/primary/default-pressed`), so mapped to
  `--mapped-text-primary-default` uniformly rather than reproducing the
  inconsistency.
- **`get_design_context` reliability**: whole-set calls on `43:1222` returned
  a collapsed 2-variant merge rather than the requested single variant (a
  new failure mode, distinct from the previously-documented timeout-on-parallel-calls
  quirk); every variant was still confirmed via individual sequential reads
  regardless of what the merge returned.

## Menu

**Figma node:** 48:1701 (`<Menu>`, inside the "Components" annotation frame
at 149:2535) — the floating dropdown chrome that wraps `MenuItem` rows for
every Select-family component. A single Figma component, not a variant set
(no separate open/closed or hover states in source — it's only ever rendered
while the dropdown is open).

Two parts: an optional search bar (a real `Field` instance) and a content
area that receives app-provided `slotContent`. Figma's own fallback demo
inside the content area (`Slot content / Options / Select (Scrollable)`) is
explicitly annotated *"🎰 Example Slot for Select `<Menu>` — you are welcome
to use this component but we suggest creating your own slot component"* —
same app-provided-slot pattern as `Select`/`SelectTransfer`/`TimePicker`/
`DatePicker`. No default option list is baked into `Menu` itself, matching
every other slot prop in this codebase.

Some Select-family components don't have search inside their own menu at
all, and some have two independent dropdowns within one select (a main
list plus, e.g., a secondary currency picker that needs its own search) —
`searchBar` and `slotContent` cover both: hide the search bar for a plain
option-list menu, or use two separate `Menu` instances (each with its own
`slotContent`) for the two-dropdown case.

### Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `searchBar` | `boolean` | `true` | Hide to use `Menu` as a plain option-list dropdown with no search field — e.g. a secondary currency picker nested inside another select, or any select that has no in-menu search |
| `searchPlaceholder` | `string` | `'Placeholder'` | Figma default value |
| `searchValue` / `onSearchChange` | `string` / `(value: string) => void` | — | Controlled search input |
| `searchAriaLabel` | `string` | `'Search'` | Forwarded to `Field`'s `ariaLabel` (no visible label on this field) |
| `listAriaLabel` | `string` | — | Accessible name for the `role="listbox"` (rendered only when `isOptionList`). **Required in practice** — deliberately has *no* generated default, because a generic one would be a regression whenever several menus share a page. Omitting it leaves the listbox unnamed (audit F4). |
| `slotContent` | `React.ReactNode` | — | App-provided option list — typically a stack of `MenuItem` rows, each composited with others of the same `type` |
| `isOptionList` | `boolean` | `true` | Adds `role="listbox"` + arrow-key/roving-tabindex navigation across any `[role="option"]` descendants of `slotContent`. Set `false` when wrapping non-option content — e.g. `DatePicker`'s calendar grid, which also composes via `Menu` for its floating-panel chrome |
| `id` | `string` | — | |

### Keyboard navigation (added — audit-flagged HIGH finding)

`Menu` previously rendered `slotContent` with no listbox semantics and no
keyboard support at all — a real WAI-ARIA listbox gap for what's functionally
a selectable option list in every real consumer (`Select`, `SelectTransfer`,
`SelectWalletAccount`, `TimePicker`). Fixed: when `isOptionList` (default),
`slotContent` renders inside a `role="listbox"` container that implements
real roving-tabindex — `ArrowDown`/`ArrowUp` move focus between
`[role="option"]` descendants (wrapping at either end), `Home`/`End` jump to
first/last, and exactly one option carries `tabIndex={0}` at a time (the
selected option initially, if any, else the first). Implemented via direct
DOM querying/attribute writes (not `React.cloneElement`) because real
consumers structure `slotContent` inconsistently — some pass an array of
`MenuItem` elements directly, others wrap them in their own layout `<div>` —
and the DOM-level approach works regardless of that nesting.

### Nested components (reused, not reimplemented)

- **`Field`** — the search bar, used exactly as built: leading icon slot,
  placeholder, real `:focus-within` (2px border + 25%-opacity glow ring),
  real hover/typing states. Figma's export happens to show it in its focused
  look, but nothing in the source implies the field should be permanently
  frozen in that appearance — `Menu` lets `Field`'s own interaction states
  drive it rather than hardcoding a fake-focused look.
- **`Icon`** (`name="search"`) — the field's leading glyph. Hardcoded inside
  `Menu`, not exposed as a swappable prop, since this field's purpose (a
  search bar) is fixed by the component itself, unlike `MenuItem`'s generic
  `<element>` slots.

`MenuItem` and the raw scrollbar seen in Figma's fallback demo are not part
of `Menu` itself — they only appear inside the *example* content, which
isn't built in here (same scope call as `MenuItem`'s build: Scrollbar stays
deferred).

### Token mapping (confirmed)

| Element | Token |
|---|---|
| Card width | `var(--menu-width, 426px)` — Figma demo width; callers override via the `--menu-width` custom property (same convention as `Field`'s 240px default), e.g. `DatePicker`'s calendar wraps `Menu` at a narrower `240px` |
| Card background | `--mapped-surface-elevation-default` (dark-flips) |
| Card radius | `--brand-scale-200` (8px) |
| Card padding | `--brand-scale-300` (12px) top/bottom, 0 sides |
| Card gap (search bar ↔ list) | `--brand-scale-200` (8px), via `.menu`'s own `gap` |
| List row gap (`.menu__list`) | `var(--spacing-none)` — **0**, rows sit flush | 
| Search bar wrapper padding | `--brand-scale-200` (8px) horizontal |
| Search field | `Field` (unmodified) |

**REVISED — inter-item gap removed.** `.menu__list` originally reused the
card's own `--brand-scale-200` (8px) gap between `MenuItem` rows. User
feedback: dropdown menu items should sit with no gap between them at all —
each row's own padding/hover background is what should separate them
visually, not a track gap. Fixed to `var(--spacing-none)`. The `.menu`
card-level gap (search bar to list) is untouched — this only affects spacing
*between* rows inside `.menu__list`.

### Known Figma inconsistencies

- **Card shadow has no matching token.** Figma specifies a two-layer
  elevation shadow with navy-tinted alpha colors —
  `0px 0px 1px rgba(9,30,66,.31), 0px 8px 12px rgba(9,30,66,.15)` — but the
  three existing `--shadow-*` tokens (`medium`/`subtle`/`subtlest`) are all
  flat black-alpha, single-layer, and none match. Doesn't fit either
  pre-approved gap pattern cleanly (color-mix doesn't apply to a shadow
  recipe; it's not an off-ramp spacing value). By explicit approval,
  recorded as a literal with a FAIL-LOUD comment rather than approximated
  with an existing token or silently given a new one. Revisit if another
  floating-panel component (tooltip, popover) needs the same recipe — that
  would be the trigger to formalize a `--shadow-elevation` token.
- **Inset ring shadow omitted.** Figma's export also includes a 1px inset
  shadow (`shadow/overlay/third`) at `rgba(188,214,240,0)` — fully
  transparent in the only captured state, so it has no visible effect.
  Omitted rather than encoding a shadow that does nothing; revisit if a
  future variant activates it.
- **`get_design_context` read cleanly** on this node (single component, no
  variant-set merge quirk like `MenuItem`'s).

## Modal

**Figma node:** 207:3898 (`Modal`)

A generic dialog container over a `Blanket` scrim — **not a variant set**, a
single composition. Three stacked full-width regions inside a centered card:
a **header** (title + close), a **flexible content slot** (`children` — the
Modal is a generic container for whatever a feature needs), and a **footer**
slot the app fills with real `Button`s. Rendered via `createPortal` to
`document.body` (the correct overlay pattern, and required because `Blanket`
is `position: fixed`).

Figma names the card layer "Bottom Sheet", but it is vertically **centered**
(`translateY(-50%)`), i.e. a centered modal — the layer name is a Figma
artifact, not a bottom-sheet behavior.

### Nested components (all reused as real instances — none re-implemented)

| Instance | Role | Notes |
|---|---|---|
| `Blanket` | Scrim | `onClick` → `onClose` when `closeOnScrimClick` (default true) |
| `IconButton` (tertiary, size `s`) + `Icon name="close"` size `l` | Close ✕ | Tertiary text token is `--mapped-text-default-default`, an exact match to Figma's `icon/default/default` |
| `Button` ×N | Footer actions | App-composed via the `footer` slot; showcase uses primary "Confirm" + secondary "Cancel" |

### Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `isOpen` | `boolean` | — | Controlled open state |
| `onClose` | `() => void` | — | Fired by ✕, Escape, or scrim click |
| `title` | `string` | — | Header title (Figma `{Header}` text prop); wired to `aria-labelledby` |
| `headerIconLeft` | `React.ReactNode` | — | Leading node inside the **centred** header group, before the title. Omitting it renders byte-identically to before — verified |
| `children` | `React.ReactNode` | — | Flexible content slot (the generic-container middle region) |
| `footer` | `React.ReactNode` | — | Full-width vertical button stack; app composes real `Button`s |
| `closeOnScrimClick` | `boolean` | `true` | Scrim click calls `onClose` |
| `ariaLabel` | `string` | — | Accessible name when there's no visible `title` |
| `id` | `string` | — | Forwarded to the dialog element; auto-generated via `useId()` if omitted |
| `className` | `string` | — | Added to the overlay root (e.g. to override card `max-width`) |

No `previewState` — a Modal has no forced visual sub-states to preview; its
"state" is open/closed, driven by `isOpen`.

### State → token mapping

| Element | Property | Token | Px |
|---|---|---|---|
| Card | background | `--mapped-surface-elevation-default` | — |
| Card | radius | `--brand-scale-200` | 8 |
| Header | padding (T/sides/B) | `--brand-scale-600` / `--brand-scale-400` / `--brand-scale-400` | 24 / 16 / 16 |
| Title | color | `--mapped-text-default-default` | — |
| Title | type | `.type-body-m-semibold` | 16/24 |
| Content | side padding | `--brand-scale-400` | 16 |
| Content | gap | `--brand-scale-400` | 16 |
| Footer | padding (T/sides/B) | `--brand-scale-400` / `--brand-scale-400` / `--brand-scale-600` | 16 / 16 / 24 |
| Footer | gap | `--brand-scale-400` | 16 |
| Close ✕ | — | `IconButton` (tertiary) owns its tokens | — |
| Scrim | — | `Blanket` (`--mapped-blanket-default-default`) owns its token | — |

The title is **centered** via a 3-column grid (`1fr auto 1fr`) — the empty
left cell mirrors the close control on the right, matching Figma's own
spacer-based centering.

### `headerIconLeft` (added v1.3.0, filed as G12)

**Demand:** Flow 11's smart-insight modal (`1266:14341`, Modal `1321:12705`,
header `1321:12708`) carries a 24×24 icon beside the title (`1321:12721`).
`Modal` had no leading slot, so the sparkle could not be expressed.

**Same prop name and same `ReactNode` shape as `Sheet`'s** — two sibling
overlays must not carry two names for one slot.

⚠️ **DELIBERATE DIVERGENCE from `Sheet`: position.** `Sheet` left-aligns its
header, so its slot sits in a left-aligned lead group. `Modal` centres, so the
icon goes **inside grid-column 2 with the title**, in a
`.mn-modal__title-group` flex row (gap `--brand-scale-100` = 4px — Figma has
the icon at local x=0, 24 wide, title at x=28).

This is a read, not a preference: **Figma centres icon+title as one unit.** In
header `1321:12708` (343 wide) the group measures 147 wide at x=98 — 98 left,
343 − (98+147) = **98 right**. Placing the icon in the empty left track would
have left-aligned it and mismatched the source. Centring is structurally
preserved because both side tracks remain `1fr`, so they stay equal width
regardless of the icon.

**Blast radius, measured.** The wrapper is new DOM for *every existing call
site*. The no-icon render was compared against a faithful reconstruction of
the pre-change DOM (h2 as a direct grid child with the old `grid-column: 2`),
in both themes: title left `120.11`, right `120.12`, width `134.76`, height
`24`, top `28.8`, header height `73.6`, plus colour, font-size, weight,
line-height, text-align and margin — **every value identical, sub-pixel. The
title did not move.**

### Geometry (confirmed)

| Property | Token | Px |
|---|---|---|
| Card max-width | — | 375 (Figma frame width; caller-controllable via `className`/style) |
| Overlay padding | `--brand-scale-400` | 16 (keeps the card off the viewport edge on small screens) |
| Card radius | `--brand-scale-200` | 8 |

Card is `overflow: clip`, `box-sizing: border-box`, `width: 100%` capped at
`max-width`. **No drop shadow** — Figma's Modal card has none; the `Blanket`
scrim provides the depth (unlike `Menu`, which does carry a shadow).

### Accessibility

`role="dialog"` + `aria-modal="true"`. `aria-labelledby` points at the title
when present, else `aria-label` is used. Escape closes; focus moves into the
dialog on open and is **restored to the previously-focused element** on close;
Tab is **trapped** within the dialog (Shift+Tab wraps at the first focusable,
Tab wraps at the last). Close button carries `aria-label="Close"`.

### Focus restore is keyed to CLOSING (v2.4.0, Gate 62 — closes the MVP's G31)

The open effect's dependencies were `[isOpen, onClose]`, and its cleanup
restores focus to the opener. So any consumer passing an inline arrow as
`onClose` tore the effect down on every render while open, and each teardown
focused the opener — scrolling it into view behind the scrim (measured in the
MVP at 770px and 808px). The deps are now `[isOpen]`; Escape reads the latest
`onClose` through a ref synced in a layout effect, so it never calls a stale
one. No prop, type or default changed. `Sheet` carried the identical effect and
was fixed identically. Tested in `Modal.test.tsx` under
`Modal focus restore (G31)` — the opener's **focus events** are asserted, not
`activeElement`, because the old code refocused the dialog straight after, so
focus *ended* in the right place while the opener had been focused on the way.

### Known Figma inconsistencies / decisions

- **Card background bound to a raw primitive, normalized.** Figma binds the
  card fill to `Neutral01` (#ffffff, a brand primitive) rather than a semantic
  surface token — a raw primitive would not dark-flip, leaving the card white
  in dark mode. By explicit approval, normalized to
  `--mapped-surface-elevation-default` (the same token `Menu` uses; dark-flips
  to #262626). Same class of finding as `TimePicker`'s disabled-background
  normalization.
- **Close control upgraded from a bare icon to `IconButton`.** Figma's close
  is a bare 24px `close` icon flush at the 16px header padding edge. By
  explicit choice it's built with our `IconButton` (tertiary, size `s`) to
  gain hover/pressed/focus affordances. Consequence: the size-`s` IconButton
  adds `--brand-scale-100` (4px) of padding, so the ✕ sits ~4px further from
  the card edge than Figma's flush icon. Cosmetic, disclosed.
- **Footer forces full-width children** (`.modal__footer > * { width: 100% }`)
  to match Figma's stacked full-width button layout. An app wanting inline/
  right-aligned actions would wrap them; the default matches the source.
- **Interaction behaviors are the WAI-ARIA dialog baseline, not inferred
  visual states.** Figma defines no hover/pressed/focus states for the Modal
  itself; Escape-to-close, focus trap, focus restore, and scrim-click-close
  are accessibility-pattern requirements, not decorative additions.
- **`get_design_context` timed out repeatedly** on this node (~300s each) —
  the heaviest read this session, because the card embeds two full nested
  `Button` variant-set instances. The server was confirmed healthy on sibling
  nodes throughout; the full read eventually succeeded on a warm retry and
  supplied exact geometry. Screenshots + `get_variable_defs` covered the gap
  in between.

## Progress Bar

**Figma node:** 260:506 (`Progress bar indicator`) · atom `107:2882` (`❖ Progress bar`)

A horizontal track with a label row above it: a `%` on the left and a
`current / total` readout on the right. Two sizes (**S** caption / **M** body).
The Figma "indicator" fixes the fill to the success/green look — the raw
`<ProgressBar>` atom's three appearances (default `#44546f` / inverse white /
success green) are **not** exposed here (see inconsistencies).

### Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `value` | `number` | — | 0–100; drives fill width and the default `%` label |
| `size` | `'s' \| 'm'` | `'s'` | S = 12px caption labels; M = 16px body labels |
| `variant` | `'default' \| 'green'` | `'default'` | **v2.17.0 (Gate 110).** `'default'` renders exactly as v2.16.0 (byte-identical markup, identical computed style). `'green'` adds `mn-progress-bar--green` to the root and nothing else, and re-binds the fill only — see "`variant="green"`" below. Vocabulary follows `CardSmartInsightsRow`'s `variant`. |
| `showLabels` | `boolean` | `true` | `false` → bare track+fill (covers the raw-atom use) |
| `percentageLabel` | `string` | `` `${round(value)}%` `` | Overrides the left label |
| `current` / `total` | `string` | — | Right-side readout; hidden if both omitted |
| `id` / `className` | `string` | — | |
| `ariaLabel` | `string` | percentage, plus `current`/`total` when present | Accessible name for the bar. Falls back to e.g. `"60%"`, or `"60%, 600 of 1,000"` when a readout is shown — the visual labels are not wired as the name, so without a fallback the bar had none (audit F3). Mirrors `ProgressRing`'s existing pattern. |

### State → token mapping

| Element | Token | Px |
|---|---|---|
| Track | `--mapped-surface-subtle-default`, radius `--brand-scale-1800` | round (512) |
| Fill | `--mapped-surface-success-default` (= `--alias-success-700` `#226e3a` in **both** themes), radius `--brand-scale-200` | 8 |
| Fill, `variant="green"`, light | `--brand-green-600` (`#2d934d`) | — |
| Fill, `variant="green"`, dark | `--brand-green-400` (`#60c680`) under `[data-theme="dark"]` | — |
| Track height | `--brand-scale-200` | 8 |
| Label→bar gap | `--brand-scale-100` | 4 |
| `%` label | `--mapped-text-success-default` | — |
| Readout current / slash / total | `--mapped-text-default-default` / `--mapped-icon-default-default` / `--mapped-text-subtle-default` | — |
| Type (S / M) | `.type-body-caption` / `.type-body-m` (+ `.type-body-m-medium` for `%`) | 12 / 16 |

### `variant="green"` (v2.17.0, Gate 110, Decision 54 = B)

Built for Flow 2's level card, whose bar sits on a blue band. Figma binds that
bar's fill to `Green/400` and its track to `surface/subtle/default` (read with
`get_variable_defs` on `935:8514`, 20 Nov 2026). The default fill, `#226e3a`,
reads well on the light track and poorly on the dark one, and Figma's own
`#60c680` fails on the light track, so neither passes in both themes. The
option binds one ramp step per theme; **the track is unchanged.**

| fill | hex | vs light track `#f2f2f2` | vs dark track `#262626` |
|---|---|---|---|
| default `--mapped-surface-success-default` | `#226e3a` | 5.58 | **2.42 ❌** |
| Figma `Green/400` | `#60c680` | **1.90 ❌** | 7.12 |
| `--brand-green-600` | `#2d934d` | **3.48 ✅** (used, light) | 3.89 |
| `--brand-green-400` | `#60c680` | 1.90 | **7.12 ✅** (used, dark) |

Threshold: 3:1 non-text contrast (WCAG 1.4.11), the fill against its own track.
Measured by resolving `globals.css`, and re-derived in
`ProgressBar.green.test.tsx`, which asserts ≥ 3:1 in both themes.

**Recorded divergence from Figma (light only).** The light fill is
`Green/600`, one step darker than Figma's `Green/400`, because Figma's value is
1.90:1 and fails WCAG 1.4.11. Dark matches Figma exactly. This is the v1.14.0 /
Decision 32A shape: a token moved off a failing Figma value, recorded rather
than hidden; moving the design is Teku's call in Figma.

Mechanism: `.mn-progress-bar--green .mn-progress-bar__fill` (0,2,0) binds the
light fill; `[data-theme="dark"] .mn-progress-bar--green .mn-progress-bar__fill`
(0,3,0), declared after it, binds the dark one — the `Button` primary precedent.
It is a descendant selector, so it applies wherever a `data-theme="dark"`
ancestor sits (a forced-dark card on a light page included). No mapped token was
added and no hex is written in the stylesheet. `variant` changes no ARIA
attribute, no label and no size.

Used with: `showLabels={false}` on a band (the level card), or with the labels.

### Accessibility

Track carries `role="progressbar"` with `aria-valuenow` (rounded `value`),
`aria-valuemin=0`, `aria-valuemax=100`, and `aria-label` (the visible labels
aren't wired as the name). `variant` does not change any of these.

### Known Figma inconsistencies / decisions

- **Fill token — CORRECTED at Gate 110.** Figma binds the fill to `Green/400`
  (#60c680), which has **no matching mapped token**. By explicit approval the
  default uses the semantic success surface instead. **This entry used to say
  the fill "dark-flips" and that the surface is Green/500 `#38b860`. Both were
  wrong:** `--mapped-surface-success-default` is `--alias-success-700`
  (`#226e3a`) in `:root` **and** in `[data-theme="dark"]` (`globals.css`), so it
  does not flip. It is visibly darker than the raw swatch in both themes and
  only 2.42:1 on the dark track. The default's value is unchanged;
  `variant="green"` is the option for a bar that has to read in both themes.
- **Appearance variants deferred.** The raw `<ProgressBar>` atom has
  default/inverse/success appearances; the **default** appearance is `#44546f`
  (`color/background/neutral/bold/default`), which has **no token at all** in
  our system. The indicator only needs success/green, so appearance is not
  exposed — the multi-appearance primitive is deferred until that navy token
  exists.
- **Redundant inner track layer ignored.** Figma's atom nests a second
  `h-6px` "container" over the `h-8px` track in the same `surface/subtle`
  colour — no visible effect, so it's collapsed to a single track.

## Progress Icon

**Added v2.16.0 (Gate 108, R108-6).** **Figma:** `casestudy_02` `icon object`
`936:9183` (detached, App Guide's task row, `I1266:14274;936:9077`). The DS file
has no ring anywhere: its `icon object` set has Color / Size / Shape axes and no
ring, no transparent colour and no Success colour.

A 40 × 40 icon badge ringed by a progress arc: the leading slot of
`CardSmartInsightsRow`. 40 px is the one drawn size.

**Why a new component, not `IconObject` or `ProgressRing`.** `IconObject` is a
filled hue disc with a white glyph; the ring needs no fill and a subtle glyph,
which overturns that component's identity. `ProgressRing` is a 270° gauge with a
conic gradient, an 8 px stroke, a caption, an amount ladder and a pill, and its
value is 0–100; its small size would drop every one of those.

### Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `icon` | `ReactNode` | — | Required. `<Icon size="l" />` (24) in the drawn case |
| `value` | `number` | — | Required. Completed count, **clamped to `[0, max]`**; a non-finite value is 0 |
| `max` | `number` | — | Required. Total count. **`max <= 0` renders an empty ring** (no `NaN`) |
| `ariaLabel` | `string` | — | Present → `role="progressbar"`, `aria-valuemin=0`, `aria-valuemax={max}`, `aria-valuenow={value}`, `aria-valuetext="{value} of {max}"`. Absent → `aria-hidden` (decorative) |

**The value is a count and a total ("3 of 6"), not 0–1.** A fraction would lose
the 6, and the accessible value is the count. **Decorative by default** is the
drawn case: the caption already reads "3 of 6 completed", so a second
announcement would duplicate it (`IconObject`'s own rule: `role="img"` only with
`ariaLabel`).

### Geometry and tokens

SVG `viewBox 0 0 40 40`; track and arc are circles at **r 18**, stroke
`--brand-scale-100` (4) — an annulus of outer 40, inner 32, exactly as drawn. The
arc is rotated −90° so it starts at 12 o'clock, runs clockwise, has **butt ends**
and is **omitted at 0**. The dash values (`stroke-dasharray`) are SVG attributes,
so the component carries no inline `style`.

| part | token |
|---|---|
| box | `--brand-scale-1000` (40) |
| track | `--mapped-surface-subtle-default` (Figma `Ellipse 16`, `surface/subtle/default`) |
| arc | `--brand-green-400` (Figma's raw `Green/400`, a brand primitive) |
| glyph | `--mapped-icon-subtle-default` through `currentColor` |

### ⚠️ Recorded, not fixed — G78 (F8, Ruling A)

Both colours are Figma's bindings. Measured from `globals.css`: the arc is
**2.12:1 on a white card** and **1.90:1 against its own track** in light; the
track is `#f2f2f2` on white (**1.12:1**) and, in dark, `surface/subtle/default`
resolves to **`#262626`, the same as the dark card surface (1.00:1): the track
disappears**. The arc is 7.12:1 on the dark card. The ring is supplementary
because the caption states the count (the Gate 62b argument). Owner: the DS
round's contrast item.

## Progress Ring

**Figma node:** 235:5711 (`Progress ring indicator`)

A ~270° gauge (90° gap centred at the bottom, 8px stroke) with a gray track
and a **conic gradient fill** (Figma's exact 6-stop recipe — see below), plus
centre content: a caption row (`{%} • {caption}`), a large amount, and a
**custom pill** (not the shared `Badge`). Two sizes (**m** / **l**).

> **Fill semantics — `value` is "% spent", not "% left".** Confirmed against
> a real app screen (Finance → Budget tab): a budget at 82% spent (18% left)
> shows a **large** colored arc reaching well into the red end; a budget at
> 65% spent (35% left) shows a **visibly smaller** one. The arc is a "danger"
> gauge that fills *toward red as spending grows* — the opposite of what an
> earlier build of the showcase demo did (it drove the arc off `left%`,
> producing a *small* arc for an *almost-exhausted* budget — backwards). The
> caption/pill still read the friendlier **left** amount/percentage via
> `percentageLabel` — callers must pass `value={spentPercent}` and
> `percentageLabel={leftPercent + '%'}` separately; the component does not
> infer one from the other. Verified against the reference screen's exact
> numbers: `RM 350 of RM 1,000` (65% spent) → 65.0% arc fill, "35%" caption.

### Nested components

None — the centre pill was previously built by reusing `Badge` (dark), but
Figma's spec has different vertical padding, and both words in the row share
one weight (a shape `Badge`'s API doesn't model) — see "Known Figma
inconsistencies" below. It's now bespoke markup local to this component.

### Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `value` | `number` | — | 0–100; drives **only the arc fill** (+ the default `%` caption if `percentageLabel` is omitted) |
| `size` | `'m' \| 'l'` | `'m'` | m 162×140 (h5 amount) / l 220×190 (h4) |
| `percentageLabel` | `string` | `` `${round(value)}%` `` | Caption number — pass this explicitly whenever it should read differently from `value` (see below) |
| `caption` | `string` | `'Left to Spend'` | Caption text after the bullet |
| `amount` | `string` | `'RM 0.00'` | Big centre amount |
| `total` | `string` | `'RM 0.00'` | Pill total (rendered `of {total}` in the custom pill) |
| `id` / `className` | `string` | — | |
| `ariaLabel` | `string` | — | Defaults to `` `${%} ${caption}` `` |

### State → token mapping

| Element | Token |
|---|---|
| Track arc | `--mapped-surface-default-default`, 8px stroke (per-size, see below), round caps |
| Gradient fill | conic `--brand-blue-500 → --brand-purple-500 → --brand-red-500` — see "Geometry / arc technique" |
| Caption | `--mapped-text-default-default`; **m** `.type-body-caption` / **l** `.type-body-m` (the `%`/`•` use the matching `-semibold`) |
| Amount | `--mapped-text-default-default`; m `.type-header-h5` / l `.type-header-h4` |
| Pill text | **m** `.type-body-caption-semibold` (12px semibold) / **l** `.type-body-m` (16px regular) |
| Pill box | `--brand-slate-600` bg + `--mapped-text-on-color-heading` |
| Caption gap / content gap | `--brand-scale-50` (2) / `--brand-scale-100` (4) |
| Pill padding / gap / radius | `--brand-scale-100` (4) vertical / `--brand-scale-200` (8) horizontal / `--brand-scale-100` (4) gap / `--brand-scale-200` (8) radius |

**Per-size type scale (confirmed from Figma 235:5710 / 235:5712).** Everything
in the centre steps up from `m` to `l`: caption `caption`→`body`,
amount `h5`→`h4`, and the pill both grows (`caption`→`body`) **and** changes
weight (semibold→regular). (`.type-header-h4` is 28px on mobile / 32px at
≥768px per the responsive type layer — Figma's 32px is the desktop value.)

**Centre content position.** The content block is centred on the **arc's circle
centre** (`0.5 × svg width`, passed inline as `--ring-center-y`), not the
container's geometric centre — the SVG is a `w×w` square top-aligned in a
shorter `w×h` box, so centring on the box would sit the content ~11px (m) /
~15px (l) too high in the open gauge.

### Geometry / arc technique

Inline SVG, `viewBox 0 0 100 100`, `r=45`. Stroke width is computed **per size**
(`800 / renderWidth` viewBox units → a constant 8px rendered) — *not*
`vector-effect: non-scaling-stroke`, which renders inconsistently inside a
`<mask>` (see the bug note below). The gauge is drawn with **explicit
arc-path commands** (`M … A r r 0 largeArc 1 …`), not dashed circles: angles φ
are measured clockwise from 12 o'clock; the arc runs from **φ=225° (7:30,
bottom-left)** clockwise **270°** to **φ=135° (4:30, bottom-right)**, leaving a
90° gap centred at the bottom. Track path spans the full 270°; the fill path
spans `270° · value/100` from the same start. The fill `<foreignObject>` is
**omitted at `value === 0`** so the round line-cap doesn't render a stray dot.

> **Two bugs fixed here (both were wrong in earlier builds):**
> 1. The arc rendered as **two disconnected segments** (blue on the left, red
>    on the right, gray in the middle) with the gap at the wrong clock
>    position. Cause: `vector-effect: non-scaling-stroke` on the mask's stroked
>    circle behaves inconsistently in the mask pass, and `<circle>` +
>    `stroke-dasharray` has ambiguous draw direction/rotation. Fixed by
>    switching to explicit `<path>` arc commands (exact start/end angles, no
>    dash wrapping) and per-size stroke widths (no non-scaling-stroke).
> 2. Earlier still, the dasharray was `L C` (period `L + C` doesn't divide the
>    circle → the dash wrapped and repeated). Moot now that paths are used.

**Gradient recipe.** A CSS `conic-gradient` painted into the masked
`<foreignObject>`, all stops on real brand tokens:
`from -15deg, purple 5°, red 65°, red 135°, blue 225°, blue 315°, purple 355°`.
Colours are placed by φ so that, along the visible arc, **blue** sits at the
start (bottom-left → left), **purple** crowns the top, and **red** forms a wide
plateau down the end side (right → bottom-right) — matching Figma's
distribution (blue concentrated near the start, wide red plateau). The
`from -15deg` origin is an **empirical rotation compensation**: the conic, as
rendered inside the masked foreignObject, sits ~15° clockwise of its nominal
stop angles (measured, not guessed). Verified by rasterising the *exact*
masked config and colour-sampling clock positions: 7:30/9:00/10:30 = blue,
12:00 = purple, 1:30/3:00/4:30 = red, 6:00 = empty (gap) — a single continuous
arc. Restructuring the stops around φ also **removed the `#8c5b99` literal** the
previous build needed for the gradient's cyclic seam — every stop is now a
brand token.

### Accessibility

Root carries `role="progressbar"` with `aria-valuenow`/`min`/`max` and an
`aria-label` (defaults to `"{%} {caption}"`). The SVG is `aria-hidden`.

### Known Figma inconsistencies / decisions

- **Gradient uses brand primitives directly.** `Red/500`, `Purple/500` and
  `Blue/500` have no semantic/mapped gradient token. By explicit approval,
  referenced as `--brand-*` in a `conic-gradient` — a fixed data-viz gauge
  (like chart/logo colours), so it **does not dark-flip** (intentional). Every
  stop is now a real brand token (the earlier build's `#8c5b99` seam literal is
  gone — see the gradient-recipe note above).
- **Fill is % SPENT, not % left.** Confirmed against a real app screen — the
  arc fills toward the red end as spending grows (an 82%-spent budget shows a
  *large* colored arc, a 65%-spent one a smaller one). Callers pass
  `value={spentPercent}` and `percentageLabel={leftPercent + '%'}` separately;
  the caption/pill read the friendlier *left* amount while the arc reads spend.
- **Pill is now bespoke, not a `Badge` reuse.** Figma's spec has explicit
  vertical padding (`--brand-scale-100` top/bottom) where `Badge`'s API only
  supports `paddingBlock: 0`, and both words in the row ("of" and the amount)
  share one `.type-body-caption-semibold` weight — `Badge`'s `label` prop
  models a single string, not this two-part shape. Built as local markup in
  `ProgressRing.tsx`/`.css` instead. In **dark mode** the pill still shows
  **black text** on the slate background (`--mapped-text-on-color-heading`
  flips to black) — the same cross-cutting token-layer issue as `Badge` dark
  and `Toast` icons (see the session handoff), not specific to this pill.
- **Arc exported as flat SVG images in Figma.** The source arcs are baked
  images (`imgBase`/`imgBar`); recreated as live inline SVG so `value` and
  theme are dynamic rather than a static asset.
- **Two components from one frame.** `Progress bar indicator` and `Progress
  ring indicator` are separate Figma component sets under one doc frame; built
  as two components (`ProgressBar`, `ProgressRing`).

## Slider

**Figma node:** 280:5056 (`Slider`) · atoms `Slider handle` (234:5243) 

A single-thumb value slider: a rounded track, a fill from the start to the
value, and a thumb (white ring + blue core) that gains a 0.25 halo on
focus/drag. Sibling of `RangeSlider` (shares the thumb/track look).

### Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `value` | `number` | — | Current value |
| `min` / `max` / `step` | `number` | `0` / `100` / `1` | Scale + increment |
| `onChange` | `(value: number) => void` | — | Fires on drag, track-click, and keyboard |
| `isDisabled` | `boolean` | `false` | |
| `id` / `className` | `string` | — | |
| `ariaLabel` | `string` | — | Accessible name |
| `ariaValueText` | `string` | — | Human-readable value for AT |

### State → token mapping

| Element | Token | Px |
|---|---|---|
| Track | `--mapped-surface-subtle-default`, radius `--brand-scale-1800` | height 8 |
| Fill | `--mapped-surface-primary-default` | — |
| Thumb ring | `--mapped-surface-elevation-default` | 20 |
| Thumb core | `--mapped-surface-primary-default` | 12 |
| Halo (focus/drag) | `--mapped-surface-primary-default` @ `opacity: 0.25` | 28 |
| Disabled fill / core | `--mapped-surface-disabled-default` | — |

### Accessibility

Thumb is `role="slider"`, `tabIndex={0}`, with `aria-valuenow`/`min`/`max`,
`aria-valuetext`, and `aria-label`. Keyboard: ←/↓ decrement, →/↑ increment,
Home/End jump to bounds. Pointer drag on the thumb or click on the track.
`:focus-visible` shows the halo.

### Known Figma inconsistencies / decisions

- **Track height rounded 6px → 8px** (`--brand-scale-200`). Figma's 6px has no
  token (ramp jumps 4→8); by approval, rounded up to the 8px step (also matches
  `ProgressBar`).
- **Thumb reproduced from exported ellipse SVGs.** Figma bakes the thumb as
  layered `<circle>` images — white r10 (ring), blue r6 (core), blue r14 @0.25
  (halo). Rebuilt as live CSS so it tracks `value` and theme.
- **Thumb ring uses `--mapped-surface-elevation-default`, not Figma's token.**
  Figma binds the ring to `surface/primary/default-subtle` (white), which in
  our system dark-flips to **black** and hides the ring in dark mode. By
  approval, switched to `--mapped-surface-elevation-default` (white → #262626)
  so the knob stays visible as a raised surface in both themes — a deliberate
  deviation from the source token for dark-mode UX.

## Range Slider

**Figma node:** 234:5319 (`Range slider`)

A two-thumb min/max range: rounded track, a fill **between** the thumbs, a
tooltip on the active thumb, and two `Field` inputs below that are two-way
synced with the thumbs. Thumbs cannot cross.

### Nested components

| Instance | Role |
|---|---|
| `Field` ×2 | Min / max entry — reused; two-way synced (drag ↔ type) |

### Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `minValue` / `maxValue` | `number` | — | Current lower / upper values |
| `min` / `max` / `step` | `number` | `0` / `100` / `1` | Scale + increment |
| `onChange` | `(minValue, maxValue) => void` | — | Fires on any thumb/field change |
| `formatValue` | `(value) => string` | `String` | Formats tooltip + Field text (e.g. `` v => `RM ${v}` ``) |
| `showTooltip` | `boolean` | `true` | Tooltip on the active thumb |
| `showInputs` | `boolean` | `true` | The Field row |
| `isDisabled` | `boolean` | `false` | |
| `id` / `className` | `string` | — | |
| `ariaLabelMin` / `ariaLabelMax` | `string` | `'Minimum'` / `'Maximum'` | Per-thumb names |

### State → token mapping

Track / fill / thumb / halo tokens are identical to `Slider`. Extras:

| Element | Token |
|---|---|
| Tooltip bg / pointer | `--mapped-surface-primary-default` |
| Tooltip text | `--mapped-text-on-color-heading` + `.type-body-sm-semibold` |
| Tooltip radius | `--brand-scale-200` (8) |
| Inputs | `Field` (unmodified); width via `.range-slider__input .field { width: 100% }` |

### Accessibility

Each thumb is `role="slider"` with `aria-valuenow`/`valuetext`/`label` and
**constrained** `aria-valuemin`/`max` (the min thumb's max is the current max
value and vice-versa, communicating the no-cross rule). Keyboard as `Slider`;
track-click moves the nearest thumb. Tooltip is `role="status"`.

### Known Figma inconsistencies / decisions

- **Same track-height (6→8px) and thumb-ring dark-flip notes as `Slider`.**
- **Tooltip pointer** recreated as a CSS triangle (Figma bakes it as a rect
  image); sized from `--brand-scale-100`.
- **Field inputs are real two-way controls** (per decision): typing parses the
  numeric part (`RM 50` → 50), clamps against the other thumb, and moves the
  thumb; dragging updates the field. Verified live (type `RM 90` on the min
  field with max at 70 → clamps to 70).
- **Two components, not one** (per decision): `Slider` (single) and
  `RangeSlider` (dual + inputs) are separate, matching Figma's two symbols.

## Toast

**Figma node:** 110:4032 (`❖ System message`, desktop) — Figma also calls it
Snackbar / System message; named `Toast` here per request.

A full-width coloured banner alerting the user, in **6 appearances**
(information / success / warning / error / discovery / ai). Desktop layout:
leading icon · [title + description-slot + action row] · dismiss ✕. The
description and actions are app-provided slots (Figma marks the paragraph
"replace with your own slot component"). `ToastMobile` is the compact sibling.

### Nested components

| Instance | Role |
|---|---|
| `Icon` | Leading (auto per appearance) + close ✕ |
| `Link` (`appearance="inverse"`) | Action row — app-composed via the `actions` slot |

### Props (shared with `ToastMobile`)

| Prop | Type | Default | Notes |
|---|---|---|---|
| `appearance` | 6 values | `'information'` | Drives background + auto icon |
| `title` | `string` | — | `.type-body-m-semibold` |
| `children` | `React.ReactNode` | — | Description slot (`.type-body-sm`) |
| `actions` | `React.ReactNode` | — | Action row (app composes inverse `Link`s) |
| `onDismiss` | `() => void` | — | Shows the close ✕; fires on click |
| `icon` | `React.ReactNode` | — | Overrides the auto leading icon |
| `showIcon` | `boolean` | `true` | |
| `role` | `'status' \| 'alert'` | `'status'` | Sets `aria-live` polite / assertive |
| `id` / `className` | `string` | — | |

### Appearance → background token

| Appearance | Background |
|---|---|
| information | `--mapped-surface-primary-default` |
| success | `--mapped-surface-success-default` |
| warning | `--mapped-surface-warning-default` |
| error | `--mapped-surface-error-default` |
| discovery | `--mapped-surface-interactive-default` |
| **ai** | `linear-gradient(90deg, --brand-blue-500, --brand-violet-500)` |

**These live in `Toast.css` / `ToastMobile.css` as `.mn-toast--<appearance>` /
`.mn-toast-mobile--<appearance>` rules (v1.7.0 Part 2).** They were a JS map,
`TOAST_BG`, exported from `Toast.tsx` and applied as `style={{ background }}` on
both components. That put six token bindings where the component-CSS audit grep
cannot see them — the blind spot inline styles create, which is why `CLAUDE.md`
bans them for static token-driven values. Nothing in the map was runtime-selected:
`appearance` is a closed union of six, so six classes express it exactly. The
export is gone; `TOAST_DEFAULT_ICON` stays, because an icon **name** is not a
style and cannot be a CSS declaration. No rendered value changed — same tokens,
same variants, just reachable by the sweep.

`TOAST_BG`'s own doc comment said "all mapped surfaces dark-flip". The opposite is
true and is what makes the component safe: v1.7.0 Part 1 ruled every hue surface
theme-invariant, and that invariance is what lets an on-color foreground pair with
them. Measured against `--mapped-text-primary-on-color` (`#ffffff`, invariant),
identical in both themes: information **6.42**, discovery **6.60**, success
**6.25**, warning **5.79**, error **5.35**. All five clear AA at every size.

**`ai` is the exception and is an open gap.** Its violet stop
(`--brand-violet-500` `#df5af6`) measures **3.03** against the white title —
below the 4.5:1 the other five meet, and below even 3:1 for non-text at the
lighter end of the sweep. Not fixable in component CSS: it needs different stops,
which is a token/design decision. Same class as the `CardFeaturesAndEducation`
and `TrendIndicator` findings. **Logged in Part 2, not worked around.**

**Two deliberate name mismatches, both inherited from Figma's fills rather than
from the appearance names.** `information` draws the **primary** surface, not
`--mapped-surface-information-default`; `discovery` draws the **interactive** one.
The `discovery` case is what proves the pattern: there is no
`--mapped-surface-discovery-*` family at all, so these bindings cannot have been
derived by name-matching. Consequence, confirmed in Part 2:
`--mapped-surface-information-default` (`#006789`, invariant, 6.36 vs white) has
**zero component consumers** — its one consumer anywhere is
`--mapped-gradient-primary-to`, the brand band's second endpoint, in the token
layer. (v1.9.0: the `100%` position is no longer part of that token — it moved
to the consumer, so the band's second COLOUR is what this feeds.) Re-pointing
`information` at it would turn the toast from blue to teal: a visual redesign,
not a token repair, and not a call to make without the Figma source. **Reported,
not changed.**

Auto icons: `info` / `check_circle` / `warning` / `error` / `help_outline` /
`icon_aiinsights`. The filled-circle glyphs in white produce the "badge" look
with no separate component.

### Foreground / geometry

| Element | Token |
|---|---|
| Title / description | `--mapped-text-primary-on-color` (white, both themes) |
| Icons (leading + close) | `--mapped-icon-primary-on-color` |
| Radius | `--brand-scale-200` (8) |
| Padding / row gap | `--brand-scale-400` (16) |
| Body gap / actions gap | `--brand-scale-200` (8) / `--brand-scale-300` (12) |
| Icon size | `l` (24px) |

Container `color` is set to the on-color **text** token so the title/description
inherit white; icon spans override with the on-color **icon** token.

### Accessibility

`role="status"` (polite) by default, `role="alert"` (assertive) for
error/warning severities. Close is a real `<button aria-label="Dismiss">` with
a `:focus-visible` outline in the on-color text colour.

### Known Figma inconsistencies / decisions

- **`ai` gradient uses brand primitives** (`--brand-blue-500 → --brand-violet-500`),
  no mapped gradient token — the same approved treatment as `ProgressRing`;
  fixed, does not dark-flip.
- **RESOLVED — icons no longer go black in dark mode.** `--mapped-icon-primary-on-color`
  was bound to `Foundations.black` in `Mapped/Dark.json` (Figma's own dark
  export), while the paired **text** on-color token correctly stayed white —
  so in dark mode the title was white but icons were black on the coloured
  banner. Fixed at the token layer (dark-mode repair, see CLAUDE.md's known
  items): **most of** the `on-color` family (`text.*.on-color`,
  `icon.*.on-color`, `border.on-color`, `Blanket.on-color`) now uses each
  token's own light value in dark, since this content sits on a *fixed* colored
  surface that doesn't invert with the app theme. No component change needed —
  `Toast` already referenced the correct token names.
  **⚠️ CORRECTION (2026-08-07): that repair was PARTIAL.** This entry
  previously said "the whole `on-color` family". Three members still flip to
  near-black in dark — `--mapped-text-on-color-caption`, `-label` and
  `-placeholder` (`neutral-100` `#e7eaed` → `neutral-950` `#0d0f11`). The
  tokens `Toast` itself uses are among the correct ones, so `Toast` is
  unaffected; `LineChart`'s `onColor` chrome is not. Logged as **E-3**.
- **Two components** (per decision): `Toast` (desktop) + `ToastMobile`
  (compact), matching Figma's two symbols, rather than one component with a
  `layout` prop.
- **Actions/description are slots**, not built-in instances — Figma bakes in
  `Link`/`Button` instances, but the paragraph is explicitly a replaceable
  slot, so both are exposed as app-composed `ReactNode`s (reusing the real
  `Link`/`Button` components).
- **`#0caaff` — DECIDED: no new token. Figma changes, the design system does
  not.** Building the MVP's Homepage (Flow 1) found a detached copy of
  `❖ System message` painted with a two-stop gradient whose second stop is
  `#0caaff`. That value has **no backing token anywhere in the ramp**; the
  nearest step is `--brand-teal-500` (`#00ace5`).
  **Decision (Teku): teal 500 stays and Figma gets updated to match** — the
  library does not gain a token for a one-off value.
  ⚠️ **The Figma edit is Teku's and has NOT happened yet.** Until it does,
  Figma and the code disagree by design. Recorded here so that divergence is
  not later mistaken for an oversight and "corrected" back into a literal.

## Toast Mobile

**Figma node:** 110:4631 (`❖ System message`, mobile)

The compact sibling of `Toast`: same 6 appearances and the same
appearance/background/icon maps (imported from `Toast`), in a single-row
layout. Leading icon · [title + description-slot] · trailing action · optional
close.

### Nested components

| Instance | Role |
|---|---|
| `Icon` | Leading (auto per appearance, 20px) + close ✕ |
| `Button` (`appearance="inverse"` `variant="tertiary"`) | Trailing action — app-composed via `actions` |

### Props

Identical to `Toast` (`ToastMobileProps`). The `actions` slot takes an
inverse-tertiary `Button` rather than `Link`s.

### Differences from `Toast`

| | `Toast` | `ToastMobile` |
|---|---|---|
| Padding | `--brand-scale-400` (16) | `--brand-scale-200` (8) |
| Icon size | `l` (24) | `m` (20) |
| Layout | icon · column(title/desc/actions) · close | row: [icon · title/desc] · action · close |
| Main gap | `--brand-scale-400` | `--brand-scale-100` (icon↔text 4) / `--brand-scale-400` (text↔action) |

Foreground tokens, appearance backgrounds, auto icons, a11y (`role`/`aria-live`,
dismiss button), and the dark-mode icon caveat are all identical to `Toast`.

---

## Navigation

**Figma frame:** `80:184` (Components) — `Bottom navigation / mobile / section` (`80:3356`), `Side navigation / desktop` (`84:2568`)
**Parts reference frame:** `80:2879` — `nav/button/mobile`, `Navbar/mobile`, `Navbar/home indicator`,
`navigation/sidebar/tab`, `nav/<section header>`, profile row. These are not standalone Monarch
components (per source instruction) — built as internal markup inside `Navigation/`, not as
separate `src/components/` entries.

Two components: `BottomNavigation` (mobile tab bar) and `SideNavigation` (desktop sidebar).

### Nested components

| Instance | Role |
|---|---|
| `Icon` | All nav item icons (home/transfer/finance/more/settings/help/search), 24px (`l`) or 20px (`m`, search); `chevron_left`/`chevron_right` (`s`, 16px) on the expand/collapse trigger |
| `Logo` | Brand mark in `SideNavigation`, new `xs` size added to support this compact use |
| `Field` | Search box in `SideNavigation` (`isCompact` collapses to icon-only), stretched to `width: 100%` via a scoped override (Field's own default is a fixed 240px demo width) |
| `Divider` | Horizontal rule above the profile row in `SideNavigation` |
| `Avatar` | Profile photo in `SideNavigation` (`size="l"`) |

### Expand/collapse trigger — deliberate addition beyond source

Figma's `Sidebar` component has no toggle affordance — `isCompact` is purely a
parent-controlled variant. Per explicit direction, a trigger button was added:
a 32px circular `IconButton`-style control (`side-nav__toggle`), half-overlapping
the panel's right border (`right: calc(--brand-scale-800 / -2)`) so it stays
reachable in both expanded and compact states, showing `chevron_left` (collapse)
/ `chevron_right` (expand). Controlled via a new `onToggleCompact?: () => void`
prop — `isCompact` itself stays parent-controlled (same pattern as `Tabs`'
`selectedId`/`onChange`). Hover/pressed/focus states were designed for it
(`--mapped-surface-subtle-hover/-pressed`, standard focus ring) since it's a
new control, not an inferred state on an existing one.

### BottomNavigation props

| Prop | Type | Notes |
|---|---|---|
| `items` | `BottomNavItem[]` | `{ id, icon, label, isSelected? }` |
| `onSelect` | `(id: string) => void` | |
| `className` | `string` | Lands on the **root**, not the bar — which is why `barWidth` exists |
| `barWidth` | `'hug' \| 'fill'` | Default `'hug'`. **Added v1.5.0** — see below |

> **Correction (Gate 92 DS, v2.11.0):** the `items` row above is stale. A
> `BottomNavItem` is now `{ id, icon, label, isSelected?, width? }`, where
> `width: 'fixed' | 'hug'`, default `'fixed'`. **Added v2.11.0** — see
> "`width` on an item" below.

### `barWidth` (added v1.5.0)

`'hug'` is today's behaviour, unchanged: the bar is a content-hugged flex row,
pinned to content width by the root's `align-items: center`. It measures **336px
at every viewport** (`32` bar padding + `4×64` items + `3×16` gaps) — the width
does not respond to the container, which is what `'fill'` exists to fix.

`'fill'` applies `align-self: stretch` to the bar, overriding that
`align-items: center`. There was no existing prop path to the bar: `className`
lands on the root.

**The extra width goes to the items, not the gaps.** `.mn-bottom-nav__bar--fill
.mn-bottom-nav__item { flex: 1 1 0 }` — `flex-basis` beats `width` on the main
axis, so the declared `width: 64px` is overridden while `height: 64px` (cross
axis) survives. No wrapper element was needed.

**`justify-content: space-between` was proposed and rejected on measurement.**
It left items at 64px and inflated the designed 16px gap instead:

| container | gap with `space-between` | gap with `flex: 1 1 0` | item width |
|---|---|---|---|
| 343 | 18.3px | **16px** | 65.8px |
| 358 | 23.3px | **16px** | 69.5px |
| 1233 | **315px** | **16px** | 288.3px |

315px of untappable void at a wide container, growing without bound. A tab bar
that fills its container should give that width to the touch targets.

**Uncovered bar width is ~80px in both modes** (`32` padding + `48` gaps) — the
designed values, deliberately preserved. What `fill` changes is that this figure
is now **invariant** across viewport width; under `space-between` it ran 87 → 102
→ 977.

**FIGMA DIVERGENCE, deliberate.** Figma models the item at a fixed 62px (rounded
to the 64px ramp step) and has **no fill variant at all** — it seeds the hug case
only. In `fill` the item is no longer 64px wide. Height is unchanged.

**Known, logged, not fixed — `hug` label overflow.** In `hug` the `"Transfer"`
label measures **48.9px** against a 48px item content box (`64 − 16` padding): a
0.9px overflow, at every viewport and in both themes. Visually harmless — nothing
sets `overflow` on the item, so nothing clips — and `fill` resolves it (content
box ≥ 49.75px). Not fixed because changing item padding would move every `hug`
baseline downstream for no visible gain.

> **Update (Gate 92 DS, v2.11.0):** labels no longer wrap at all.
> `.mn-bottom-nav__label` is `white-space: nowrap`, as Figma's label is
> auto-width with truncation off. The "Transfer" overflow above still holds
> (0.45px each side, 1.39px when selected), and so does "Scan QR"'s (1.04px each
> side). Nothing clips.

### `width` on an item (added v2.11.0)

`'fixed'` (default) keeps the 64px item. `'hug'` adds `.mn-bottom-nav__item--hug`
`{ width: auto }`, so the item is its label plus `--brand-scale-200` padding on
each side, with no min or max width, because Figma binds none. Figma's DS
component is FIXED 62. The case study widens one item, "Recipients" in
`1266:14391`, by instance override, so the choice is per item. In a
`barWidth="fill"` bar the modifier is never applied.

| `/transfer` pill, `barWidth="hug"` | measured | Figma |
|---|---|---|
| Recipients, `'hug'`, selected | 79.672 × 64 | 80 × 62 |
| Scan QR, fixed | 64 × 64 | 62 × 62 |
| pill | 191.672 × 64 | 190 × 62 |

### BottomNavigation — variant → token mapping

| Element / state | Token |
|---|---|
| Bar background | `--mapped-surface-page` |
| Bar shadow | `--shadow-medium` (Figma `Dropshadow_medium`) |
| Bar radius | `--brand-scale-800` (32px) |
| Item tap target | `--brand-scale-1300` (64px) — Figma specifies 62px, off the ramp (56/64); rounded to nearest |
| Item, `width: 'hug'` | `width: auto`; padding stays `--brand-scale-200` (8px), so width = label + 16 |
| Item icon/label, default | `--mapped-icon-subtle-default` / `--mapped-text-subtle-default`, `.type-body-caption` |
| Item icon/label, selected | `--mapped-icon-primary-default` / `--mapped-text-primary-default`, `.type-body-caption-semibold` |
| Focus ring | `--mapped-border-primary-default` outline, `--brand-scale-50` width/offset (Tab.css pattern) |
| Home indicator | `--mapped-border-subtlest-default`, radius `--brand-scale-1800` (full pill); 134×5px kept literal (fixed decorative bar) |
| Overlay behind the pill | None — Figma's page-color gradient fade is omitted for this showcase; the wrapper has no background, page bg shows through |

### SideNavigation props

| Prop | Type | Notes |
|---|---|---|
| `isCompact` | `boolean` | Default `false` |
| `items` | `SideNavItem[]` | `{ id, icon, label, isSelected?, sectionTitle? }` — top nav group |
| `utilityItems` | `SideNavItem[]` | Bottom nav group (Settings, Help Center) |
| `profileName` / `profileEmail` / `profileAvatarSrc` | `string` | Profile row; row omitted entirely if `profileName` unset |
| `searchValue` / `onSearchChange` | `string` / `(value: string) => void` | Passed through to `Field` |
| `onSelect` | `(id: string) => void` | |
| `onToggleCompact` | `() => void` | Renders the expand/collapse trigger when provided; omitted → no trigger rendered. Not in the Figma source — see below |
| `className` | `string` | |

### SideNavigation — variant → token mapping

| Element / state | Token |
|---|---|
| Container | `--mapped-surface-page`, `--shadow-subtle` (Figma `Dropshadow_subtle`), padding `--brand-scale-800`/`--brand-scale-400`; width 255px / compact 76px kept literal (fixed container dimension, same precedent as `Toast`'s 624px) |
| Wordmark "Monarch" | `.type-body-lg-medium` (Poppins, standing in for Figma's Satoshi), color `--mapped-icon-primary-default` (matches source, an icon token on text — preserved faithfully) |
| Tab icon/label, default | `--mapped-icon-subtlest-subtlest` / `--mapped-text-subtlest-subtlest`, `.type-body-m` |
| Tab icon/label, selected | `--mapped-icon-primary-default` / `--mapped-text-primary-default` |
| Focus ring | Same pattern as `BottomNavigation` |
| `sectionTitle` header | Border-top `--mapped-border-subtlest-default`, `.type-body-caption-semibold`; bottom padding literal `6px` (Figma `space.075`, off-ramp 4/8 — needs a Figma Variables fix). Not exercised in the source instance; available for future use |
| Profile greeting / email | `.type-header-h6` / `.type-body-caption`, `--mapped-text-default-default` / `--mapped-text-subtle-default` |

### Known Figma inconsistencies

- **62px bottom-nav tap target**: off the `--brand-scale` ramp (56/64). Rounded to `--brand-scale-1300` (64px).
- **`space.075` (6px) section-header padding**: no matching token; kept as a literal with a FAIL-LOUD comment in `SideNavigation.css`.
- **Selected-state icon asset swap**: Figma's codegen exports a distinct SVG asset URL per selected/default icon state (e.g. bottom-nav Home). Treated as a per-instance baked fill-color export rather than a true shape change — implemented as one `Icon`, recolored via `--mapped-icon-*`, consistent with every other selected-state component in this system.
- **Redundant `label1` variant axis**: Figma's `navigation/sidebar/tab` component exposes `isCompact` and `label1` as separate variant properties, but only two combinations exist in the source (`Compact=False,Label=False` and `Compact=True,Label=True`) — the two always move together. Collapsed to a single `isCompact` prop.
- **Divider rendered as an image in Figma**: the horizontal rule above the profile row is exported as a raster/vector image asset rather than a stroke. Implemented with the existing `Divider` component instead.
- **Fixed demo-frame dimensions**: Figma's `Sidebar` frame is 900px tall and the bottom-nav section is 375px wide — both are mockup-viewport artifacts. Built to fill the parent (`height`/`width: 100%`) instead.
- **Logo mark aspect ratio**: the brand mark's native SVG is 24×14 (wide, not square), but `Logo` sizes by height. The `xs` tier is `14px` (off-ramp — 12/16 — but derived directly from the SVG's fixed 24:14 ratio to reproduce Figma's 24px-wide mark, not a guess).
- **Gradient overlay omitted**: Figma's `navbar/mobile/section` wraps the pill in a page-color-to-transparent gradient fade (`from foundations/white` in source). By explicit direction this is left out of `BottomNavigation` for now — no background on `.bottom-nav`, just the pill and home indicator.
- **`Field`'s fixed demo width**: `Field` defaults to `width: 240px` for standalone use. Overridden to `100%` inside the sidebar via a scoped selector (`.side-nav__brand .field:not(.field--compact)`), the same pattern already used in `RangeSlider.css`, so the search box sits flush with the panel edges as Figma shows.

---

## Header

**Figma frame:** `128:17` (Components) — `Header/bg` (`219:2813`), `Header/default` (`178:6142`)
**Parts reference frame:** `128:3341` — confirms `Background` (the swappable image) and `Message` (the light/dark greeting text block) as the two parts making up `Header/bg`. Not standalone Monarch components — built as internal markup inside `Header/`.

Two components: `HeaderBg` (mobile screen header, background-image slot) and `HeaderDefault`
(header used across function-flow screens).

### Nested components

| Instance | Role |
|---|---|
| `Icon` | `notifications` (24px, `l`) in `HeaderBg`; `search` (20px, `m`) in `HeaderBg`'s search field; `arrow_back` (20px, `m`) in `HeaderDefault` |
| `StatusBar` | Rendered at the top of every `HeaderBg` variant (`mode="Dark"`) unless `statusBar="system"` (v2.21.0), which renders none — see its own entry below |
| `Avatar` | Profile photo in `HeaderBg` (`size="m"`, 32px) |
| `Field` | Search box in `HeaderBg` (`default` variant only), stretched to `width: 100%` via the same scoped override used in `Navigation`/`SideNavigation` |
| `Badge` | Notification dot (`type="dot" appearance="important"`) in `HeaderBg` |
| `ProgressStepper` | Reused directly for `HeaderDefault`'s stepper variants — Figma's 7-segment bar is a byte-for-byte match to the already-built component (same sizing, gap, and active/inactive tokens); not reimplemented |
| `Link` | "Action" trailing link in `HeaderDefault` (`appearance="default" size="m"`) |

### HeaderBg props

| Prop | Type | Notes |
|---|---|---|
| `variant` | `'default' \| 'noSearchBar' \| 'compact'` | Default `'default'` |
| `background` | `ReactNode` | **Required** — swappable slot (image, gradient, video, etc.), per source direction |
| `greeting` | `string` | Shown in `default`/`noSearchBar` |
| `title` | `string` | Shown in `compact` |
| `headingTarget` | `'none' \| 'title' \| 'greeting'` | **v2.20.0 (Gate 124).** Default `'none'`, the v2.19.0 markup byte for byte. Names which text renders as the screen's `<h1 tabIndex={-1}>` with its existing classes: `'greeting'` in `default` / `noSearchBar`, `'title'` in `compact`. A target the variant does not render, or an empty text, makes nothing a heading, so at most one heading renders. The heading holds the text only. Focusable by script only (the MVP moves focus there on a route change, R123-2); never in the Tab order |
| `avatarSrc` / `avatarName` | `string` | Passed through to `Avatar` |
| `statusBarTime` | `string` | Default `'09:30'` — passed through to `StatusBar`. Ignored under `statusBar="system"`, which draws no time |
| `statusBar` | `'fake' \| 'system'` | **v2.21.0 (Gate 126).** Default `'fake'`, the v2.20.0 markup byte for byte: the drawn 44px `StatusBar` row. `'system'` renders no `StatusBar`, adds `mn-header-bg--system-status-bar` to the root, and pads the content by the platform's top inset plus `--brand-scale-200`, so the platform draws the real status bar over the header's background (MVP R125-1 … R125-4). Every variant keeps its rows, only higher; the background still fills the header from y=0 |
| `searchValue` / `onSearchChange` | `string` / `(value: string) => void` | `default` variant only |
| `hasNotification` | `boolean` | Default `true` — shows the badge dot |
| `onNotificationsClick` | `() => void` | |
| `onAvatarClick` | `() => void` | **v2.9.0.** Optional. When passed, the avatar renders inside a native `<button type="button">` (`.mn-header-bg__avatar`). Omitted, the avatar markup is v2.8.0's, byte for byte |
| `avatarAriaLabel` | `string` | **v2.9.0.** The button's accessible name. TypeScript requires it whenever `onAvatarClick` is passed and rejects it without one. The consumer supplies the words; the avatar image inside the button is `alt=""` so the name is announced once |
| `className` | `string` | |

### HeaderBg — variant → token mapping

| Element | Token |
|---|---|
| Status bar | Reused `StatusBar` (`mode="Dark"`) — own padding (`--brand-scale-200`/`--brand-scale-400`), not double-padded by `HeaderBg`. Not rendered under `statusBar="system"` |
| Content top padding *(v2.21.0, `statusBar="system"`)* | `calc(env(safe-area-inset-top, 0px) + var(--brand-scale-200))` on `.mn-header-bg--system-status-bar .mn-header-bg__content`: the platform's top inset plus the 8px gap that sat below the drawn row. On the content, not the root, so the background (`inset: 0`) still starts at y=0. `0px` is `env()`'s fallback for a browser that does not define the variable, not a design value; it carries a unit because `calc()` rejects a unitless 0 in a sum (measured: with `0`, the whole declaration is dropped). The first `env()` in the DS's component CSS |
| Background | `ReactNode` slot, `object-fit: cover`, absolutely positioned behind content |
| Compact scrim | `linear-gradient(to top, rgba(0,0,0,0.5), rgba(0,0,0,0))` at 0.8 opacity — a fixed-black legibility scrim over an arbitrary photo, not a design token |
| Greeting / title / notify icon | `--alias-foundations-white` — deliberately static (see inconsistency note below), `.type-header-h6` (greeting) / `.type-body-m-semibold` (compact title) |
| Notification badge | Reused `Badge` |
| Search field | Reused `Field` |
| Content row padding | `0 var(--brand-scale-400)` per row (greeting/title row, search row) — each row owns its own horizontal inset, matching Figma's per-row model (only `StatusBar` has its own vertical padding) |
| Content row height | **`50px` raw literal** (Gate 45-B, v2.2.0) — Figma `390:642` → `390:643` is a FIXED `h-[50px]`. No `--brand-scale-*` step equals 50 (nearest 1100/48, 1200/56) and `get_variable_defs` on `390:639` returns no variable resolving to 50, so it is unbound in Figma too. Flagged FAIL-LOUD in `HeaderBg.css`; see *Fixed row heights* below |
| Content bottom padding | `--brand-scale-250` (10px) on `.header-bg__content` — see inconsistency note below |
| Focus ring | `--mapped-border-primary-default` outline, `--brand-scale-50` (Tab.css pattern) |
| Avatar button, focus *(v2.9.0, undesigned)* | The notify button's ring, declaration for declaration: `--brand-scale-50` solid `--mapped-border-primary-default`, offset `--brand-scale-50`. `border-radius: 50%` so the ring follows the circle |
| Avatar button, hover *(v2.9.0, undesigned)* | `--mapped-surface-overlay-hover` on a `::before` wash over the avatar, inside `@media (hover: hover)` only. This is Tag's `overlay` treatment |
| Avatar button, pressed *(v2.9.0, undesigned)* | `--mapped-surface-overlay-label-pressed` on the same wash, on `:active`. This is Tag's `overlay` treatment, and it is theme-invariant |
| Heading *(v2.20.0, `headingTarget`)* | Same classes and tokens as the span. `margin: 0` on `.mn-header-bg__greeting` / `__title` (removes the `<h1>` user-agent margin; a span's is already 0). `.mn-header-bg__greeting:focus, .mn-header-bg__title:focus { outline: none }`: script focus only, not a control. Chromium otherwise draws its `auto` outline, and matches `:focus-visible` on a script focus even after a pointer press, so the rule is on `:focus`. Pixel-identical to the span; the one computed difference is the browser's own `unicode-bidi: isolate` for `h1`, inert on a block-level box |
| Avatar button, hit area *(v2.9.0)* | `::after` at `inset: calc(-1 * var(--brand-scale-200))`: 32 + 2 × 8 = **48px**, absolutely positioned, so it is out of flow |

### HeaderDefault props

| Prop | Type | Notes |
|---|---|---|
| `title` / `subtitle` | `string` | |
| `titleAs` | `'span' \| 'h1'` | **v2.20.0 (Gate 124).** Default `'span'`, the v2.19.0 markup byte for byte. `'h1'` renders the title as `<h1 tabIndex={-1}>` with its existing classes, holding `title` and `titleAccent` (the subtitle stays a sibling). No heading when both are empty; ignored by the stepper variant. Focusable by script only (MVP R123-2); never in the Tab order. Opt in once per screen: a screen with its own `<h1>`, or a header inside a sheet or dialog, leaves it `'span'` |
| `titleAccent` | `string` | Gate 97 (G65). A second run after `title`, one space between, in `--mapped-text-primary-default`: "Send **Ethereum**". Inside the title span, so the ellipsis covers the whole line. Ignored by the stepper variant |
| `hasSubtitle` | `boolean` | Default `true` |
| `isProgressStepper` | `boolean` | Default `false`. Figma never combines this with `actionLabel` |
| `currentStep` / `totalSteps` | `number` | Passed through to `ProgressStepper` |
| `stepperAriaLabel` | `string` | Also passed through to `ProgressStepper` (as its `ariaLabel`), alongside `currentStep`/`totalSteps`. Omit to use its `Step X of Y` fallback (audit F3). |
| `actionLabel` | `string` | Renders the trailing `Link` when set |
| `onAction` | `() => void` | |
| `onBack` | `() => void` | |
| `className` | `string` | |

### HeaderDefault — variant → token mapping

| Element / state | Token |
|---|---|
| Back icon | `--mapped-icon-default-default` |
| Title | `--mapped-text-default-default` (Accent02 gap — see below), `.type-body-m-semibold` |
| Title accent (Gate 97) | `--mapped-text-primary-default` (Decision 32 = A). Figma's run is a raw, unbound `#627eea` (3.69:1 on white, under 4.5); the token measures 6.42:1 light on white, 8.63:1 dark on black. Colour only; type is the title's |
| Subtitle, no stepper | `--mapped-text-subtlest-subtlest`, `.type-body-caption` (regular) |
| Subtitle, with stepper | Same color, `.type-body-caption-semibold` — Figma genuinely weights this case differently from the no-stepper subtitle; preserved faithfully |
| Stepper | Reused `ProgressStepper` |
| Action | Reused `Link` |
| Focus ring | Same pattern as `HeaderBg` |
| Title as heading *(v2.20.0, `titleAs="h1"`)* | Same classes and tokens as the span. `margin: 0` on `.mn-header-default__title`; `.mn-header-default__title:focus { outline: none }`. As `HeaderBg`'s heading row: script focus only, pixel-identical to the span, `unicode-bidi: isolate` the one computed difference |

### Fixed row heights (Gate 45-B, v2.2.0)

Both of `HeaderBg`'s stacked rows are **fixed-height frames in Figma** and were
**hug-height boxes in the DS**. The component therefore rendered **90px** where
Figma specifies **112px** — 22px short on every screen carrying a header.

Re-derived from source and measured live in the showcase, before and after
(`noSearchBar`, the variant read from Figma):

| band | Figma `390:639`, Type=No search bar | DS before | DS after |
|---|---|---|---|
| status row | `390:641`, y=0, **h=44** (fixed) | 40 — hugged: 8 + 24px line box + 8 | **44** |
| column gap | y=44, **h=8**, bound `Scale/200` | 8 — `--brand-scale-200` ✅ | 8 |
| content row | `390:642`→`390:643`, y=52, **h=50** (fixed) | 32 — hugged its tallest child, the 32px `Avatar` | **50** |
| space below | y=102 → 112, **h=10** | 10 — `--brand-scale-250` ✅ | 10 |
| **total** | **112** | **90** | **112** |

Only the two hugged bands were wrong; the gap and the bottom padding were
already correct. That is not a coincidence — the bottom-padding bullet below
back-solved its 10px from *Figma's* frame height minus *Figma's* row heights, so
it landed on the right number while the rows themselves stayed hugged.

**The avatar's y=9 and the bell's y=13 are centring artifacts, not paddings.**
Figma places `390:644` (32px) at y=9 and `390:645` (24px) at y=13 inside the
50px row; `(50−32)/2 = 9` and `(50−24)/2 = 13`. The existing
`align-items: center` reproduces both for free once the box is fixed —
**verified after the change, measured 9 and 13 in the showcase.** Do not add
padding to reproduce them.

**Both values are raw literals, flagged FAIL-LOUD.** Neither 44 nor 50 exists on
the `--brand-scale` ramp (…40, 48, 56…) and neither is bound to a Figma
variable, so pattern (b) of the token-source gap protocol applies. `calc()`
curve-fitting between neighbouring scale steps is banned and was not used.

The unit suite cannot see this: `vitest.config.ts` sets no `test.css` option, so
no stylesheet is applied in jsdom and a height change is invisible to it. Verify
by artefact instead — after `npm run build:lib`:

```bash
grep -o "\.mn-status-bar{[^}]*}" dist/index.css
```

```bash
grep -o "\.mn-header-bg__row{[^}]*}" dist/index.css
```

which at v2.2.0 print, respectively:

```
.mn-status-bar{display:flex;align-items:center;justify-content:space-between;width:100%;box-sizing:border-box;padding:var(--brand-scale-200) var(--brand-scale-400);height:44px}
.mn-header-bg__row{display:flex;align-items:center;justify-content:space-between;gap:var(--brand-scale-250);padding:0 var(--brand-scale-400);height:50px}
```

**Consumer consequence.** A downstream app that hides `.mn-status-bar` and floors
it with `min-height: env(safe-area-inset-top)` now gets `max(44px, inset)` where
it previously got `max(40px, inset)`, so its standalone header changes only
where the inset is under 44px; the 18px gained on the content row applies
unconditionally. Nothing downstream was changed by this gate.

### Avatar tap hook (Gate 86, v2.9.0)

`onAvatarClick` + `avatarAriaLabel`. These follow the DS's existing naming:
`on<Thing>Click` as in `onNotificationsClick`, and `<thing>AriaLabel` as in
`iconAriaLabel`, `searchAriaLabel` and `moreAriaLabel`. The pair is a
discriminated union: pass both or neither. A `@ts-expect-error` test that `tsc -b` compiles holds that rule.

- **No handler means no change.** The bare `<Avatar>` renders exactly as in
  v2.8.0. The test file pins the `renderToStaticMarkup` sha256 of 22 prop
  combinations, captured from the unedited v2.8.0 component.
- **With a handler,** the only markup difference is the wrapping
  `<button type="button" class="mn-header-bg__avatar" aria-label="…">` and
  `alt=""` on the photo. A test asserts this against the no-handler render.
- **Layout.** The button is a flex box (THE WRAPPER RULE) with no padding, so
  it is exactly the avatar's box. Measured in the showcase: header, row,
  avatar, greeting and notify rects are identical with and without the button.
- **Hit area: 48px**, from an absolutely positioned `::after`. Its right edge
  lands exactly on the greeting's left edge (the group's 8px gap), so it
  overlaps nothing.
- **States: all three undesigned in Figma** (`Header/bg` `219:2813` has a
  `Type` axis only, and the Avatar sets `103:3084` / `103:3094` have `Size`
  only). Each reuses a treatment the DS already ships for that state; see
  the token table above.

### No status row: `statusBar="system"` (Gate 126, v2.21.0)

Figma draws `Header/bg` with its own status row (`390:641`, the 44px band in
the *Fixed row heights* table). On a phone that row is a fake clock: the
platform draws the real status bar. The MVP ruled that no fake status bar is
drawn anywhere in the app (MVP R125-1 … R125-4), and `HeaderBg` had no way to
drop its own. `statusBar="system"` drops it:

- **No `StatusBar` renders.** The root gains
  `mn-header-bg--system-status-bar`. Nothing else in the markup changes; a test
  derives every `'system'` render from its `'fake'` twin by exactly those two
  edits.
- **Top padding = inset + 8px.** The 8px is the column gap that sat between the
  drawn row and the first row (`--brand-scale-200`). So exactly the drawn row's
  44px leaves the header, and the first row sits 8px below the platform's
  status bar.
- **On the content, not the root.** The background and the compact scrim are
  `inset: 0` on the root, so they still fill the header from y=0, under the
  platform's status bar.

Measured in headless Chromium against the built `dist`, 375 and 430 wide, light
and dark, with the top inset set by CDP `Emulation.setSafeAreaInsetsOverride`
(the real `env()`):

| variant | `'fake'` (any inset) | `'system'`, inset 0 | `'system'`, inset 47 |
|---|---|---|---|
| `noSearchBar` | 112, row at 52 | **68**, row at 8 | **115**, row at 55 |
| `compact` | 112, row at 52 | **68**, row at 8 | **115**, row at 55 |
| `default` | 166, row at 52, search at 110 | **122**, row 8, search 66 | **169**, row 55, search 113 |

The background and the scrim measured top 0 and the header's full height in
every case. No `.mn-status-bar` was present under `'system'`.

**Consumer consequence.** A downstream rule on `.mn-status-bar` (the *Fixed row
heights* note above describes one) no longer matches inside a `'system'`
header, because there is no status bar to match. `'fake'` is unchanged.

### Known Figma inconsistencies

- **`--alias-foundations-white` on `HeaderBg` content**: this is the one deliberate non-`--mapped-*` color in the component. The header's foreground sits on an arbitrary user-supplied photo, not an app surface — `--mapped-*-on-color` tokens flip white↔black with the *app's own* theme (confirmed via `--mapped-text-on-color-heading` and `--mapped-icon-primary-on-color`, both of which invert in dark mode), which would make the text/icon vanish against a photo in dark mode. The static primitive is correct here, same reasoning as `Badge`'s `dark` appearance.
- **`Accent02` (`#2d3436`) token-source gap**: `HeaderDefault`'s title color is a raw, unnamed Figma variable with no equivalent anywhere in brand/alias/mapped (nearest is `--mapped-text-default-default` at `#363c43` — a different, if very close, color). Mapped to `--mapped-text-default-default` per approval.
- **`Link` weight mismatch**: Figma's "Action" link renders SemiBold; the built `Link` component's caption class is Regular-only (no weight variant exposed). Used `Link` as-is rather than extending it for one caller.
- **Badge dot radius**: Figma's notification dot in this component uses an 8px corner radius (`border-radius/md`) on a 12px box, not a true circle. Kept the existing `Badge` component's circular dot (`border-radius: 50%`) rather than deviate from its already-established, documented shape.
- **Bottom padding not in the raw codegen**: Figma's `Header/bg` frame has a fixed total height (173px `default`, 112px `noSearchBar`/`compact`) that's taller than its content's natural hug height, leaving real breathing room below the last row — but that margin isn't expressed as an explicit padding class anywhere in the component's own generated code (no `pb-*` on the outer container). Confirmed by back-solving frame height minus `StatusBar` + row heights across all 3 variants, which resolves cleanly to 10px in two of three (the third, `default`, is consistent within rounding of the search field's own box-model). Added as explicit `padding-bottom: --brand-scale-250` on `.header-bg__content`.

---

## StatusBar

**Figma node:** `125:294`

A standalone, reusable fake-OS-chrome status bar (time + signal/wifi/battery icons). Composed into
`HeaderBg` (always `mode="Dark"`, since that header always sits on an image), and usable standalone
wherever a plain-surface header needs one (`mode="Light"`). Since v2.21.0 (Gate 126) `HeaderBg`
renders it only under `statusBar="fake"`, the default; `statusBar="system"` leaves the status bar
to the platform. `StatusBar` itself is unchanged.

### Props

| Prop | Type | Notes |
|---|---|---|
| `mode` | `'Light' \| 'Dark'` | Default `'Light'`. Fixed per-mode OS-chrome styling — **not** tied to the app's own light/dark theme (see below) |
| `time` | `string` | Default `'9:41'` |
| `className` | `string` | |

### Variant → token mapping

| Element | Token |
|---|---|
| Height | **`44px` raw literal** (Gate 45-B, v2.2.0) — fixed `h-[44px]` on Figma instance `390:641`. No `--brand-scale-*` step equals 44 (nearest 1000/40, 1100/48) and no variable resolves to 44. Previously hugged to 40px (8 + 24px line box + 8). See Header's *Fixed row heights* |
| Padding | `--brand-scale-200` / `--brand-scale-400` (8px/16px) |
| Icon gap | `--brand-scale-100` (4px) — Figma specifies 5px, off the ramp (4/8); rounded to the nearer step per approval |
| `mode="Light"` color | `--alias-neutral-800` (static) |
| `mode="Dark"` color | `--alias-foundations-white` (static) |
| Icons | `signal_cellular_alt`, `wifi` (both newly added to `Icon`'s registry, from the same `@material-design-icons/svg/round` package as every other icon), `icon_battery_horizontal` (existing custom icon — already correctly horizontal; Figma's own asset needed a 90°-rotate hack because its source SVG was portrait-oriented, ours doesn't) |

### Known Figma inconsistencies

- **Both modes use static, non-flipping colors** (`--alias-*`, not `--mapped-*`). This mirrors a real OS status-bar API (e.g. iOS's light-content/dark-content style) — the mode is chosen per the surface behind it, not per the app's semantic theme. Flagged per the alias/mapped dark-flip rule, but this is a deliberate exception: unlike an interactive-state color, there is no "theme" for fake OS chrome to track.
- **5px icon gap**: off the `--brand-scale` ramp (4/8px). Rounded to `--brand-scale-100` (4px) per approval.
- **44px height off the ramp** (Gate 45-B, v2.2.0): the bar is a fixed-height frame in Figma, not a hug box, and 44 is neither a `--brand-scale` step nor a bound variable. Emitted as a flagged raw literal per pattern (b); needs a Figma Variables fix to become a token.

---

## Item

**Figma frame:** `136:2764` (Parts) — `Item/list` (`153:1841`), `item/summary` (`237:665`), `list/chart legend` (`242:363` and `261:413`)

Three components covering list rows that appear across the UI in different contexts — `ListItem`,
`SummaryItem`, `ChartLegendItem`. `ChartLegendItem` merges what Figma documents as two separate
instances ("Chart legend item" and "Recent contributions item") of the **same underlying component**
(identical Figma layer name and description: "Use for donut chart legend, drop down function
available") into one component with a `variant` prop, rather than building it twice.

### Nested components

| Instance | Role |
|---|---|
| `Icon` | `receipt_long` (new), `icon_chevron_expand_more`, `question_mark` (new) — all reused, none reimplemented |
| `TrendIndicator` | `ListItem`'s `crypto` trend group, from Phase 5.4. **`ListItem` no longer renders `icon_triangle_up` itself** — `TrendIndicator` owns the glyph, its direction and its colour |
| `IconObject` | Leading badge in `SummaryItem` (`color="slate" size="l"`) and `ChartLegendItem` (`color={iconColor}`, default `"gray"`, `size="xl"`) |

`ListItem`'s leading visual (company logo / `Avatar` photo / crypto mark, depending on `type`) is a
`ReactNode` slot — Figma's specific demo assets (`logo/aeon`, `logo/bitcoin`, a named avatar photo)
are placeholder content per instance, not fixed requirements.

### ListItem — 3 variants via `type`

| Prop | Type | Notes |
|---|---|---|
| `type` | `'default' \| 'profile' \| 'crypto'` | Default `'default'` |
| `leading` | `ReactNode` | Slot — logo/Avatar/crypto mark |
| `title` | `string` | Required |
| `titleInfo` | `string` | Subtitle text |
| `hasTitleInfo` | `boolean` | `profile` only — toggles the subtitle line |
| `amount` | `string` | `default`/`crypto` only |
| `amountInfo` | `string` | `default`: caption under amount. `crypto`: trend caption |
| `hasReceiptIcon` | `boolean` | `default` only |
| `hasChevron` | `boolean` | `profile` only |
| `trendDirection` | `'up' \| 'down' \| 'flat'` | `crypto` only — default `'up'`. Added Phase 5.4; see `TrendIndicator` |
| `miniChart` | `ReactNode` | `crypto` only — sparkline slot |
| `onClick` | `() => void` | Renders as `<button>` when set, else a plain `<div>` |
| `className` | `string` | |

### ListItem — variant → token mapping

| Element | Token |
|---|---|
| Leading | 40px circle, `overflow: hidden` (slot content) |
| Title | `--mapped-text-default-default`, `.type-body-m-semibold` (all types) |
| Subtitle | `--mapped-text-subtle-default`, `.type-body-caption` (default/crypto) or `.type-body-sm` (profile) |
| Amount | `--mapped-text-default-default`, `.type-body-m-semibold` |
| Amount info | `--mapped-text-subtle-default`, `.type-body-caption` |
| Receipt icon | `--mapped-icon-default-default` |
| Trend group (`crypto`) | Composes the real `TrendIndicator` — see its own entry. Rendered **only when `amountInfo` is present**. |
| Chevron (profile) | `--mapped-icon-subtle-default` |
| Focus ring | `--mapped-border-primary-default` outline, `--brand-scale-50` (Tab.css pattern) |

### SummaryItem

| Prop | Type | Notes |
|---|---|---|
| `icon` | `ReactNode` | Default `<Icon name="question_mark" size="m" />` |
| `iconColor` | `IconObjectColor` | Default `'slate'`. **Added v1.3.0** — see the reference-defect note below |
| `iconSize` | `IconObjectSize` | Default `'l'`. **Added v1.3.0** |
| `shape` | `IconObjectShape` | Default `'circle'`. **Added v1.3.0** — was `IconObject`'s implicit default, never exposed |
| `iconAriaLabel` | `string` | Default `undefined`. **Added v1.3.0** — badge stays decorative and unnamed when omitted |
| `amount` | `string` | Required |
| `type` | `string` | Required — label under the amount |
| `className` | `string` | |

Types are imported from `IconObject`'s own barrel, not redeclared locally, so
the ramps cannot drift apart.

**The reference defect, second copy.** `SummaryItem.tsx:22` hard-coded
`<IconObject color="slate" size="l">`, character-identical to
`CardBalance.tsx:19` — logged as **G4** to that component's **G3**, and the
same class as `ChartLegendItem`'s hardcoded `color="gray"` fixed in Phase 5.4.
Demand: Flow 10's `card/monthly budget` needs per-category tints on its
`item/summary` rows.

**No-change proof.** With all four omitted the badge renders
`mn-icon-object--slate mn-icon-object--circle mn-icon-object--l`, background
`rgb(158,170,185)`, **no `role`, no `aria-label`** — exactly the pre-change
output. Note `iconAriaLabel` closes a *usability* gap, not an axe violation:
the badge is a `<div>` with no role, so it was correctly decorative by default
and jest-axe passed both before and after.

| Element | Token |
|---|---|
| Icon badge | Reused `IconObject` (defaults `color="slate" size="l" shape="circle"`, all now overridable) |
| Amount | `--mapped-text-default-default` (Accent02 gap — see below), `.type-body-m-semibold` |
| Type label | `--mapped-text-subtle-default`, `.type-body-caption` |

### ChartLegendItem — both Figma flavors via `variant`

| Prop | Type | Notes |
|---|---|---|
| `variant` | `'legend' \| 'contribution'` | Default `'legend'` |
| `icon` | `ReactNode` | Default `<Icon name="question_mark" size="m" />` |
| `iconColor` | `IconObjectColor` | Default `'gray'`. **Added Phase 5.4** — the badge was hardcoded `color="gray"`, which is why this component could never actually be a chart legend despite its name: it had no way to show which series a row belonged to. Non-breaking |
| `hasIcon` | `boolean` | `contribution` only — `legend` always shows the icon |
| `title` | `string` | Required |
| `subtitle` | `string` | |
| `hasSubtitle` | `boolean` | Default `true` |
| `amount` | `string` | Required |
| `hasChevron` | `boolean` | `legend` only |
| `onClick` | `() => void` | Renders as `<button>` when set |
| `expanded` | `boolean` | `legend` only. **Added v2.5.0 (Gate 66, G37)** — controlled disclosure; `undefined` = not a disclosure |
| `onExpandedChange` | `(next: boolean) => void` | **Added v2.5.0** — receives `!expanded` |
| `controlsId` | `string` | **Added v2.5.0** — rendered as `aria-controls`, disclosure only |
| `className` | `string` | |

| Element / variant | Token |
|---|---|
| Icon badge | Reused `IconObject` (`color={iconColor}` — default `"gray"`, `size="xl"`) |
| Title, `legend` | `--mapped-text-default-default`, `.type-body-m-semibold` |
| Title, `contribution` | `--mapped-text-subtle-default`, `.type-body-m-medium` |
| Subtitle | `--mapped-text-subtle-default`, `.type-body-sm` |
| Amount, `legend` | `--mapped-text-default-default`, `.type-body-m-semibold` |
| Amount, `contribution` | `--mapped-text-default-default`, `.type-body-m-medium` |
| Chevron (`legend` only) | `--mapped-icon-subtle-default` |
| Title, subtitle, amount — `expanded` | `--mapped-text-interactive-default` |
| Focus ring | Same pattern as `ListItem` |

### ChartLegendItem — `expanded` (v2.5.0, Gate 66, G37)

**Source A has no expanded variant.** `list/chart legend` (`242:363`) is a single
component, not a set; its properties are `title`, `titleInfo`, `amount`,
`iconAfter` and a value string. **Source B is therefore the authority:** Flow
10's drilldown (`casestudy_02` `1266:14337`), instance
`I1266:14337;851:12473` (Groceries). Its overrides against the collapsed rows
next to it:

| part | collapsed | expanded (Source B) | built |
|---|---|---|---|
| title + subtitle wrapper (`242:366`) | title `text/default/default`, subtitle `text/subtle/default` | **`text/Interactive/default`** on the wrapper — both lines | `--mapped-text-interactive-default` on both |
| amount (`242:376`) | `text/default/default` | **`text/Interactive/default`** | `--mapped-text-interactive-default` |
| chevron (`242:369`) | `icon_chevron_expand_more`, fill `#6B7786` | **`icon_chevron_expand_less`**, fill raw `black` | glyph swapped; colour **left at `--mapped-icon-subtle-default`** |
| background, padding, row geometry | — | no override | unchanged |

`text/Interactive/default` is a bound variable (`#5e4db2`, `get_variable_defs`)
and maps to the existing `text.Interactive.default` in both mapped JSONs
(light `{Interactive.500}`, dark `{Interactive.400}`). **The chevron is the one
unbound value**: swapping the icon instance dropped its colour override, so it
exports the glyph's raw default fill. Adopting raw black would be a hex no token
carries, so the chevron keeps its collapsed token — flagged, not decided.

The **divider** Figma draws (1px `border/subtlest/default` top and bottom, 16px
vertical padding) sits on a wrapper frame (`856:6141`) *outside* the legend
instance, around the row and its transaction list. It is the MVP's composition,
not the row's, and is not built here — the DS ships no accordion (Gate 59).

Behaviour: `expanded` defined → the row is the same single `<button>` the
`onClick` path already rendered (no nested interactive element), carrying
`aria-expanded` and, when given, `aria-controls`. Activation calls `onClick`
(if any) and then `onExpandedChange(!expanded)`. No internal state. `undefined`
renders byte-identically to v2.4.1 (sha256-asserted for three renders).

Measured, showcase, `getComputedStyle`: expanded title `#5e4db2` on `#ffffff`
**6.6030** light, `#7e71c1` on `#000000` **5.0192** dark.

### Known Figma inconsistencies

- **Same component, two documented instances**: `list/chart legend` (`242:363`, `261:413`) is one Figma component with identical name/description, shown twice with different property combinations. Modeled as one `ChartLegendItem` with a `variant` prop rather than two separate components.
- **`Accent02` (`#2d3436`) token-source gap** (`SummaryItem` amount): same raw, unmapped Figma variable already flagged on `HeaderDefault`. Mapped to `--mapped-text-default-default` per the same approval, not re-asked.
- **Crypto sparkline positioning**: Figma absolutely-positions the mini chart at `left: calc(50%+6px)`, tied to the item's fixed 300px width. Since `ListItem` is fluid-width, `miniChart` is a normal in-flow flex slot between the text and amount instead — same visual result, doesn't break at other widths.
- **Crypto leading-mark radius**: Figma specifies `rounded-[32px]` (not full round) on a 40px box — visually indistinguishable from a true circle since 32px > half the box size. Unified to `--brand-scale-1800` (full round) for consistency with the `default`/`profile` leading marks, same token, cleaner intent.
- **New icons added**: `receipt_long`, `question_mark` — same mechanical addition (already available in `@material-design-icons/svg/round`) as `wifi`/`signal_cellular_alt` earlier. `Icon` also gained an `xs` (12px) size, mapping to `ElementWrapper`'s existing `xs` token — needed for the crypto trend triangle, which Figma specifies at 12px (below the previous smallest `s`=16px).
- **Phase 5.4 — the crypto trend was direction-blind.** `ListItem` hardcoded `<Icon name="icon_triangle_up">` inside a `.mn-list-item__trend` wrapper pinned to `--mapped-icon-success-default`, so a decline rendered as a green rise. Verified in the MVP's live DOM: Bitcoin (+10.2%) and Ethereum (−2.49%) both computed `rgb(56,184,96)`, up. Figma's own `Homepage_Crypto` draws `icon_triangle down` for Ethereum, so the design used a state the component could not express. Replaced by the real `TrendIndicator`; `.mn-list-item__trend` deleted.
- **The label is now status-coloured, which diverges from the base Figma component.** `Item/list` Type=Crypto gives its `Amount info` text `text/subtle/default` (gray), while `Homepage_Crypto` overrides that same node (`…;708:3624;153:1851`) to `text/error/default` for the decline and `text/success/default` for every rise. Adopted the screen's treatment, by decision — the base component's gray default is what the screen is correcting, and a trend whose number is gray is the weaker design.

---

## Transfer Amount

**Figma node:** `191:12003` (`<Transfer amount>`), four variants:
`191:12002` Single×Crypto, `191:12031` Multiple×Crypto, `191:12724`
Single×Currency, `191:13514` Multiple×Currency. Built at Gate 91 (v2.10.0,
G55). Case study: `I1266:14392;1057:11151` ("Your new balance" /
"RM 25,428.59").

### Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `type` | `'currency' \| 'crypto'` | — (required) | Figma `Type` |
| `items` | `{ title: string; amount: string; amountDetails?: string }[]` | — (required) | One row per item. Figma's `Rows` (Single / Multiple, drawn as 4) comes from the count. `title` is the React key, so keep titles unique |

`amountDetails` renders in `crypto` only, and only when given. Figma ties the
details text and the separator to one boolean (`{Amount details}#191:16`).

### Markup

`<dl class="mn-transfer-amount mn-transfer-amount--{type}">`, then one
`<div class="__row">` per item holding `<dt class="__title">` and
`<dd class="__value">`. That is the valid way to group name-value pairs in a
`<dl>`. The `•` separator (U+2022) is `aria-hidden`.

### Token mapping

| part | value | token |
|---|---|---|
| row stack gap | 8px | `--brand-scale-200` (Scale/200) |
| row gap | 4px, **unbound in Figma** | `--brand-scale-100` |
| row alignment | currency: hug, start (MIN). crypto: fill, `space-between` | — |
| row cross-axis | centred | — |
| title | `.type-body-caption` | `--mapped-text-subtle-default` |
| amount | `.type-body-sm-semibold` | `--mapped-text-default-default` |
| details (crypto) | `.type-body-sm-semibold` | `--mapped-text-subtle-default` |
| details → • → amount gap | 2px | `--brand-scale-50` (Scale/50) |
| separator | `.type-body-caption` | `--mapped-text-subtle-default` |
| text wrapping | none (Figma text is auto-width) | `white-space: nowrap` |
| `<dl>` / `<dd>` UA margins | reset to 0 | — |

### Figma defects (`figma-defect`), recorded, not fixed

- **The separator has two foreign bindings.** Fill `Neutral02` (`#6b7280`,
  collection "Color Scheme") and text style `Mcfont/Caption/2` (12/16 Poppins
  Regular) are both REMOTE, from another library. They map to the Monarch
  pair with the same role and metrics: `--mapped-text-subtle-default` and
  `type-body-caption`. Figma should rebind both to Monarch variables.
- **The 4px row gap is unbound** in all four variants. It ships as
  `--brand-scale-100`, the ramp step equal to it. Figma should bind it to
  `Scale/100`.

### Measured (showcase, both themes)

Rows 20px tall. Titles 16px tall, centred (2px offset). Currency rows hug:
"Your new balance RM 25,428.59" = 205.13px. Crypto rows fill their column,
with the amount flush right. Light: title `#6b7786`, amount `#363c43`. Dark:
title `#8695a7`, amount `#cfd5dc`. Separator follows the title in both.

## Card

**Figma frame:** `146:1244` (Components) — `card/Smart insights` (`147:1300`), `card/Action` (`159:1244`), `card/Balance` (`222:219`), `card/data display` (`224:340`), `card/monthly budget` (`237:736`, 2 states), `card/goals` (`253:184`), `card/features and education` (`324:336`, 5 variants)
**Parts reference frame:** `235:845` — confirms the `Img` background slot (`img/goal01`/`img/goal02`) used by `CardGoals` is swappable, not fixed content.
**Reference:** `146:1275` ("Ready-made examples") — showed `CardSmartInsights`' title color, icon, and link label all vary per instance (cyan/black/red across the 3 examples shown), which is why `titleColor` is an open prop rather than a fixed token.

Eight card components (`CardSmartInsightsRow` was added in v2.16.0 — Gate 108). Three of them compose already-built components directly rather than
reimplementing their markup: `CardMonthlyBudget` uses `ProgressRing` (the Figma source for
`ProgressRing`'s own build cites the exact same node, `235:5710`) and `SummaryItem` (×2); `CardGoals`
uses `ProgressBar`; `CardBalance` uses `IconObject`.

### CardSmartInsights

| Prop | Type | Notes |
|---|---|---|
| `icon` | `ReactNode` | Leading icon slot |
| `title` | `string` | Required |
| `titleColor` | `string` | CSS color override — varies per instance in Figma's own examples (default `--mapped-text-default-default`) |
| `description` | `string` | Required |
| `linkLabel` | `string` | Default `'View'` |
| `onLinkClick` | `() => void` | |
| `className` | `string` | |

| Element | Token |
|---|---|
| Container | `--mapped-surface-elevation-default`, `--shadow-subtlest`, radius `--brand-scale-200` |
| Padding | `--brand-scale-200` (8px) — Figma specifies 10px, off-ramp (8/12), rounded per approval |
| Title | `.type-body-m-semibold`, color = `titleColor` prop or `--mapped-text-default-default` |
| Description | `--mapped-text-subtle-default`, `.type-body-caption` |
| Link | `--mapped-text-subtle-default`, `.type-body-sm`, `chevron_right` icon |

### CardSmartInsightsRow

**Added v2.16.0 (Gate 108, R108-3 / R108-4 / R108-5).** **Figma:** `casestudy_02`
detached frames named `card/smart insights`, 343 × 56: App Guide `936:9077`
(white) and Wealth Wisdom `950:9087` (green). A sibling of `CardSmartInsights`,
**not a layout of it**: only the surface and radius are shared, and a `layout`
prop would give `icon`, `description`, `linkLabel = 'View'` and `titleColor` a
different meaning per layout and put a published component's render paths under
pins for no shared markup. `CardSmartInsights` is untouched (two guard cases pin it).

| Prop | Type | Default | Notes |
|---|---|---|---|
| `leading` | `ReactNode` | — | Required. A 40 × 40 slot: `ProgressIcon`, `IconObject` `xl`, or a bare 32 px glyph |
| `title` | `string` | — | Required. One line, ellipsis |
| `caption` | `string` | — | Required. Rendered with a trailing `chevron_right` (`s`, `aria-hidden`) |
| `variant` | `'default' \| 'green'` | `'default'` | `CardFeaturesVariant`'s hue vocabulary |
| `linkLabel` | `string` | — | **Union with `onClick`.** The existing `Link` (`size="m"`, no icons), the **only** control; the chevron is decoration. **Ignored on `green`** (a link is not drawn there) |
| `onLinkClick` | `() => void` | — | Requires `linkLabel` |
| `onClick` | `() => void` | — | Without a link, makes the whole row a `<button>`. Never with `linkLabel` (the union forbids it, so a button never nests a link) |
| `className` | `string` | — | |

| part | `default` | `green` |
|---|---|---|
| fill | `--mapped-surface-elevation-default` | `--brand-green-500` |
| border | `--brand-scale-25`, `--mapped-border-default` | `--brand-scale-25`, bound to `--brand-green-500` (structural: both variants are one height) |
| radius / padding / gap | `--brand-scale-200` / `--brand-scale-200` / `--brand-scale-300` | same |
| leading slot | 40 × 40 (`--brand-scale-1000`), flex-centred (THE WRAPPER RULE) | same; glyph white via `--mapped-icon-primary-on-color` |
| title | `.type-body-sm-semibold`, `--mapped-text-default-default` | `--mapped-text-on-color-heading` |
| caption | `.type-body-caption` (400), `--mapped-text-subtle-default` | **`.type-body-caption-medium` (500)**, `--mapped-text-on-color-heading` |
| chevron | `--mapped-icon-subtle-default`, gap `--brand-scale-50` | `--mapped-icon-primary-on-color` |

**Height is 58, not Figma's 56 (R108-4).** Figma's border is an inside stroke;
the DS draws borders outside the content box (the same cause as `Field` 60 vs 58
and `Button` 30 vs 28), and `green` carries a structural border in its own fill
so both variants are one height. Measured 343 × 58 for both at 375 and in both
themes. **The root width is 100%**: the row fills its container (Figma's 343 is
the screen column).

**F6 / decision 51 — no `IconObject` `success` colour.** Figma fills the green
row's badge with `icon/Success/default`, which is `#38b860` in light (identical to
the card, so invisible) and `#2d934d` in dark, a mapped token against a brand
primitive (the mixed-layer pairing the Component rules warn about). The MVP
passes the bare 32 px glyph into the slot instead; the slot tints it white.

**⚠️ Recorded, not fixed (Ruling A).** White title and caption on `Green/500` is
**2.56:1** (the same pair as `CardFeaturesAndEducation`'s decided gap) and the
chevron the same. The root button's focus ring is the DS's usual
`--mapped-border-primary-default`, 2 px with a 2 px offset, so it sits on the page
surface outside the card, not on the green (unlike G79's Inverse `Button` ring).

### CardAction

| Prop | Type | Notes |
|---|---|---|
| `icon` | `ReactNode` | Required — inside the leading badge |
| `title` / `description` | `string` | Required |
| `onClick` | `() => void` | Renders as `<button>` when set |
| `className` | `string` | |

| Element | Token |
|---|---|
| Container | Border `--mapped-border-subtlest-default`, radius `--brand-scale-200`, padding `--brand-scale-400` (16px, on-ramp) |
| Icon badge | `--mapped-icon-primary-default` bg, `--mapped-text-primary-on-color` icon — built inline (doesn't match any `IconObject` color option; Figma models it as bespoke markup, not a component instance) |
| Title | `--mapped-text-default-default`, `.type-body-m-semibold` |
| Description | `--mapped-text-subtle-default`, `.type-body-caption` |

### CardBalance

| Prop | Type | Notes |
|---|---|---|
| `icon` | `ReactNode` | Inside the reused `IconObject` |
| `iconColor` | `IconObjectColor` | Default `'slate'`. **Added v1.3.0** — closes G3, the Flow 7 STOP-class finding |
| `iconSize` | `IconObjectSize` | Default `'l'`. **Added v1.3.0** |
| `shape` | `IconObjectShape` | Default `'circle'`. **Added v1.3.0** — was `IconObject`'s implicit default, never exposed |
| `iconAriaLabel` | `string` | Default `undefined`. **Added v1.3.0** — badge stays decorative and unnamed when omitted |
| `type` / `name` / `amount` | `string` | Required |
| `onClick` | `() => void` | Renders as `<button>` when set — same precedent as `CardAction` / `CardGoals` / `CardFeaturesAndEducation` |
| `className` | `string` | |
| `sizing` | `'fixed' | 'fill'` | Default `'fixed'`. **Added v1.11.0** — see below |

**`onClick` is additive.** Omitted, the card renders exactly as before: a non-interactive `<div>`, no button semantics, nothing in the tab order, no focus ring. Keyboard activation (`Enter`/`Space`) comes from the native `<button>` element, not a key handler.

The base class carries UA button resets (`border: none`, `margin: 0`, `cursor: default`, `font-family: inherit`, `text-align: left`) that the original `<div>`-only version did not need. Without them the `<button>` render would pick up the UA border and centred text. All five are inert on the `<div>` path — they restate inherited defaults — which is what keeps the omitted-`onClick` render byte-identical. Verified in-browser: the `<button>` and `<div>` renders are computed-style identical across 14 box/type/surface properties in both themes, differing only in `cursor`.

| Element | Token |
|---|---|
| Container | `--mapped-surface-elevation-default`, `--shadow-subtlest`, width 161px (min 128 / max 172). `sizing='fill'` drops width/max-width; **min-width `128px` applies in BOTH modes** |
| Focus ring (`button.mn-card-balance:focus-visible`) | `--brand-scale-50` outline + offset, `--mapped-border-primary-default` |
| Padding | `--brand-scale-250` (10px) — **corrected v1.3.0, see below** |
| Icon | Reused `IconObject` (defaults `color="slate" size="l" shape="circle"`, all now overridable) |
| Type label | `--mapped-text-subtle-default`, `.type-body-caption` |
| Name | `--mapped-text-primary-default` (blue), `.type-body-caption-semibold` |
| Amount | `--mapped-text-default-default`, `.type-body-m-semibold` |

### Padding corrected 8px → 10px (v1.3.0) — a bug fix, not a redesign

⚠️ **The previous comment claiming no token matched 10px was WRONG WHEN
WRITTEN, not merely stale.** It read *"Figma specifies 10px, off the
brand-scale ramp (8/12) — rounded to the nearer step per approval"*, and the
8px existed **only** because of that claim.

`--brand-scale-250` **is** 10px. It was in `globals.css` and in
`design-tokens/Brand/Value.json` (`Scale.250 = 10`) the whole time; **line 40
of this same file already used it** for the header gap, and `Field.css:12`
uses it for padding. The file contradicted itself four lines apart. The
justification is disproved, so the value was a bug — corrected to Figma's
10px rather than preserved as a design decision.

**This is the one v1.3.0 change that deliberately alters rendered output**, so
it carries a before/after rather than a no-change proof. Measured on the real
component in both themes:

| | before | after | delta |
|---|---|---|---|
| padding | `8px` | **`10px`** | +2 |
| card height | 80 | **84** | +4 (2 top + 2 bottom) |
| card width | 161 | 161 | **0** — fixed width, `border-box` |
| badge offset | 8, 8 | 10, 10 | +2, +2 |
| text offset x | 50 | 52 | +2 |
| amount offset | 8, 48 | 10, 50 | +2, +2 |
| badge size · header gap · radius | 32×32 · 10px · 512px | unchanged | — |

**Every movement equals the padding delta exactly; nothing shifted beyond the
padding box**, and both themes are identical.

⚠️ **A third instance exists, verified but deliberately NOT changed here.**
This entry previously cited *"the same 10px→8px rounding as
`CardSmartInsights`"*. Checked: `CardSmartInsights.css:8-10` carries the
**identical** comment (*"Figma specifies 10px, off the brand-scale ramp
(8/12)"*) and the identical `padding: var(--brand-scale-200)`. Same disproved
reasoning, same bug. Out of scope for the v1.3.0 prop batch because correcting
it is a visual change on a component that batch never opened — **it needs its
own approval, exactly as this one did.** Logged here so it is fixed
deliberately rather than inherited silently.

### `sizing` (added v1.11.0, Gate 32)

`'fixed'` is today's behaviour: `width: 161px` inside the 128-172px Figma range,
unchanged. `'fill'` drops `width` and `max-width` so the container decides. The
modifier is declared **after** the base rule on purpose — both selectors are
single-class, so source order is what lets it win. The only other rule matching
the root is `button.mn-card-balance` (0,1,1), which sets `cursor` alone and
touches no width property, so the `<button>` render fills too (tested).

**Why it exists.** The MVP's `/finance` screen lays balance cards out in a
two-column grid whose tracks are wider than the card's 172px ceiling, so every
card stopped short and left dead space. No consumer CSS can widen a component
past its own `max-width` without overriding DS rules from the app, which the
project's rule 3 forbids — so the fix had to land here. Same shape, and the same
prop name, as `CardFeaturesAndEducation.sizing` (v1.5.0).

**`min-width: 128px` is inherited from the base rule and deliberately not
reset**, so the Figma floor holds in both modes — matching the precedent's
treatment of its own 90px floor.

**`flex: 1 1 0` is load-bearing in a flex parent and inert in a grid one.**
Grid items ignore flex properties, so the same declaration serves the
two-column grid this prop was added for and a plain flex row. Browser-measured
against detached probes, 600px flex row:

| parent | `fixed` | `fill` | `fill` without the `flex` declaration |
|---|---|---|---|
| flex, 600px | 161px | **292px** | **128px** — floored at `min-width` |
| grid, 398px / 2 tracks + 16px gap (track 191px) | 161px | **191px** | n/a — flex is inert in grid |

Without `flex`, `fill` in a flex row is **narrower** than `fixed` — the opposite
of filling — while still passing a naive "differs from default" check. Identical
finding to `CardFeaturesAndEducation`; recorded again because the measurement was
re-run here rather than carried.

**The default is inert, proven at byte level.** The rendered `innerHTML` of three
default renders (plain, `onClick`, and one passing every badge prop plus
`className`) was captured before the change and again after: **2189 bytes,
identical MD5** (`cc8be5e0…`). `sizing="fixed"` and omitting the prop produce
identical markup, asserted in the test suite rather than only measured.

**Measured difference**, showcase demo, 440px grid / two 212px tracks, identical
in both themes:

| | `fixed` | `fill` |
|---|---|---|
| computed `max-width` | `172px` | **`none`** |
| computed `min-width` | `128px` | `128px` |
| `flex-grow` / `flex-basis` | `0` / `auto` | **`1` / `0px`** |
| rendered width in a 212px track | 161px (**51px dead space**) | **212px** (exact fit) |

**Pixels are the wrong primary instrument for this prop, declarations are the
right one** — the precedent's 375px coincidence made `fill` and `fixed` measure
byte-identical and look inert. The showcase renders this at 440px for exactly
that reason: any track at or under 172px demonstrates nothing.

### CardDataDisplay

| Prop | Type | Notes |
|---|---|---|
| `info` | `string` | Required |
| `content` / `content2` | `string` | `content2` optional — second value line. Supported in both orientations; Figma's horizontal row draws only one value, so in `horizontal` a `content2` is a third item in the same wrapping row |
| `orientation` | `'vertical' \| 'horizontal'` | Default `'vertical'`. **Added v2.7.0 (Gate 73, G5)** — `horizontal` is Figma's detached wide row, `casestudy_02` `886:7320` (311×56) |
| `sizing` | `'fixed' \| 'fill'` | Default `'fixed'`. **Added v2.7.0 (Gate 73, G5)** — the `CardBalance` shape |
| `className` | `string` | |

| Element | Token |
|---|---|
| Container | `--mapped-surface-subtlest-default`, padding `--brand-scale-400` (16px, on-ramp), width 164px (min 128 / max 300) |
| Info | `--mapped-text-subtle-default`, `.type-body-caption-semibold` (Figma's outer wrapper applies semibold to every line, including the label — preserved faithfully rather than "correcting" it to regular) |
| Content | `--mapped-text-default-default`, `.type-body-m-semibold` |
| Container, `horizontal` | Same fill, padding and radius; a wrapping row, `justify-content: space-between`, centred, row gap `--brand-scale-200` (8px) |
| Info, `horizontal` | `--mapped-text-subtle-default`, **`.type-body-m-semibold`** (Figma draws the label at the value's size); grows (`flex: 1 0 0`) and may wrap. Figma's raw `min-width: 100px` is NOT applied (off-ramp; dropped, accepted by the review thread) |
| Container, `sizing="fill"` | `width: auto`, `max-width: none`, `flex: 1 1 0`; the 128px floor is kept. Two fill cards + 16px gap in 343 = 163.5 each (measured) |

### CardMonthlyBudget

| Prop | Type | Notes |
|---|---|---|
| `state` | `'default' \| 'addNew'` | Default `'default'` |
| `title` | `string` | Default `'Monthly Budget'`. **Added v2.5.0 (Gate 66, G35)** — also feeds the Details button's accessible name |
| `period` | `string` | `default` only |
| `onDetailsClick` | `() => void` | Button's accessible name is `"Details for {title}"` (v2.5.0, G38) |
| `sizing` | `'fixed' \| 'fill'` | Default `'fixed'`. **Added v2.5.0 (Gate 66, G36)** — the `CardBalance` shape |
| `percentage` | `number` | Drives `ProgressRing` |
| `amountLeft` / `totalAmount` / `availableAmount` / `spentAmount` | `string` | `default` only |
| `onAddNew` | `() => void` | `addNew` only |
| `className` | `string` | |

| Element | Token |
|---|---|
| Container (`default`) | `--mapped-surface-elevation-default`, `--shadow-subtlest`; padding `16px` top/sides, `20px` bottom (real Figma value, asymmetric — not a typo); width `343px` (fixed Figma component width, same precedent as `Toast`'s `624px`) |
| Container (`addNew`) | Dashed border `--mapped-border-subtle-default`, no fill |
| Ring | Reused `ProgressRing` (`size="m"`) — zero new markup |
| Available / Spent rows | Reused `SummaryItem` ×2 — icons `icon_wallet` / `icon_track_spending` (substituted for Figma's `icon_Spend`, which doesn't exist in our registry or any obvious Material equivalent) |
| Header title / dot / period | `--mapped-text-default-default` / `--mapped-text-subtle-default` / `--mapped-text-subtle-default` |
| Details link | `--mapped-text-primary-default` |
| Add-new icon button | `--mapped-icon-subtle-default` bg, `--mapped-text-primary-on-color` icon |

### CardMonthlyBudget — `title`, `sizing`, Details name (v2.5.0, Gate 66)

**`title` (G35).** In the DS component (`237:690`) the title is plain text, not
a component property — only `period` and `state` are. Figma's Flow 10 overrides
the text ("Entertainment", `casestudy_02` `I1266:14334;844:6330`) and nothing
else: both sources bind the title to `body/caption-semibold` +
`text/default/default`. The prop renders into the same span, so the style and
colour cannot move with the text. *(Source disagreement worth knowing: the MCP
code dump for that instance still prints "Monthly Budget" and "RM 0.00"; its
rendered screenshot reads "Entertainment" and "RM 350". The dump omits some text
overrides — trust the render.)*

**Long titles.** Figma sets the header `whitespace-nowrap` and draws no
truncation, so none was invented. Measured at 343px with a 30-character title
("Weekend Entertainment & Travel"): the title and the period each wrap to two
lines, the header grows 16 → 32px and the card 208 → 224px, nothing overflows
horizontally, and Details stays on one line at the right edge. That wrapping is
pre-existing behaviour, not new in this gate.

**`sizing` (G36).** Copied from `CardBalance` — `.mn-card-monthly-budget--fill`
declared after the base rule: `width: auto`, `max-width: none` (inert — the base
sets no cap — kept for parity), `flex: 1 1 0`. There is no `min-width` to
retain. Measured in the showcase's 440px flex row: fixed `343px`,
`flex-grow 0 / basis auto`; fill **440px**, `flex-grow 1 / basis 0px`.

**Details accessible name (G38).** Visible text stays "Details"; the name is
`aria-label="Details for {title}"`, which starts with the visible label
(WCAG 2.5.3). `aria-label` because the DS has **no visually-hidden utility**
(grep for `sr-only` / `visually-hidden` over `src/`: zero), and this gate adds
no global class. This is the one markup change on the default path: the default
render now carries `aria-label="Details for Monthly Budget"`. Removing that one
attribute, the default renders hash-identical to v2.4.1 (tested) — it changes an
accessible name, not a pixel.

### CardGoals

| Prop | Type | Notes |
|---|---|---|
| `image` | `ReactNode` | Full-bleed banner slot — swappable per the Parts frame |
| `title` | `string` | Required |
| `percentage` / `current` / `total` | `number` / `string` | Drives the reused `ProgressBar` |
| `onClick` | `() => void` | Renders as `<button>` when set |
| `className` | `string` | |

| Element | Token |
|---|---|
| Container | `--mapped-surface-elevation-default`, `--shadow-subtlest`, radius `--brand-scale-200`, `overflow: hidden` (clips the image to the card's rounded corners); width `200px` (fixed Figma component width) |
| Image banner | Height `68px` (fixed Figma value, spans the container's full width) |
| Title | `--mapped-text-default-default`, `.type-body-m-medium` |
| Progress | Reused `ProgressBar` |

### CardFeaturesAndEducation

| Prop | Type | Notes |
|---|---|---|
| `variant` | `'blue' \| 'orange' \| 'green' \| 'purple' \| 'outline'` | Default `'blue'` — collapses Figma's `appearance`×`color` properties, which only ever appear in these 5 valid combos |
| `icon` | `ReactNode` | Required |
| `title` | `string` | Required |
| `onClick` | `() => void` | Renders as `<button>` when set |
| `className` | `string` | |
| `sizing` | `'fixed' \| 'fill'` | Default `'fixed'`. **Added v1.5.0** — see below |
| `kicker` | `string` | **Added v2.16.0 (Gate 108, R108-7).** A line above the title, on every variant — see "`kicker` and `accent`" |
| `accent` | `'cyan' \| 'orange' \| 'red'` | **Added v2.16.0.** `outline` only; ignored on every other variant. Colours the kicker AND the glyph |

| Element / variant | Token |
|---|---|
| Container (all variants) | Width `109px` (min `90px`, max `109px` — fixed Figma component sizing). `sizing='fill'` drops width/max-width; **min-width `90px` applies in BOTH modes** |
| `blue`/`orange`/`green`/`purple` bg | `--brand-blue-500` / `--brand-orange-500` / `--brand-green-500` / `--brand-purple-500` (Phase 5.4). **NOT the same level as `IconObject`, which stays on `-400`** — see "Deliberate divergence" below |
| Fill icon/title | `--mapped-icon-primary-on-color` / `--mapped-text-on-color-heading` |
| `outline` | Border `--mapped-border-default`, explicit `120px` height (taller than fill variants — real Figma value) |
| Outline icon/title | `--mapped-icon-default-default` / `--mapped-text-default-default` |

### `kicker` and `accent` (added v2.16.0, Gate 108, R108-7)

**Figma:** `casestudy_02` outline instances `956:8623`, `956:8672`, `956:8678`.
Each title is one text node with styled runs, all `body/caption-medium`,
centred: a coloured kicker, then the title in `text/default/default`. **The glyph
is recoloured too**, to the −400 of the same hue.

| `accent` | kicker | glyph |
|---|---|---|
| `cyan` | `--brand-cyan-600` | `--brand-cyan-400` |
| `orange` | `--brand-orange-500` | `--brand-orange-400` |
| `red` | `--brand-red-500` | `--brand-red-400` |

**The steps are mixed by hue** (cyan 600, orange 500, red 500) and two of the
three hues (cyan, red) are not `CardFeaturesVariant` values, which is why this is
a closed `accent` union rather than a `kickerColor` string (it admits no hex) or
two colour props (Figma always draws both together).

- **Markup.** `<span class="mn-card-features__kicker">{kicker}</span>{' '}` inside the
  existing title span, so the accessible name reads "Daily wisdom Inflation?"
  (the Gate 97 `{' '}` technique); the kicker span is `display: block`. With
  `kicker` absent (or empty) the title span is byte-identical to v2.15.0.
- **Every variant renders the kicker**, so it is never silently dropped. It
  declares no colour of its own: on the fills it takes the title's on-color
  heading; on an un-accented outline the title's default text.
- **`accent` adds `mn-card-features--accent-<hue>` on `outline` only.** On any other
  variant it is ignored (the markup equals the un-accented markup; tested). The
  glyph rule carries three classes so it beats the outline's own two-class icon rule.
- The "+100XP" third run (`text/subtle/default`) was removed in the design (47 = A)
  and is not built.

**G81 — recorded, not fixed (Ruling A, Figma's values).** In light, on the white
page: kicker cyan-600 **3.70:1**, orange-500 **2.34:1**, red-500 **3.64:1** (12 px
text, bar 4.5), and the −400 glyphs **2.03 / 1.99 / 2.86:1** (bar 3.0). Dark is
clear (5.68–8.98 for the kickers).

### Outline alignment — top (decision 52, Gate 108)

Source A `card/features and education` `324:372` draws `h-120`, `flex-col`,
`items-center`, gap 4, padding 8 and **no `justify-content`**: the content is
top-aligned. The DS base rule centres (`justify-content: center`), which put the
outline's content lower than Figma. **`.mn-card-features--outline` now sets
`justify-content: flex-start`**: one rule, this variant only, no markup change.
This is a recorded exception to "no default render change" (the R104-5 shape);
the MVP renders no `outline` tile (0 uses of `variant="outline"`). Measured
(headless Chromium, both themes): the outline tile's content moves **up 17 px**
with a one-line title and **1 px** with a three-line title; x, width and height
of every element are unchanged, and every other variant's computed style and
rects are identical.

### `sizing` (added v1.5.0)

`'fixed'` is today's behaviour: the 109px Figma cap, unchanged.

`'fill'` drops `width` and `max-width` so the parent's flex track decides.
`min-width: 90px` is inherited from the base rule and deliberately **not** reset,
so the Figma floor holds in both modes. The modifier is declared **after** the
base rule on purpose — both selectors are single-class, so source order is what
lets it win.

**`flex: 1 1 0` is load-bearing and goes beyond "drop the cap".** Dropping
width/max-width alone leaves the default `flex: 0 1 auto`, which sizes the tile to
its content and then floors it at `min-width`. Measured, 3-tile row:

| container | `fixed` | `fill` | `fill` without `flex` |
|---|---|---|---|
| 343 | 109px, span 343 | 109px, span 343 | 90px, span 286 |
| 358 | 109px, span **343** | **114px, span 358** | 90px, span 286 |
| 1233 | 109px, span **343** | **405.7px, span 1233** | 90px, span 286 |

Without `flex`, `fill` is **narrower** than `fixed` — the opposite of filling —
while still passing a naive "differs from default" check.

**⚠️ THE 375px COINCIDENCE.** At a 343px container three tiles fill exactly:
`3 × 109 + 2 × 8 = 343 = 375 − 32`. So at a 375px viewport `fill` and `fixed`
measure **byte-identical**, and any verification done only at 375 will conclude
the prop does nothing. It is not inert — the declarations differ
(`max-width: none` vs `109px`, `flex-grow: 1` vs `0`, `flex-basis: 0px` vs
`auto`). Verify at 390 or wider. The showcase renders this at 480px for exactly
this reason.

### Known Figma inconsistencies

- **`CardSmartInsights.titleColor` is an open prop, not a fixed token**: confirmed via the `146:1275` reference frame, where the same component shows cyan, default(black), and error(red) titles across 3 different instances. No single token captures this — it's a per-instance category color the caller supplies.
- **10px padding** (`CardSmartInsights`, `CardBalance`): off the `--brand-scale` ramp (8/12). Rounded to `--brand-scale-200` (8px) per approval.
- **`icon_Spend` substitution**: Figma's `card/monthly budget` "Spent" row uses an icon (`icon_Spend`) not present in our registry and with no obvious Material equivalent. Substituted `icon_track_spending` per approval.
- **Asymmetric card padding** (`CardMonthlyBudget`, `default` state): `16px` top/sides, `20px` bottom. Confirmed real (not a copy-paste error) from Figma's own generated code.
- **`card/action`'s icon badge doesn't match any `IconObject` color**: Figma models it as bespoke inline markup (`--mapped-icon-primary-default` bg), not an `IconObject` instance — built inline rather than force-fitting the existing component's swatch palette.
- **`CardFeaturesAndEducation`'s `outline` variant is 120px tall**, taller than the ~108-120px fill variants (which size to content). Both are real, independently-specified Figma heights. <!-- charts-anchor -->
- **`CardFeaturesAndEducation` moved `-400` → `-500` (Phase 5.4).** Synced to Figma, which now binds `Blue/500` `#046eff`, `Orange/500` `#ff8a47`, `Green/500` `#38b860`, `Purple/500` `#5e4db2` — read per-variant from `324:335` / `324:344` / `324:351` / `324:358`. The `outline` variant (`324:372`) carries no brand colour and is unchanged. Backgrounds only; the icon and title tokens did not change.
- **Icon slot corrected to the icon tier.** Was `--mapped-text-primary-on-color`, now `--mapped-icon-primary-on-color`, matching Figma's `icon/primary/on-color` binding. Both resolve `#ffffff` in both themes — verified before and after, computed value unchanged. A tier correction, not a visual one.

### ⚠️ RECORDED ACCESSIBILITY GAP — decided, not open

**White titles on the filled variants do not meet WCAG AA at `-500`.** Measured
from rendered token values, identical in both themes (`--brand-*` never
dark-flips):

| Variant | White title on `-500` | vs 4.5:1 (text) | vs 3:1 (non-text) |
|---|---|---|---|
| `blue` | **4.49** | ✗ (by 0.01) | ✅ |
| `orange` | **2.34** | ✗ | ✗ |
| `green` | **2.56** | ✗ | ✗ |
| `purple` | **6.60** | ✅ | ✅ |

The title is `.type-body-caption-medium` (12px), so 4.5:1 applies — not the
large-text allowance. Orange and green fall below even the non-text bar.

**DECISION (Teku, Phase 5.4): ship `-500` regardless.** The full ramp was walked
first — `400`/`500`/`600`/`700`/`800` for all twelve hues — and per-hue darker
steps (blue 600, orange 700, green 700, purple 500) were costed and **declined**,
on the grounds that darkening further costs the hues their brand identity. Dark
text on orange and green was offered and also declined. Figma is the source and
Figma specifies `-500`.

**This is therefore a known, accepted gap, not an oversight.** No substitute
token, no `token-exempt` marker, and no CSS workaround was introduced — the
component uses exactly what Figma binds.

**Re-confirmed and re-declined in v1.7.0 Part 2.** Part 1 made the mapped hue
surfaces theme-invariant and AA against on-color white, which makes rebinding
these four backgrounds to the mapped layer look like a new, purely-architectural
fix. It is not. `--mapped-surface-primary-default` is `#0358cc` (blue 600),
`-warning-default` is `#99532b` (orange 700), `-success-default` is `#226e3a`
(green 700), `-interactive-default` is `#5e4db2` (purple 500) — **the exact four
steps declined above**, reached by a different route. The rebind was written in
Part 2, measured (4.49→6.42, 2.34→5.79, 2.56→6.25, 6.60→6.60), then **reverted
on finding this entry**, because shipping it would have overridden a recorded
decision under cover of a layer correction. Purple is a no-op either way. The
falsified 4.5:1 reading in `CardFeaturesAndEducation.css`'s comment was corrected
in place instead, with a pointer here.

**Associated with the status-token contrast finding** recorded under
`TrendIndicator` (`--mapped-text-success-default` 2.56:1 light,
`--mapped-text-error-default` 3.64:1 light / 3.93:1 dark). Same class of finding
— a semantic colour that cannot carry white or coloured text at AA — and the
same shape of decision. Both are token-layer items awaiting a Figma-side change,
and neither is fixable in component CSS.

### Deliberate divergence — `CardFeaturesAndEducation` vs `IconObject`

**These two components hold DIFFERENT values for the same colour name. That is
intended.**

| Colour | `CardFeaturesAndEducation` | `IconObject` |
|---|---|---|
| blue | `--brand-blue-500` `#046eff` | `--brand-blue-400` `#368bff` |
| orange | `--brand-orange-500` `#ff8a47` | `--brand-orange-400` `#ffa16c` |
| green | `--brand-green-500` `#38b860` | `--brand-green-400` `#60c680` |
| purple | `--brand-purple-500` `#5e4db2` | `--brand-purple-400` `#7e71c1` |

They diverge because **they carry different accessibility bars**: a card title is
**text** (4.5:1), an `IconObject` glyph is **non-text** (3:1). The two were
therefore resolved separately rather than kept in lockstep — the card synced to
Figma's `-500`, `IconObject` deliberately left on `-400` pending its own decision.

Before Phase 5.4 they did match, and the previous wording of this entry said so.
Anyone reading either entry alone would reasonably assume they still do. **They do
not.** Verified after the change: card blue `rgb(4,110,255)`, `IconObject` blue
`rgb(54,139,255)`, in both themes.

---

## Charts — Donut Chart · Line Chart

**Figma source: NONE for either. See the callout.**

> ### ⚠️ DESIGNED ADDITIONS, not faithful builds
>
> **Every Figma source for these three shapes is FLATTENED OUTPUT.** The
> rendering below is authored, not transcribed.
>
> | Gap | Node | What Figma actually contains |
> |---|---|---|
> | **G1** budget pie | `0:379` in `1266:14337` | 1 `ellipse` + 6 `boolean-operation` subtracts + a `vector` hole. In the code export **every segment is an `<img>`** — no fills recoverable |
> | **G1** Assistant03 donut | `0:206`, 100×100 | 7 segments, visually confirmed. No inner radius recoverable |
> | **G3** trend chart | `Frame 296` (`0:242`) | `Vector 1` (area) + `Vector 2` (line), **both flattened `<img>`**; gridlines and marker are divs |
> | **C1** sparkline | `153:1943` | ONE `<vector>` named "Rectangle 5", 80×38, **shared byte-identically by all three crypto rows** |
>
> **What WAS sourced:** the donut's inner radius (`129.695` hole on a 200 outer
> → `0.648`), the per-category hue assignment (read from the *legend* rows, not
> the chart), the extent behaviour, and the chrome colours. **Everything else —
> curve, point count, series values, segment order, stroke width — is authored.**

### Why two components and not one or three

A donut and a line chart share no math, no data shape and no accessibility
model; merging them would be a god-component. G3 and C1 *do* share all three —
a sparkline is the trend chart with chrome switched off — so they are one
component, not two copies of one implementation.

They share **internal** helpers only. No shared public API and no shared data
shape, deliberately.

### DonutChart

| Prop | Type | Default | Notes |
|---|---|---|---|
| `segments` | `DonutSegment[]` | — | `{ id, label, value, color }` |
| `innerRadius` | `number` | `0.648` | Fraction of outer radius. `0` renders a pie |
| `centreLabel` / `centreCaption` | `string` | — | |
| `summary` | `string` | — | **Omitted → the chart is `aria-hidden`** |

**`value` is the RAW amount, never a percentage.** Shares are derived from
`sum(values)` inside the component — Figma's own budget percentages sum to
100.01%, and a component that accepted percentages would reproduce that.

**No default palette.** Every segment states its own hue, typed `ChartHue =
Exclude<IconObjectColor, 'ai'>`. Shipping a default sequence would mean
inventing a categorical scale the design system does not have. `'ai'` is
excluded by type rather than by documentation, so passing it is a compile error
instead of a segment that renders unpainted.

**Wedges paint at `/500`; the legend's `IconObject` badges stay at `/400`
(v2.6.0, Gate 70).** Figma draws them one step apart. Teku ruled on
25 Sept 2026 that the code follows Figma, so `.mn-donut__segment--<hue>` binds
`--brand-<hue>-500`. The two steps are meant to differ: do not bring them back
into agreement.

**The single-segment ring always keeps its hole (v2.6.0, Gate 70, the MVP's
G42).** A 360° wedge can't be drawn as an arc, so one segment renders as a
stroked `<circle>`. `.mn-donut__segment { fill: currentColor }` used to fill that
circle too: a CSS rule outranks the SVG `fill="none"` attribute, so the hole
vanished. The circle now also carries `.mn-donut__segment--ring { fill: none }`.
It is declared after the base rule and has equal specificity, so source order
wins, and wedges never carry it. Measured in the showcase in both themes: the
computed fill is `none`, the stroke is `#046eff` (blue-500), the hole radius is
64.8px in a 200px chart, and the farthest corner of the centre text is 46.39px
from the centre. The element under the centre point is the `<svg>`, not the
circle. The centre therefore sits on the page background, white in light and
black in dark.

### LineChart

| Prop | Type | Default | Notes |
|---|---|---|---|
| `points` | `number[]` | — | Ordered values |
| `color` | `ChartHue \| 'onColor'` | `'blue'` | Line `-400`, area `-100` |
| `domain` | `number` | `points.length` | Total x slots — see extent below |
| `xLabels` | `string[]` | — | With `showAxis` |
| `marker` | `{ index, label? }` | — | |
| `showArea` / `showGridlines` / `showAxis` | `boolean` | `true` / `false` / `false` | **All chrome off = the sparkline** |
| `chromeTone` | `'default' \| 'onColor'` | `'default'` | See below |
| `summary` | `string` | — | Omitted → `aria-hidden` |

**`chromeTone` is an API decision, not a Figma variant.** The only source that
exists draws this chart on a coloured card, but the component also serves a
sparkline in a list row on the page surface. Hardcoding either host assumption
into a primitive is the thing to avoid, so the host declares it.

| | `default` | `onColor` |
|---|---|---|
| Axis labels | `--mapped-text-subtle-default` | `--mapped-text-on-color-caption` |
| Gridlines / marker rule | `--mapped-border-subtle-default` | `--mapped-border-on-color` |
| Callout | `--mapped-text-default-default` | `--mapped-text-on-color-heading` |
| Marker fill | `--mapped-surface-page` | `--mapped-text-on-color-heading` |

### Data vs chrome — two colour systems, deliberately

**Series colours are brand primitives and are byte-identical in both themes.**
Verified, not assumed: all twelve segment fills, line strokes and area fills
measured identical across light and dark. A category's identity must not change
with the theme, or the chart and its legend would disagree about which colour
means "Groceries".

**Chrome is interface and uses the mapped tier**, so it dark-flips.

**The area fill is the same hue at `-100`, not the line colour at reduced
opacity.** That is the whole point: opacity has no backing token, so the
conventional translucent-area recipe would have needed a `color-mix` approval. A
real step on the same ramp reaches the same place with a token that exists.

### Extent — the data may stop before the axis does

`domain` defaults to `points.length` ("data fills the width"). Flow 7 needs
otherwise, and the source is unambiguous:

| Node | Position |
|---|---|
| Gridlines | `left-0 … w-[343px]` — **full width** |
| Area + line | `left-0 w-[176px]` |
| Marker | centre **x=176** · vertical rule `left-[177px]` · callout `left-[182px]` |
| Axis labels | `01` at 16 · **`15` at 170** (centre 176) · `31` at 314 |

The data ends exactly at the `15` tick while the axis spans the month — month-to-
date, deliberate. A truncated export would not place the marker and callout at
the cut.

> **CORRECTION to the flow inventory (F7 A10).** The inventory flagged `Line 7` /
> `Line 8` as suspicious at *"x=343 with width 343"*. Design context shows
> `left-0 w-[343px]` — **correct full-width gridlines**. That was a
> metadata-reading artifact, not a defect. **Flow 7 must not inherit it as a
> known problem.**

### Sizing

Both are **size-agnostic**: the SVG fills its parent and the parent owns the box.
Every size the sources use (201×200, 100×100, 343×157, 80×40) is off the
`--brand-scale` ramp, so a `size` prop would need tokens the library does not
have. This deliberately differs from `ProgressRing`, which hardcodes per-size px.

`LineChart` renders **only the series as SVG; all chrome is positioned HTML**.
The plot stretches with `preserveAspectRatio="none"`, which would distort a
stroked gridline or a circular marker. Verified at 600×200, 100×200 and 343×157:
`vector-effect: non-scaling-stroke` holds and the marker stays exactly square
(13.2 × 13.2 at every box). This also mirrors the source, where Figma's own
gridlines and marker are divs.

### Accessibility

Both default to **`aria-hidden`** and become `role="img"` only when given a
`summary`.

- **Donut:** the paired `ChartLegendItem` rows already state every label, share
  and amount as real text. The legend is the accessible artifact; a composed
  seven-segment label would announce the same data again, worse.
- **Sparkline in `ListItem`:** passes no summary on purpose — the row already
  announces the move via `TrendIndicator`. Labelling it would state the same
  fact twice, the same redundancy stripped out of `TrendIndicator`'s own
  announcement.

### `ListItem`'s `miniChart` slot

Fits with no API change. `.mn-list-item__chart` gained a floor —
`min-width: var(--brand-scale-1400)` (72px) + `aspect-ratio: 2` — because a
size-agnostic chart has no intrinsic width and the previous `min-width: 0` would
have squeezed it to nothing with no error. Verified at host widths 320 / 240 /
180: the slot clamps to 72×36 and never reaches zero.

**v1.4.0 — the floor needed a matching ceiling.** The floor alone left `flex: 1 1 auto`
free to absorb *all* leftover row width, and `aspect-ratio: 2` turned that width into
height, inflating chart rows well past the 44px that chartless rows render at. Figma's
sparkline is 80×40, but that is a spec the CSS never enforced. Fixed by adding
`max-width: var(--brand-scale-1400)` — pinning both bounds to 72px, giving 72×36.

72px because **the ramp has no 80px step** (`--brand-scale-1400` is 72, `1500` is 96).
That is a Figma Variables gap, recorded rather than curve-fitted — no `calc()` between
unrelated scale steps, and no new token minted for one component.

**`flex` was deliberately left at `1 1 auto`.** An A/B/C/D matrix showed `max-width` is
the entire fix and `flex: 0 1 auto` changes no computed value once both bounds are
pinned — so it was dropped from the change rather than shipped as inert noise:

| config | row @343px | row @320px | chartless rows |
|---|---|---|---|
| pre-fix | **67.64** / 94.78 | 56.14 / 83.28 | 44 / 44 |
| **shipped** (`max-width` only) | **44** (72×36) | **44** (72×36) | 44 / 44 |
| `max-width` + `flex: 0 1 auto` | 44 — *identical to shipped* | 44 | 44 / 44 |
| `flex: 0 1 auto` alone | 67.64 — **no fix** | 56.14 | 44 / 44 |

Measured in both themes at both widths. **Chartless rows read 44 → 44 in every
configuration** — the change cannot touch a row that has no chart. The text column's
computed width is byte-identical across all four configs (56.67 / 55.81 / 78.85 /
52.23px) with no title overflow, so the slot takes its width back from flex free
space, not from the text.

The slot is emitted from exactly one line — `ListItem.tsx`'s
`{isCrypto && miniChart && <div className="mn-list-item__chart">…}` — so the blast
radius is crypto rows with a sparkline and nothing else. jsdom applies no CSS and does
no layout, so the tests assert that gate rather than the width; the width proof is the
table above.

### Known issues / decisions

- **`polar()` is duplicated between `ProgressRing` and `DonutChart`,
  deliberately.** `ProgressRing` is a 270° single-value gauge that strokes a
  masked path; `DonutChart` fills multi-segment wedges. Extracting twelve shared
  lines would mean editing a shipped component that `CardMonthlyBudget` consumes
  for no behavioural gain. **If you change the angle convention in one, check
  the other.**
- **⚠️ Adjacent segments are not reliably distinguishable.** Measured across
  Figma's own seven-category budget sequence, identical in both themes:

  | Adjacent pair | Contrast | RGB distance |
  |---|---|---|
  | red \| purple | 1.46 | 136 |
  | purple \| blue | 1.25 | 99 |
  | blue \| cyan | 1.64 | 95 |
  | cyan \| lime | 1.35 | 172 |
  | **lime \| yellow** | **1.07** | **66** |
  | yellow \| orange | 1.41 | 78 |
  | orange \| red (wrap) | 1.44 | 50 |

  **Every pair is below 3:1**, and `lime | yellow` at 1.07 is essentially
  indistinguishable by luminance. This is not a component defect — the component
  paints what it is given — but it confirms that `IconObject`'s twelve hues are
  an **icon-badge palette, not an adjacent-distinguishable categorical scale**.
  A real chart palette would be a token decision. Recorded, not fixed.
- **⚠️ The `onColor` series has NO area fill (E-4).** Tinting white needs an
  opacity and no mapped alpha token can do it: the mapped alpha surfaces resolve
  fully transparent in both themes, and the only other alpha family is alias
  tier, unusable in a component. The `-100` ramp step that solves this for the
  twelve hues has no white equivalent. **Flow 7's card has an area fill, so this
  is a real shortfall against the design.**
- **⚠️ `onColor` chrome is broken in dark mode (E-3).**
  `--mapped-text-on-color-caption` resolves `rgb(231,234,237)` in light —
  correct — and **`rgb(13,15,17)` in dark**, i.e. near-black on a card that does
  not itself flip. Measured live. The component uses the semantically correct
  token and does **not** work around the defect. See `CLAUDE.md`'s corrected
  on-color audit entry.
- **Opacity substitution, measured.** Figma composites `blue-50` at 70% over the
  card blue → `rgb(162, 202, 255)`. The token used instead resolves
  `rgb(231, 234, 237)` in light — an **RGB distance of 78**, visibly less blue.
  Contrast against the card: Figma's recipe **2.66**, the token **3.72**. So the
  token is *more legible* but *less tinted*. Recorded as a knowing divergence.
- **A green test suite does not prove a consumable package.** `ChartHue` was
  added to `DonutChart.tsx` but not to its `index.ts`; vitest resolves the module
  directly and passed all 421 tests, while `tsc -b` — which follows the barrel —
  failed the build. **`npm run build` is the gate that catches barrel omissions;
  the suite structurally cannot.**

---

## Trend Indicator

**Figma source:** none — see below. Geometry derived from `Frame 440` (`153:1850`) inside `Item/list` Type=Crypto (`153:1842`).

> ### ⚠️ DESIGNED ADDITION, not a faithful build
>
> **There is no trend component in Figma.** `Item/list` (`153:1841`) ships exactly
> three symbols — `Type=Default`, `Type=Profile`, `Type=Crypto` — with **no
> direction axis**, and the Item Parts frame (`136:2764`) contains only List item,
> Summary item, Chart legend item and Recent contributions item.
>
> Direction is expressed in Figma by **swapping an icon instance**: the trend glyph
> inside `Type=Crypto` is a 12px `<element>` instance (`153:1891`), and
> `Homepage_Crypto` swaps it to `icon_triangle down` for Ethereum while overriding
> that instance's label colour to `text/error/default`. Real design intent, with no
> component to carry it — which is the gap this component closes.
>
> **`flat` goes further and exists in no Figma source at all.** It is an approved
> addition (a stablecoin at 0.00% must not render a green up-arrow, and forcing the
> caller to pick a lying direction is the defect being fixed). It is being added to
> Figma so the two do not diverge. Recorded here as a deliberate addition beyond
> source, per CLAUDE.md's inferred-states rule — **not** as something read from the
> file.

### Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `direction` | `'up' \| 'down' \| 'flat'` | — | **Required, deliberately.** A defaulted direction is the exact defect this component fixes |
| `label` | `string` | — | Already-formatted value. This component never formats — see below |
| `ariaLabel` | `string` | composed | Overrides the announcement |
| `className` | `string` | — | |

**No `previewState`, and no hover/pressed/focus.** Figma defines no interaction
states for this and it is not interactive; none were invented.

**It takes a formatted string rather than a number**, matching every other amount
in the library (`ListItem.amount`, `CardBalance.amount`, `SummaryItem.amount`,
`ChartLegendItem.amount`). The library has no locale layer, and a trend is not
always a percentage — `+RM 3,609.78` is a real case from the MVP's wallet card.

### Direction → token mapping

The glyph and the label are coloured from **different tiers**, named separately.
Both resolve identically today, but they are distinct tokens.

| Direction | Glyph | Glyph token (root, via `currentColor`) | Label token |
|---|---|---|---|
| `up` | `icon_triangle_up` | `--mapped-icon-success-default` | `--mapped-text-success-default` |
| `down` | `icon_triangle_down` | `--mapped-icon-error-default` | `--mapped-text-error-default` |
| `flat` | `remove` | `--mapped-icon-subtle-default` | `--mapped-text-subtle-default` |

Mapped tier only; zero alias-tier references (audit grep returns 0).

### Geometry — measured, not declared

Verified in the browser against `Frame 440` (`153:1850`, 90×16):

| Property | Figma | Measured | |
|---|---|---|---|
| Glyph box | 12×12 | 12×12 | ✅ |
| Glyph offset from left | 0 | 0 | ✅ |
| Label offset from left | 16 | 16 | ✅ |
| Gap | 4 (`--brand-scale-100`) | 4 | ✅ |
| Row height | 16 | 16 | ✅ |
| Glyph vertical centring | centred | offset 0.00 | ✅ |

Label typography: `.type-body-caption` (12/16).

### Accessibility

`role="img"` + a composed `aria-label` on the root — the `IconObject` / `Field`
precedent. **Direction reaches assistive technology as a word**, never as colour
or glyph shape alone. The subtree is children-presentational, so the visible
label is not announced a second time; the `<Icon>` carries `aria-hidden="true"`
and there is no second name source inside (verified: 0 descendants with
`aria-label`, `role="img"`, or `alt`).

**A leading sign is stripped when composing the announcement**, because a signed
label would otherwise be stated twice — `-2.49%` is voiced "minus two point four
nine percent", making "Decrease, -2.49%" redundant. The **visible label always
keeps its sign**. Verified live:

| `label` | announced |
|---|---|
| `+10.2%` | `Increase, 10.2%` |
| `-2.49%` | `Decrease, 2.49%` |
| `0.00%` | `No change, 0.00%` |
| `+RM 3,609.78` | `Increase, RM 3,609.78` |
| `-RM 250.75` | `Decrease, RM 250.75` |

The announcement words — "Increase" / "Decrease" / "No change" — are **new
user-facing copy, not from Figma**. Precedent: `ProgressStepper`'s `Step X of Y`
fallback.

### Known Figma inconsistencies / decisions

- **No Figma source for the component itself.** See the callout above. The down
  state is an ad-hoc per-instance override on one screen; `flat` is an approved
  addition being backfilled into Figma.
- **`inline-flex`, not `flex` — a real behavioural difference from the rule it
  replaced.** `.mn-list-item__trend` was `display: flex` (always block-level).
  `.mn-trend` is `inline-flex`, which **only blockifies when its parent is a flex
  or grid container**. Measured: both current consumers (`.mn-list-item__trailing`,
  `display:flex column`, and the showcase row) do blockify it to `flex`, and
  geometry is byte-identical to the table above. In a **non-flex** parent it stays
  inline-level and sits on the text baseline (measured: `display: inline-flex`,
  `vertical-align: baseline`, 3.6px offset within the line box) — internal
  geometry unaffected. This is the better default for a small inline indicator,
  but it is a difference, and it is recorded rather than assumed away.
- **⚠️ The status tokens fail WCAG AA as text, in both themes.** The label is 12px
  (`.type-body-caption`), so 4.5:1 applies. Measured against the page surface:
  `--mapped-text-success-default` = **2.56:1** light / 5.39:1 dark;
  `--mapped-text-error-default` = **3.64:1** light / **3.93:1** dark. Three of four
  combinations fail. **Pre-existing and not specific to this component** — it
  affects every success/error text consumer, and dark mode maps these to the
  *darker* `-600` step, which is the wrong direction on a black page. Tracked as a
  token-layer item; the component uses the correct semantic tokens and no
  substitute or exemption was introduced.
- **Figma's Success value has drifted from the pipeline.** Figma reports
  `icon/Success/default` and `text/Success/default` as `#4ecd76`; the pipeline
  resolves both to `#38b860` (`Success.500` → `brand-green-500`). Error matches
  exactly on both sides (`#eb4f52`). Note the direction: `#4ecd76` is **lighter**,
  so a straight Token Studio re-export would make light-mode contrast *worse* — it
  is not a fix for the item above, and the two may pull against each other.

---

## Sheet

**Figma node:** `159:1856` (`Bottom Sheet`, `Monarch-design-system`
`xhA5ARVgSeD3gA41lYDqST`)

A **bottom-anchored, full-width** dialog over a `Blanket` scrim — a separate
primitive from `Modal`, not a variant of it. `Modal.css` is hard-centred
(`align-items: center; justify-content: center`), so a `position` prop would
have invalidated its header props half the time. Rendered via `createPortal`
to `document.body` (the correct overlay pattern, and required because
`Blanket` is `position: fixed`).

`159:1856` is a **standalone component (symbol), not a variant set** — the
name is `Bottom Sheet`, not `Type=…`. **One variant, zero states.** No hover,
pressed, focus or disabled is authored anywhere in the tree, and none was
added.

Four stacked regions, of which **only `content` is always present**:

```
Blanket  (scrim)
panel
├── header             optional — title / iconLeft / action, any combination
├── content            ALWAYS present, and the ONLY scrolling region
├── actions            optional — app composes real Buttons
└── home indicator     optional (showHomeIndicator, default true)
```

### Nested components (all reused as real instances — none re-implemented)

| Instance | Role | Notes |
|---|---|---|
| `Blanket` | Scrim | `onClick` → `onClose` when `closeOnScrimClick` (default true) |
| `IconButton` (tertiary, `s`) + `Icon name="close"` `l` | Close ✕ | Figma draws a bare `<element>`; upgraded to a real `IconButton` for a11y, exactly as `Modal` did |
| `Button` ×N | Action region | App-composed via the `actions` slot, like `Modal`'s `footer` |

Figma's `Slot` ×3 (`159:1852`/`1995`/`2001`) are 🎰 placeholder markers, not a
component — they are `children`.

### Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `isOpen` | `boolean` | — | Controlled open state |
| `onClose` | `() => void` | — | Fired by ✕, Escape, or scrim click |
| `title` | `string` | — | Figma's `{Header}` text prop, **left-aligned**; wired to `aria-labelledby` |
| `headerIconLeft` | `ReactNode` | — | Slot before the title |
| `headerAction` | `ReactNode` | — | Slot on the right, **before** the ✕ |
| `children` | `ReactNode` | — | The content region — the only thing that scrolls |
| `actions` | `ReactNode` | — | Pinned full-width vertical stack |
| `showHomeIndicator` | `boolean` | `true` | iOS system chrome |
| `showCloseButton` | `boolean` | `true` | The header ✕ |
| `closeOnScrimClick` | `boolean` | `true` | |
| `ariaLabel` | `string` | — | Accessible name when there is no visible `title` — see below |
| `id`, `className` | `string` | — | |
| `sizing` | `'hug' \| 'fill'` | `'hug'` | **Added v2.1.0 (Gate 45)** — height, not width; see below |

### `sizing` (added v2.1.0, Gate 45)

The mechanism behind an **in-place push**: one `Sheet` stays mounted, its props
are swapped, and `'fill'` raises the panel to full height without a second
overlay. `'hug'` is today's behaviour, unchanged.

| | |
|---|---|
| values | `'hug'` (default, today's behaviour) and `'fill'` |
| modifier | `.mn-sheet__panel--fill`, declared **after** the base rule — equal specificity (0,1,0), so source order is what makes it win |
| sets | `height: 100%` on the panel |
| also sets | `flex: 1 1 auto` on `.mn-sheet__content`, via `.mn-sheet__panel--fill .mn-sheet__content` (0,2,0) — wins on **specificity**, not order |

**IT INTRODUCES NO NEW GEOMETRY.** The panel already declares
`max-height: calc(100dvh - var(--brand-scale-1100))`, but `.mn-sheet__content`
is `flex: 0 1 auto` — shrink-only — so the sheet hugs its content and, in that
region's own words, "never opens at the cap regardless of content". `'fill'`
means **take the cap that is already there**. `height: 100%` resolves against
`.mn-sheet`, which is `position: fixed; inset: 0`, so it asks for the full
viewport and the existing `max-height` clamps it. There is no new literal, no
new token and no second viewport expression: the status-bar inset stays defined
in one place, and changing `--brand-scale-1100` moves both modes together.

**`height`, not `flex-grow: 1`.** Both reach the cap inside this flex parent;
`height` keeps the rule meaningful if the panel is ever taken out of one.

**The second rule is not cosmetic.** Releasing the panel's height alone leaves
the sheet visibly broken: `.mn-sheet__content` keeps hugging in a now-tall
panel, while `.mn-sheet__actions` and `.mn-sheet__home-indicator-frame` are
`flex-shrink: 0` and follow immediately after it — so the buttons and the home
indicator float in the middle with dead space beneath them. Letting the content
region take the slack pins both back to the bottom edge and keeps the scroll
region the only flexible one.

#### Why the values are `'hug' | 'fill'` and not `'fixed' | 'fill'`

This departs from `Field.sizing`, `CardBalance.sizing` and
`CardFeaturesAndEducation.sizing` **deliberately, and on those props' own
stated reasoning.** CLAUDE.md records that the two `Card` instances are named
`'fixed'` rather than `'hug'` because their default is a literal fixed width
(161px / 109px), "so Figma's `hug` would name behaviour neither component has".

`Sheet` is the opposite case. Its default height is genuinely hug-contents —
`flex: 0 1 auto`, shrink-only, growing with its content up to a cap it never
reaches on its own. Calling that `'fixed'` would name behaviour **this**
component does not have. Same DS vocabulary (Fixed reacts to nothing, Hug
reacts to content, Fill reacts to container), correct term for what is actually
there.

#### Why the axis is height, and why that is safe

Every other `sizing` prop in the DS governs **width**. This one governs
**height**, and the prop is still called `sizing` rather than something like
`heightSizing` because a second vocabulary for one prop is the wart worth
avoiding. It is unambiguous here: the panel's width is invariant
(`width: 100%`, no max-width — see gap G13), so `sizing` on `Sheet` has only
one dimension it could mean.

#### The in-place push — what the DS ships and what it does not

The DS ships the **mechanism**. It does not ship a picker. Merchant options are
derived from data, never from labels, so the DS must not carry them; the
merchant picker itself is composed app-side.

Everything else the push needs was already a prop, and no new component was
required:

| requirement | mechanism |
|---|---|
| swap the title | `title` |
| back arrow replaces a trailing action | `headerIconLeft` + `showCloseButton={false}` |
| swap the body for a searchable list | `children`, holding a `Menu` + `MenuItem` rows |
| raise to full height, then return | **`sizing`** — the only thing that was missing |
| ONE overlay, ONE scrim, ONE dismiss | `Sheet` renders exactly one `Blanket` per instance; keep one mounted and swap props |

**A second stacked sheet is rejected**, and the unit tests assert against it
directly: the panel node must be the *same* element across the swap
(remounting would be a second overlay wearing the first one's markup, and would
reset focus), exactly one `[role="dialog"]` must exist, and the scrim count
must not change between modes.

`showCloseButton` is deliberately **not** auto-suppressed when
`headerIconLeft` is supplied — keying one control's presence off an unrelated
prop is silent behaviour — so the back-arrow header is an explicit two-prop
combination and is tested as one.

**The dialog must have an accessible name**, measured not assumed — without
one it fails axe's `aria-dialog-name`. This is enforced by a **dev-only
fail-loud on the COMPUTED name** (`title?.trim()` non-empty **or** `ariaLabel`
present), stripped from the library build.

A discriminated union (`{title: string} | {ariaLabel: string}`) was built for
this and **removed**. It guarantees a *prop*, not a *name*: `title=""` is a
valid string, satisfies the union, and was verified to still fail
`aria-dialog-name` — in fact it renders no header at all, since `""` is falsy.
The runtime check catches that case and whitespace-only values, so it is
strictly more capable than the type was. Two further reasons: a union breaks
narrowing for composition wrappers spreading `{...props}` where `title` is
`string | undefined` (the MVP's rule-4 pattern), and it would have been the
only union in a 40-component API whose sibling overlay, `Modal`, does not use
one.

Note a header built from only `headerIconLeft`/`headerAction` renders no
`<h2>` and therefore still needs `ariaLabel`.

**Region presence is derived from the region's own slots, never from one
child.** The header renders iff `title || headerIconLeft || headerAction`.
Coupling it to `title` alone would have made `headerIconLeft` a silent no-op
and reproduced `Modal`'s G8 defect inverted.

No `previewState` — a Sheet has no forced visual sub-states; its state is
open/closed, driven by `isOpen`.

### State → token mapping

| Element | Property | Token | Px |
|---|---|---|---|
| Root | anchor | `position: fixed`, `justify-content: flex-end` | — |
| Panel | max-height | `calc(100dvh - var(--brand-scale-1100))` | 100dvh−48 |
| Panel | background | `--mapped-surface-elevation-default` | — |
| Panel | radius (top only) | `--brand-scale-200` / `0` | 8 / 0 |
| Panel | width | `100%` (no max-width) | — |
| Header | padding T/X/B | `--brand-scale-600` / `-400` / `-400` | 24/16/16 |
| Header | lead + trail gap | `--brand-scale-100` | 4 |
| Title | colour | `--mapped-text-default-default` | — |
| Title | type | `.type-body-m-semibold` | 16/24 |
| Content | padding X | `--brand-scale-400` | 16 |
| Content | padding-bottom (affordance) | `--brand-scale-400` | 16 |
| Content | padding-top when `:first-child` | `--brand-scale-400` | 16 |
| Content | gap | `--brand-scale-400` | 16 |
| Actions | padding T/X/B | `--brand-scale-400` / `-400` / `0` | 16/16/0 |
| Actions | gap | `--brand-scale-400` | 16 |
| Home-ind. frame | padding T/X/B | `--brand-scale-600` / `-400` / `0` | 24/16/0 |
| Home indicator | margin | `--brand-scale-250` | 10 |
| Home indicator | radius | `--brand-scale-1800` | 512 |
| Home indicator | fill | `--mapped-border-subtlest-default` | — |
| Bottom-most region | padding-bottom | `--brand-scale-600` | 24 |
| Scrim | — | `Blanket` (`--mapped-blanket-default-default`) owns its token | — |

Zero `--alias-*` references (grep-confirmed). Interactive states use
`--mapped-*` only.

### Geometry

| Property | Token | Px |
|---|---|---|
| Panel max-height | `calc(100dvh - var(--brand-scale-1100))` | viewport − 48 |
| Panel width | — | 100% (full-bleed; **no** `max-width`) |
| Panel radius | `--brand-scale-200`, top corners only | 8 |
| Home indicator bar | — | 134 × 5 (literals — see divergences) |

The panel is **hug-height and grows with its content**, capping at the
max-height. It does *not* open at the cap regardless of content: measured at
**201px** for short content and **764px** capped (with `100dvh` = 812).
`overflow: clip` on the panel; **no drop shadow** — Figma's sheet has none and
the `Blanket` provides the depth, same as `Modal`.

### Region combination matrix (all 8 measured)

`content` always present; header / actions / home indicator vary. **Every
edge-to-edge inter-region gap measures 0** — all spacing lives inside each
region's own padding, with no margins, so an absent region leaves no residual
space.

| Case | Bottom-most region | Its `padding-bottom` |
|---|---|---|
| `HAI` · `H-I` · `-AI` · `--I` | home indicator | 0 (+10px indicator margin = Figma exact) |
| `HA-` · `-A-` | actions | 24 |
| `H--` · `---` | content | 24 |

When the **content region is bottom-most and scrolling**, the 16px affordance
padding and the 24px `:last-child` padding are both `padding-bottom` on the
same element. **They do not sum — `:last-child` wins on specificity**
(0,2,0 vs 0,1,0, so file order cannot flip it) and the computed value is
**24px**. The affordance still holds because 24 > 16. Measured `scrollHeight`
of 2024 (= 2000 + 24) confirms the padding sits *inside* the scroll area and
is reachable at the end of the scroll rather than being clipped.

### Scrolling

`overflow-y: auto` with the bar hidden three ways (`scrollbar-width: none`,
`-ms-overflow-style: none`, `::-webkit-scrollbar { display: none }`) —
**hide the bar, never the scrolling**. Measured after hiding: scrollbar gutter
**0px**, `scrollHeight` 2024 vs `clientHeight` 764, `scrollTop` moves.

`.mn-sheet__content > * { flex-shrink: 0 }` is **load-bearing, not cosmetic**.
Flex items default to `flex-shrink: 1`, so in a column flex scroll region they
silently *compress* to the available height instead of overflowing it: the
container then reports `scrollHeight === clientHeight` and nothing ever
scrolls. Measured — a 2000px child collapsed to 614px before this rule
existed, while all tests still passed.

Overflow is detected in a `useLayoutEffect` keyed on `isOpen`/`children`,
**not** a `ResizeObserver`. Both were built; RO was removed. Not because RO is
broken — it is correct in any real browser, and nothing here should be read as
a caution against RO in the DS generally — but because its callbacks are
delivered with the frame-rendering steps, which the preview pane suspends
(`document.hidden: true`; a bare control probe fired **zero** callbacks, not
even the guaranteed initial one). `useLayoutEffect` runs synchronously after
DOM mutation and before paint, so it fires and is measurable here, keeping the
behaviour inside this project's verification standard.

**Accepted limitation, stated rather than hidden:** keyed on
`isOpen`/`children`, the check does **not** re-run when already-mounted
content changes size without the `children` reference changing — an image
loading in, a collapsible expanding, a font swapping, or a viewport resize.
In those cases a region that has become scrollable keeps its pre-change
attributes until the next open or `children` change, so the keyboard route
can be briefly absent. This is the cost of not using a `ResizeObserver`; if it
ever bites in practice, the fix is RO plus a way to verify it, not a wider
dependency array.

**Focus restore is keyed to CLOSING (v2.4.0, Gate 62 — closes the MVP's G31).**
Identical to `Modal`'s fix, recorded in full under that heading: the open
effect's deps went from `[isOpen, onClose]` to `[isOpen]`, and Escape reads the
latest `onClose` through a ref. Before, an inline-arrow `onClose` restored focus
to the opener on every re-render while the sheet was open — measured in the MVP
at 790px of page scroll behind an open sheet. Tested under
`Sheet focus restore (G31)`.

### Accessibility

`role="dialog"` + `aria-modal="true"`. `aria-labelledby` points at the title
**only when a title was actually rendered** — a header built from just the
icon/action slots renders no `<h2>`, and pointing at a missing id is a
dangling reference. Escape closes; focus moves into the dialog on open and is
restored to the previously-focused element on close; Tab is trapped
(Shift+Tab wraps at the first focusable, Tab at the last). Close button
carries `aria-label="Close"`.

The scrolling content region takes `tabIndex={0}`, `role="group"` and an
accessible name **only while it actually overflows** — hiding the scrollbar
removes the only pointer affordance, and a keyboard user must still reach it
(axe `scrollable-region-focusable`; the `.mvp-home__carousel` cautionary
case). A short sheet gets no spurious tab stop and announces no group.
Initial focus explicitly **skips** this container so it does not steal focus
from the first real control, matching `Modal`.

### DELIBERATE DIVERGENCES from Figma

Each is a departure from what `159:1856` draws, recorded as such.

1. **`headerAction` slot, and its 4px trail gap.** Figma authors no
   right-side header action, so it specifies no gap for one. The slot was
   added so header presence derives from the region rather than from `title`
   alone. The gap **mirrors the lead group's `--brand-scale-100`** rather than
   inventing a value. `gap` emits nothing at 0 or 1 children, so an empty slot
   leaves no residual space — measured: with only an action, the lead group is
   **0px wide** and the ✕ still ends exactly 16px from the edge.
2. **`tabIndex` / `role="group"` on the scrolling content region.** An
   accessibility addition, not an inferred Figma state. Required because the
   scrollbar is hidden by a standing rule; see Accessibility above.
3. **Headerless top inset — `--brand-scale-400` (16px) via
   `.mn-sheet__content--headerless`.** Figma draws **no headerless bottom
   sheet**, so there is no source value. With the header absent its 24px
   `padding-top` disappears with it and content would sit flush under the 8px
   rounded corner. 16px is the smallest on-ramp value that clears it and is
   symmetric with the affordance padding at the other end. Zero when a header
   renders (measured in all four headerless combinations and the header
   control).
   Driven by the component's `hasHeader` boolean, **not** a `:first-child`
   selector. Position-dependent selectors describe where an element sits, not
   what state it is in — a `:first-child` rule would silently lose this inset
   the moment anything were inserted above the content region (a drag handle,
   the parked scroll shadow), with no error and no failing test. The
   `:last-child` rule that supplies the bottom padding is deliberately *not*
   converted: there "whichever region renders last owns the bottom space" is
   genuinely what the rule means, so position is the correct trigger.
8. **`showCloseButton` (default `true`).** Figma always draws the ✕, so
   suppressing it is beyond source. Added because a back chevron in
   `headerIconLeft` would otherwise render alongside the ✕, giving two
   dismissal affordances. Explicit, mirroring `showHomeIndicator` — the ✕ is
   **never auto-suppressed** when `headerIconLeft` is set, since keying one
   control's presence off an unrelated prop is silent behaviour. With nothing
   left for it to hold, the trail group is not rendered at all rather than
   rendered empty.
4. **`align-items: stretch`, not Figma's `items-start`.** Figma sets
   `items-start` on the content region but marks **every child `w-full`**, so
   stretch is what actually renders. Also matches `Modal`'s content region.
5. **Home indicator `134px` / `5px` literals.** Fixed decorative pull-bar
   dimensions, not scale-derived. **5px is genuinely off-ramp**: the
   `--brand-scale` ramp steps **4 → 8** (verified in `globals.css` *and* in
   `design-tokens/Brand/Value.json`, whose `Scale` group has no `125` or
   `150` key), and no token resolves to 5px. This is the **second** location
   carrying these literals — `BottomNavigation.css` has the same pair, because
   Figma's `Navbar/home indicator` (`158:468`) is one component instanced in
   both places while code has it twice, privately. Duplicated per approval;
   keep the two copies in step until a shared `HomeIndicator` absorbs them.
6. **Max-height and top inset are not authored in Figma at all.** `159:1856`
   draws a hug-height sheet with no cap. The capped behaviour is an instructed
   addition. The 48px inset clears the status bar: `StatusBar` (`125:294`)
   measures **44px**, which is off the ramp (`-1000` = 40, `-1100` = 48), and
   was rounded **up** to `--brand-scale-1100` per approval — a 4px overshoot —
   matching the `BottomNavigation` 62→64 and `StatusBar` 5→4 precedents,
   rather than adding a third permanent literal for a value that will never be
   tokenised. `Sheet` is the **first component in the codebase to use a
   viewport unit or a `max-height`**. `dvh` over `vh` because mobile browser
   chrome collapses and `vh` would let the sheet run under the URL bar.
7. **Unconditional 16px content affordance padding.** Content must never end
   flush with the clip boundary — a row sliced mid-element is what signals
   there is more below, and a cap landing cleanly between rows would look
   finished. Accepted cost: on a sheet short enough not to scroll this stacks
   with the actions region's 16px `padding-top`, widening Figma's 16px
   content→actions gap to **32px**. See Scrolling for why the conditional
   version was removed.

### Known Figma inconsistencies

- **Panel fill bound to a raw primitive, normalized.** Figma binds the sheet
  fill to `Neutral01` (#ffffff), a brand primitive that would not dark-flip,
  leaving the sheet white on a dark page. Normalized to
  `--mapped-surface-elevation-default` per approval — the identical finding
  already approved and documented for `Modal`'s card. This is a **seventh
  member of the foreign-variable family** recorded in the MVP gap register
  §4a: `figma-defect`, zero DS action beyond the normalization.
- **No drag handle is drawn.** The only pill in the tree is the iOS home
  indicator at the bottom. Dismissal is the header ✕ plus the scrim; **no
  swipe-down is authored**, and none was added.
- **The header is a separate Figma component** (`158:3301`, `Type=Default`)
  that does not exist in code. Built as internal markup per approval, matching
  the `Modal` precedent — `Modal` faced the same header (same `{Header}` text
  prop, same 24/16/16 padding, same 24px close glyph) and also built it
  inline. It differs only in alignment: `Modal` centres the title via a
  spacer, the Sheet left-aligns it with `justify-between`.

### Logged for a later session (not built here)

- **`getFocusable` is duplicated from `Modal.tsx`** — an identical 6-line
  helper. Extracting a shared overlay focus utility means editing a shipped
  component. Keep the copies in step.
- **`HomeIndicator` extraction** — would close divergence 5 and the
  `BottomNavigation` duplication together.
- **A scroll-position shadow under the header** (a subtle divider appearing
  once content has scrolled). Real UX value on a tall sheet, but Figma
  authors no such state and inferred states are never added silently. A design
  question, not a defect.

## Inline Message

**Added v2.4.0, Gate 62. There is NO Figma node for this component.** Its
working specification was the MVP's hand-rolled `ReceiptAdvisory.tsx` — a
title, a body and one action, inline in a page, never blocking — read as a
requirements document, not copied. What did not cross the boundary: the
receipt copy, the retake-label logic, the PDF/photo noun switch, and the
hardcoded `Button`. Every value is an existing token with an existing consumer.

> **Checkpoint note.** CLAUDE.md's checkpoint discipline begins at "read the
> Figma source"; with no source to read, the Gate 62 brief stood in for step 1
> and the build, docs and showcase landed in one pass. If a Figma component is
> drawn later, it supersedes this entry and any divergence is a DS change.

### Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `tone` | `'neutral' \| 'warning' \| 'ai'` | `'neutral'` | Sets the frame's border and the leading glyph. **Never the text colour** (Gate 62b; at Gate 62 it coloured the title) — except `'ai'` (added v2.7.0, Gate 73), which paints its own gradient and uses on-colour text; see "Tone: ai" below |
| `title` | `string` | — | Required. Also names the group |
| `children` | `ReactNode` | — | The body. A slot, same as `Toast`'s description |
| `actions` | `ReactNode` | — | App composes real `Button`s; region absent when omitted |
| `isFramed` | `boolean` | `true` | Paints surface + border + radius. `false` inside a container that already paints the surface. **Ignored by `tone="ai"`**, whose gradient is always drawn |
| `id`, `className` | `string` | — | |

### Tone → token mapping

**Gate 62b (2026-09-22): tone is carried by the container and a leading glyph,
never by the text.** Ruled by the review thread (there is no Figma node, so
Ruling B applies): title and body use the same text tokens in every tone, the
category pattern of GitHub Primer's flash and Atlassian's section message.

| part | neutral | warning |
|---|---|---|
| title | `--mapped-text-default-default` | `--mapped-text-default-default` *(was `--mapped-text-warning-default` at Gate 62)* |
| body | `--mapped-text-default-default` | `--mapped-text-default-default` |
| surface (framed) | `--mapped-surface-subtlest-default` | same — **no warning fill**, see below |
| border (framed) | `--mapped-border-subtlest-default`, `--brand-scale-25` | `--mapped-border-warning-default`, `--brand-scale-25` |
| leading glyph | none | `Icon name="warning" size="m"` (20px), colour `--mapped-icon-warning-default`, both `isFramed` states |
| glyph cell height | — | `--responsive-font-headings-h6-line-height` (the title's line box, 24px), so the glyph centres on the title's first line |
| radius / padding / gap | `--brand-scale-200` / `--spacing-300` / `--spacing-200` | same; the gap is also the glyph→content column gap |

Both warning tokens exist in `design-tokens/Mapped/Light.json` and `Dark.json`
(`border.warning.default`: `{Warning.500}` light / `{Warning.600}` dark;
`icon.Warning.default`: the same steps), and both are `--mapped-*` on
`--mapped-*` grounds, so the pairing rule holds.

**No warning fill, deliberately.** The mapped set has no subtle warning surface.
The only one, `--mapped-surface-warning-default`, is the `Warning.700` hue fill
that body text cannot sit on; a `color-mix()` tint would be a token-source gap
needing approval. The surface stays `subtlest` in both tones.

**Layout.** The warning root switches to a two-column grid (`auto` glyph column,
`minmax(0, 1fr)` content column). No wrapper element is added, so the title,
body and actions DOM is identical to the neutral tone's; neutral keeps its
Gate 62 flex column untouched.

**Body is default text, not subtle, and that is a measurement:**
`--mapped-text-subtle-default` on `--mapped-surface-subtlest-default` is
**4.3285** in light, under AA for the 14px body. See CLAUDE.md Gate 62 §2 for
why the subtle token was not raised.

**Rendered, both themes (framed, `getComputedStyle` in the showcase, rendered =
computed exactly):** neutral title and body **10.5857** light, **12.5674** dark.
Warning title, **at the Figma value** — `#ff8a47` on `#f9f9f9` **2.2216** light
(under AA for this 16px title), `#cc6e39` on `#131313` **5.1820** dark.

> **Superseded at Gate 62b (2026-09-22).** The warning title no longer takes
> that token. Re-measured the same way (showcase, `getComputedStyle`,
> transitions finished, both themes), warning title **and** body now equal
> neutral's in every state: **10.5857** light (`#363c43` on `#f9f9f9`),
> **12.5674** dark (`#cfd5dc` on `#131313`), framed and unframed.
>
> Non-text signals, against the 3.0:1 threshold — **recorded, not fixed**
> (Ruling A):
>
> | signal | theme | vs own surface | vs surface behind |
> |---|---|---|---|
> | border (framed) | light | `#ff8a47` on `#f9f9f9` **2.2216** ❌ | on page `#ffffff` **2.3390** ❌ |
> | border (framed) | dark | `#cc6e39` on `#131313` **5.1820** | on page `#000000` **5.8569** |
> | glyph, framed | light | **2.2216** ❌ | **2.3390** ❌ |
> | glyph, framed | dark | **5.1820** | **5.8569** |
> | glyph, unframed (in a `#f9f9f9` / `#131313` container) | light / dark | **2.2216** ❌ / **5.1820** | same ground |
>
> The title's words carry the meaning at body contrast, so the glyph and border
> are supplementary. The light-mode shortfall belongs to the Figma warning ramp.

**Token values are used exactly as designed in Figma — ruled by Teku at Gate
62.** An earlier Gate 62 draft re-bound `--mapped-text-warning-default` in the
mapped JSON to clear AA; that edit was reverted on this ruling. The light-mode
shortfall above is recorded, not worked around, and resolving it is a Figma
change.

### Why only two tones

`neutral` and `warning` are the two the MVP has actually needed; the gate brief
excluded expanding past measured need. Widening the union later is not a
breaking change.

**No leading tone glyph.** The MVP's advisory draws none and there is no Figma
design for one; the tone is carried by the title's colour plus its words.

> **Corrected at Gate 62b (2026-09-22):** the warning tone now renders a leading
> glyph. Once the title returned to default text, an unframed warning had no
> border and no fill left, and would have been indistinguishable from an
> unframed neutral message. The glyph is `warning` from the existing registry,
> the one `Toast` already uses for its warning appearance. No icon was drawn.
> Neutral still renders none.

> **Gate 73 (v2.7.0):** a third tone, `ai`, was added — this time with a Figma
> source. See "Tone: ai" below.

### Tone: ai (v2.7.0, Gate 73, G45)

**Figma:** `❖ System message` (`casestudy_02` `1201:16583`), variant
`appearance=ai` **`1201:16589`**; used at `I1266:14339;870:6776`. Unlike
neutral and warning, this tone has a Figma node, so Ruling A governs it.

| part | ai |
|---|---|
| surface | `linear-gradient(90deg, --brand-blue-400 2.404%, --brand-blue-500 28.942%, --brand-violet-500 100%)` — every stop a bound Figma variable; composed from the primitives (no gradient token, accepted by the review thread) |
| border | none |
| title / body | `--mapped-text-primary-on-color` (`.type-body-m-semibold` / `.type-body-sm`) |
| leading glyph | `Icon name="icon_aiinsights" size="m"` (20px), `--mapped-icon-primary-on-color`, top-aligned |
| actions | right column, centred; the region carries `data-theme="dark"` so a composed `Button` renders Figma's Inverse appearance |
| padding / radius / gaps | `--spacing-200` (8) / `--brand-scale-200` (8) / `--spacing-100` (4) glyph→text and title→body |
| `isFramed` | ignored — the gradient is always drawn |

**⚠️ OPEN ACCESSIBILITY ITEM — shipped as drawn (Teku's ruling, Gate 73).**
White text on each stop, identical in both themes (every value is
theme-invariant): **Blue/400 3.34, Blue/500 4.49, Violet/500 3.03.** All under
4.5 for the 14px body and the 16px title. To be fixed in a later patch once
Teku chooses darker stops in Figma.

### Accessibility — non-blocking by construction

- `role="group"`, `aria-labelledby` → the title `<p>`. No landmark, no dialog.
- **Never takes focus, hides nothing, inerts nothing.** Three tests, one per
  failure mode (focus on mount; dialog/`aria-modal`/`inert`/`aria-hidden`;
  surrounding controls still receive clicks), each mutation-proven at Gate 62.
  *Gate 62b:* the warning glyph's `<svg>` is `aria-hidden` (as `Icon` marks
  every glyph), so the `aria-hidden` query in the second test now excludes
  `.mn-inline-message__icon` and nothing else. All three were re-proven against
  the Gate 62b file, including an `aria-hidden` placed outside the glyph.
- **The glyph is decorative.** The group's accessible name remains the title
  alone.
- **No live region.** It is usually present at render, and a live region would
  announce static content as news. A consumer inserting one in response to an
  event wraps it in its own `role="status"`; `Toast` is the transient component.

## Overlay Header — `tone` (Gate 115)

**Added v2.18.0, Gate 115 (G91).** `OverlayHeader` (Figma `<header>` 249:177,
Gate 73-B) had no documented entry here; this section records only the `tone`
prop. The Steward sheet's header is a case-study instance (`casestudy_02`
1266:14409–14412; the main frame's header 1085:13258), every value bound.

| Prop | Type | Default | Notes |
|---|---|---|---|
| `tone` | `'default' \| 'ai'` | — | Omitted or `'default'`: no class, the v2.17.0 header. `'ai'`: `mn-overlay-header--ai` |

| Part | `default` | `ai` | Figma (Steward header) |
|---|---|---|---|
| fill | none | `linear-gradient(90deg, --brand-blue-400 2.404%, --brand-blue-500 28.942%, --brand-violet-500 100%)` | `Blue/400` 2.404% → `Blue/500` 28.942% → `Violet/500`, left to right |
| title | `--mapped-text-default-default` | `--mapped-text-on-color-heading` | `text/on-color/heading`, `body/m-semibold` |
| controls, slot content | `--mapped-icon-default-default` | `--mapped-icon-primary-on-color` | `icon/primary/on-color` |
| focus ring | `--mapped-border-primary-default` | `--mapped-border-on-color` | not drawn (DS baseline) |
| `titleLeading` → title gap | `--brand-scale-100` (4) | `--brand-scale-200` (8) | `Scale/200` |
| alignment | centred | **centred** | **left** — Decision 74 = AB overrides it |

The gradient is the same composition as `InlineMessage tone="ai"` (a test asserts
the two declarations are equal). Theme-invariant, so there is no dark block.

**Contrast (measured, Gate 115).** Title: white on Blue/400 3.34, Blue/500 4.49,
Violet/500 3.03; worst point under a centred "Monarch Steward" 4.00 at 375, 4.11 at
430 — under 4.5. Recorded, not fixed (Ruling A). Close glyph worst 3.22 (≥ 3).
Focus ring: the default primary ring would be 1.26 on this gradient; the on-colour
ring is 3.15 at its worst.

**`Sheet` pass-through.** `headerTone` → `OverlayHeader.tone`;
`headerTitleLeading` → `OverlayHeader.titleLeading` (centred with the title), and
supplying it alone renders the header region. `headerIconLeft` keeps mapping to the
leading slot.

## Prompt Chip

**Added v2.18.0, Gate 115 (G92).** `casestudy_02` `chips_prompt`, main
component 1087:11908, authored inside the case-study section 1266:14407 (not a
DS-file component). Instances: tinted on 1266:14409, outline on 1266:14410.

| Prop | Type | Default | Notes |
|---|---|---|---|
| `label` | `string` | — | Required; the button's accessible name |
| `variant` | `'tinted' \| 'outline'` | `'tinted'` | |
| `tint` | `'blue' \| 'green'` | `'blue'` | `tinted` only; no class is emitted on `outline` |
| `sizing` | `'hug' \| 'fill'` | `'hug'` | `fill` = `width: 100%` |
| `onClick` | `() => void` | — | |

| Part | Token | Figma |
|---|---|---|
| padding | `--brand-scale-100` / `--brand-scale-300` | `Scale/100` / `Scale/300` |
| border, radius | `--brand-scale-25`, `--brand-scale-200` | `Border Width/xs`, `Border Radius/md` |
| label | `.type-body-sm` | `body/sm` |
| tinted · border / text | `--mapped-border-default` / `--mapped-text-default-default` | `border/default` / `text/default/default` |
| tinted · blue fill | `--mapped-surface-primary-tint` | `Blue/50` |
| tinted · green fill | `--mapped-surface-success-tint` | `Green/100` |
| outline · border / text | `--mapped-border-primary-default` / `--mapped-text-primary-default` | `border/primary/default` / `text/primary/default` |
| outline · fill | none | none |
| focus | `--brand-scale-50` solid `--mapped-border-primary-default`, offset `--brand-scale-50` | not drawn |

- **No hover or pressed state.** Figma draws none (fork F6 in the Gate 115 report).
- **Height.** Figma's stroke is inside (28 / 48); the DS border is outside, so the
  chip measures 30 / 50 at desktop and 26 at 375, where `body/sm`'s line height is
  the responsive mobile value.
- **The main component's own fill** (`surface/page`, `border/default`) is used by
  no instance and is not built.
- In dark, `--mapped-border-default` is the sheet panel's `#262626`; the tinted
  border is invisible there and the fill carries the shape.

## Chat Bubble

**Added v2.18.0, Gate 115 (G93).** `casestudy_02` `chat` set (`Type=Received`
1266:14416, `Type=Sent` 1266:14418), authored inside the case-study section, and
its uses on 1266:14410–14412.

| Prop | Type | Default | Notes |
|---|---|---|---|
| `side` | `'sent' \| 'received'` | — | Required |
| `children` | `ReactNode` | — | Text, or composed content (a card, legend rows, a donut) |

| Part | `sent` | `received` | Figma |
|---|---|---|---|
| fill | `--mapped-surface-primary-default` | `--mapped-surface-neutral-tint` | `surface/primary/default` / `Slate/50` |
| text | `--mapped-text-on-color-body` | `--mapped-text-default-default` | `text/on-color/body` / `text/default/default` |
| square corner | bottom-right | bottom-left | instance overrides; both main components are all-round |
| width | `fit-content`, `max-width: 75%`, end-aligned | `calc(100% - --brand-scale-500)`, start-aligned | 253 / 257 and 323 in a 343 column |
| padding | `--brand-scale-300` / `--brand-scale-400` | same | `Scale/300` / `Scale/400` |
| radius | `--brand-scale-200` | same | `Border Radius/md` |
| shadow | `--shadow-subtlest` | same | `Dropshadow_subtlest` |
| child gap | `--brand-scale-200` | same | 8 on 1266:14410 (16 on 1266:14412 — fork F9) |

No role, never focusable; the consumer's thread (`role="log"`) owns order and
announcement. The second received bubble on 1266:14410 squares its top-left and
binds its bottom-left radius to `Border Width/lg` — a Figma inconsistency, not
followed.

## Mapped tints (Gate 115, R115-T1)

| Token | Light | Dark | Source |
|---|---|---|---|
| `--mapped-surface-primary-tint` | `{Primary.50}` `#e6f1ff` | `{Primary.800}` `#022c66` | light = Figma `Blue/50`; dark **proposed** |
| `--mapped-surface-success-tint` | `{Success.100}` `#d7f1df` | `{Success.800}` `#164a26` | light = Figma `Green/100`; dark **proposed** |
| `--mapped-surface-neutral-tint` | `{Neutral.50}` `#f3f5f7` | `{Neutral.800}` `#363c43` | light = Figma `Slate/50`; dark **proposed** |

Dark values are proposals: Figma's brand collection has one mode. Teku rebinds them
in Figma; until then a Token Studio re-export drops all three (the `kind` precedent).

## Code Input

**Added v2.19.0, Gate 119 (R119-1).** `_07` Verify Your Phone (`1266:14351`),
row `891:8186`: 343 × 58, six `Select / OTP` frames, `flex: 1 0 0`, gap
`Scale/200`. A raw row inside the `Onboarding_07` component; no OTP component
exists in either library. **Figma draws only the filled state**; active,
invalid and disabled reuse `Field`'s tokens for those states.

| Prop | Type | Default | Notes |
|---|---|---|---|
| `ariaLabel` / `ariaLabelledBy` | `string` | — | Exactly one, by type |
| `value` | `string` | — | Controlled; digits |
| `onChange` | `(value: string) => void` | — | Always digits only, at most `length` |
| `onComplete` | `(value: string) => void` | — | On the change that fills the last slot; never on a render |
| `length` | `number` | `6` | Slots and `maxLength` |
| `error` / `helper` | `ReactNode` | — | `FieldMessage` below the row; `error` sets `aria-invalid` and replaces `helper`, but does not repaint the slots |
| `ariaDescribedBy` | `string` | — | Kept first, then the message line |
| `isInvalid` | `boolean` | `false` | Every slot takes the error border |
| `isDisabled`, `id`, `name`, `autoFocus` | — | — | Passed to the input |

ONE `<input type="text" inputmode="numeric" autocomplete="one-time-code"
pattern="[0-9]*" maxlength={length}>` covers the row, invisible; the slots are
`aria-hidden` drawings of its value. Paste, change and `beforeinput` are
sanitised (`maxLength` alone would cut a pasted "123 456" to "123 45": G104). A
paste of at least `length` digits replaces the value; a shorter one is added at
the end. Editing is end-only: focus, click, keyup and select put the caret at
the end, so Backspace deletes the last digit.

| part | token / value | Figma |
|---|---|---|
| row gap | `--brand-scale-200` (8px) | `Scale/200` |
| slot | `flex: 1 1 0`, **58px** FAIL-LOUD literal (G102), padding `--brand-scale-200` 0 | raw 58, `Scale/200` |
| slot border | constant `--brand-scale-25` (1px) `--mapped-border-subtlest-default` | 1px `border/subtlest/default` |
| slot radius / fill | `--brand-scale-200` / `--mapped-surface-primary-default-subtle` | `Border Radius/md` / `surface/primary/default-subtle` |
| digit | `.type-body-m-medium`, `--mapped-text-default-default` | `body/m-medium`, `text/default/default` |
| active (undrawn) | border `--mapped-border-primary-default` + 1px inset shadow of the same | — |
| invalid (undrawn) | every slot: `--mapped-border-error-default` + 1px inset | — |
| disabled (undrawn) | `--mapped-surface-disabled-default`, `--mapped-border-disabled-default`, `--mapped-text-disabled-on-color` | — |
| caret | 2 × 24, `--mapped-text-default-default`; blinks only under `prefers-reduced-motion: no-preference` | — |
| message gap | `--brand-scale-100` (4px), `FieldMessage` unchanged | 8px, glyph-less helper (R119-5 divergence) |

The second pixel of a 2px state is an inset shadow, not border width: under
`flex: 1 1 0` a wider border makes that slot wider than its neighbours. The
active slot is `min(value.length, length − 1)`, shown only while focused, so a
full code keeps the last slot ringed and focus stays visible even when invalid.

Measured (headless Chromium, both themes): slots 41.33 / 50.5 / 59.66 wide at
320 / 375 / 430, 58 tall, the input covering the row; a real paste of
"123 456" gives `123456` and one `onComplete`; one running caret animation, none
under `reduce`; the accessibility tree holds one textbox, named, with the helper
as its description and no digit text. Rest border `#cacaca` on white is 1.64:1
(the pre-existing input family).

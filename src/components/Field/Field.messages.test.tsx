import { describe, it, expect } from 'vitest'
import { cloneElement } from 'react'
import type { ReactElement } from 'react'
import { render, screen } from '@testing-library/react'
import { renderToStaticMarkup } from 'react-dom/server'
import { axe } from 'jest-axe'
import { createHash } from 'node:crypto'
import { Field } from './Field'
import { FormField } from '../FormField'
import { FieldMessage } from '../FieldMessage'
import { FIELD_CASES } from '../../test/formControlCases'
import { readComponentCss, declaration } from '../../test/componentCss'

/* Gate 102 (v2.14.0) — a bare Field carries its own message line (R102-1),
   ignores it inside a FormField (R102-2), and renders nothing new without one
   (R102-4). */

/* R102-4. sha256 of renderToStaticMarkup for each FIELD_CASES case, as the
   UNEDITED v2.13.0 Field renders it (HEAD 11349b8). These equal Gate 91's
   v2.9.0 pins in Field.formField.test.tsx, because Field's markup did not move
   between v2.9.0 and v2.13.0; they were re-derived from the v2.13.0 census
   copy's dist before the first source edit of Gate 102. The guard below sets
   every new prop to an ABSENT value and compares with THESE hashes, never with
   an omitted-prop render of the new build (that comparison is vacuous). */
const V2_13_0_MARKUP_SHA256: Record<string, string> = {
  'test: ariaLabel': '59984844589eac5ed61d633ec43cdd7d7ab7f0b37e162d9ba04148398e675815',
  'test: standard': '59984844589eac5ed61d633ec43cdd7d7ab7f0b37e162d9ba04148398e675815',
  'test: subtle': 'c7207a5318a5a83b2876e1f4a8fe69f0bdfcdbdd87484e57269b47c752c683b1',
  'test: visible label': '8d389e4a676e904b449d5886c0e09abea049d749a415e44ae1cb83ec1daec1c2',
  'test: compact': '37ddd90e2a5e20a141ed001d82dac4716a9361026b3a2f8a81cfa4721c6dd916',
  'test: disabled': '6160d6abe0a5edcee0d961da343ed52de23d300f0c860c131c5183da7fda6369',
  'test: invalid': '916f497bae6934dc2212beefd5ccd84dd593c9b97bb54dde000d439b871c72e5',
  'test: required': '42047ddee3e4adc16d95148cff3958b4e5dd0db30fb30cd9067211079e92d6ea',
  'test: sizing fixed': '59984844589eac5ed61d633ec43cdd7d7ab7f0b37e162d9ba04148398e675815',
  'test: sizing fill': 'fb198ec4915c313314c4a831a304a3d75700005a3c2ba01097c0188c80ed4904',
  'test: compact fill': '2cdf52812f4dd88d04e1d0ec7d0cf73ee8097c7dd0848bdfd5cc163c8b6f30d3',
  'showcase: sheet note': '44496afccb0e976e94a50c497c4a2a3ae788535b0060ec4d142a5d39cd019c83',
  'showcase: sidebar search': '97a02597ce0db6f8f61806a2fa2baee858b7a6038ea0f8d4018ccad84f9afdf7',
  'showcase: default': '48c719a00b96fb945f87d5eb194c32744809e8645ebca43707da36df7fad0e71',
  'showcase: hover': '5a8885f0814d9502c855c06c50808fbf0e06ac906c5a5bfe54df170286a15456',
  'showcase: focus': '7a0e575dfaab119573f75a21d38eefd9a6b2450407e8a8a9859b43cf7b19a033',
  'showcase: filled': '4e147a704fe92e4e61596d25881aa574d03a4b8e8da2e7ec1213e6f3021e4e58',
  'showcase: labelled': 'cad4a224d9bffdcff6f42773d63d035a1f14196e982edd3a6071e0505c76e55f',
  'showcase: labelled invalid': '3b8d25c05602b75642d127e5786d0489c00ee112f3974e162cd967d6705e06bc',
  'showcase: labelled disabled': 'a26544d84f6713cb16ccffdf0b5976445b7399f8cc63aa62d0afd7709654efdb',
  'showcase: subtle': '25e90525af8bd173189b57216361382169a426ee278f2ae9be3d6bba7b54430c',
  'showcase: compact add': '4e7b414d98370b9dcb6a472fcb7d3c3845c897226fd3a32f1c3e7a84e157a6f3',
  'showcase: compact focus': '5b01a743d7e1f233da0d6a8342a4893ca2f834b45736c20ce9f40f4893210c04',
  'matrix: label required invalid': '0de9dacf3f3b22f1887883686c0e55e621291e7c5701370b36d7b79db733aaad',
  'matrix: label with ariaLabel': '8d389e4a676e904b449d5886c0e09abea049d749a415e44ae1cb83ec1daec1c2',
  'matrix: every other prop': '7603b6216ec9e6aecfe0b648fae79c2d775f423961256c450c2c1126e6cad422',
  'matrix: explicit id, no label': '705011fe70af775ebc7b1317c584562449f669629d399779f2f5a3ce5221631b',
}

const sha = (html: string) => createHash('sha256').update(html).digest('hex')

/* Every way a caller can pass "nothing" to the new props. `isPresent` treats
   undefined, null, false and '' alike, so each must render v2.13.0's markup. */
const ABSENT = {
  'all undefined': { error: undefined, helper: undefined, ariaDescribedBy: undefined, inputMode: undefined, maxLength: undefined, autoComplete: undefined },
  'empty strings': { error: '', helper: '', ariaDescribedBy: '' },
  'null and false': { error: null, helper: false },
} as const

const ERROR = 'We couldn’t find this account.'
const HELPER = 'The 10–16 digits on your statement'
const RULES = readComponentCss('src/components/Field/Field.css')

describe('Field message line (Gate 102)', () => {
  describe('R102-4: no message, no change from v2.13.0', () => {
    it('pins exactly the formControlCases Field cases', () => {
      expect(FIELD_CASES.map(([name]) => name)).toEqual(Object.keys(V2_13_0_MARKUP_SHA256))
    })

    const rows = FIELD_CASES.flatMap(([name, el]) =>
      Object.entries(ABSENT).map(([how, props]) => [name, how, el, props] as const),
    )
    it.each(rows)('renders %s with the new props %s exactly as v2.13.0 did', (name, _how, el, props) => {
      expect(sha(renderToStaticMarkup(cloneElement(el as ReactElement<object>, props)))).toBe(V2_13_0_MARKUP_SHA256[name])
    })
  })

  describe('R102-1: outside a FormField', () => {
    it('renders the error line below the box and links it as the description', () => {
      const { container } = render(<Field label="Account Number" error={ERROR} />)
      const input = screen.getByRole('textbox', { name: 'Account Number' })
      const line = container.querySelector('.mn-field-message')!
      expect(line).toHaveClass('mn-field-message--error')
      expect(line.id).not.toBe('')
      expect(input.getAttribute('aria-describedby')).toBe(line.id)
      expect(input).toHaveAccessibleDescription(ERROR)
      expect(container.firstElementChild!.lastElementChild).toBe(line)
    })

    it('marks the input invalid while the error line shows', () => {
      render(<Field label="Account Number" error={ERROR} />)
      expect(screen.getByRole('textbox', { name: 'Account Number' })).toHaveAttribute('aria-invalid', 'true')
    })

    it('renders the helper line and links it, without marking the input invalid', () => {
      const { container } = render(<Field label="Account Number" helper={HELPER} />)
      const input = screen.getByRole('textbox', { name: 'Account Number' })
      const line = container.querySelector('.mn-field-message')!
      expect(line).toHaveClass('mn-field-message--helper')
      expect(input.getAttribute('aria-describedby')).toBe(line.id)
      expect(input).toHaveAccessibleDescription(HELPER)
      expect(input).not.toHaveAttribute('aria-invalid')
    })

    it('shows the error INSTEAD of the helper when both are given', () => {
      const { container } = render(<Field label="Account Number" error={ERROR} helper={HELPER} />)
      const lines = container.querySelectorAll('.mn-field-message')
      expect(lines).toHaveLength(1)
      expect(lines[0]).toHaveClass('mn-field-message--error')
      expect(screen.getByRole('textbox', { name: 'Account Number' })).toHaveAccessibleDescription(ERROR)
      expect(container.textContent).not.toContain(HELPER)
    })

    it('renders the line as the real FieldMessage, with the id it is described by', () => {
      const { container } = render(<Field id="acct" label="Account Number" error={ERROR} />)
      expect(container.querySelector('.mn-field-message')!.outerHTML).toBe(
        renderToStaticMarkup(<FieldMessage tone="error" id="acct-error">{ERROR}</FieldMessage>),
      )
      expect(screen.getByRole('textbox', { name: 'Account Number' })).toHaveAttribute('aria-describedby', 'acct-error')
    })

    it('keeps the box itself: the wrapper holds the unchanged box, then the line', () => {
      const { container } = render(<Field label="Account Number" error={ERROR} />)
      const group = container.firstElementChild!
      expect(group.className).toBe('mn-field-group')
      expect(group.children).toHaveLength(2)
      expect(group.firstElementChild!.className).toBe('mn-field mn-field--standard mn-field--labeled')
    })

    it('does not repaint the box: the red border stays on isInvalid', () => {
      const { container } = render(<Field label="Account Number" error={ERROR} />)
      expect(container.querySelector('.mn-field')).not.toHaveClass('mn-field--invalid')
      const { container: both } = render(<Field label="Account Number" error={ERROR} isInvalid />)
      expect(both.querySelector('.mn-field')).toHaveClass('mn-field--invalid')
    })

    it('carries sizing="fill" onto the wrapper', () => {
      const { container } = render(<Field label="Account Number" error={ERROR} sizing="fill" />)
      expect(container.firstElementChild!.className).toBe('mn-field-group mn-field-group--fill')
      expect(container.querySelector('.mn-field')).toHaveClass('mn-field--fill')
    })

    it.each([
      ['no message', {}, 'outside-hint'],
      ['an error', { error: ERROR }, `outside-hint acct-error`],
      ['a helper', { helper: HELPER }, `outside-hint acct-helper`],
    ])('keeps a caller aria-describedby first, with %s', (_how, props, expected) => {
      render(<Field id="acct" label="Account Number" ariaDescribedBy="outside-hint" {...props} />)
      expect(screen.getByRole('textbox', { name: 'Account Number' })).toHaveAttribute('aria-describedby', expected)
    })

    it('passes inputMode, maxLength and autoComplete to the input', () => {
      render(<Field label="Account Number" inputMode="numeric" maxLength={16} autoComplete="off" />)
      const input = screen.getByRole('textbox', { name: 'Account Number' })
      expect(input).toHaveAttribute('inputmode', 'numeric')
      expect(input).toHaveAttribute('maxlength', '16')
      expect(input).toHaveAttribute('autocomplete', 'off')
    })

    it('renders no line and no wrapper for a compact field', () => {
      const { container } = render(<Field isCompact ariaLabel="Add" error={ERROR} helper={HELPER} />)
      expect(container.querySelector('.mn-field-message')).toBeNull()
      expect(container.querySelector('.mn-field-group')).toBeNull()
    })

    it.each(['error', 'helper'] as const)('has no axe violations with a %s line', async tone => {
      const { container } = render(<Field label="Account Number" {...{ [tone]: tone === 'error' ? ERROR : HELPER }} />)
      expect(await axe(container)).toHaveNoViolations()
    })
  })

  describe('R102-2: inside a FormField the wrapper owns the messages', () => {
    it('renders none of its own lines and links only the wrapper ids', () => {
      const { container } = render(
        <FormField label="Amount" type="default" helper="Up to RM 100">
          <Field error="own error" helper="own helper" />
        </FormField>,
      )
      const lines = container.querySelectorAll('.mn-field-message')
      expect(lines).toHaveLength(1)
      expect(lines[0].textContent).toBe('Up to RM 100')
      expect(container.querySelector('.mn-field-group')).toBeNull()
      const input = screen.getByRole('textbox', { name: 'Amount' })
      expect(input.getAttribute('aria-describedby')).toBe(lines[0].id)
      expect(container.textContent).not.toContain('own error')
      expect(container.textContent).not.toContain('own helper')
    })

    it('does not mark the input invalid from its own error prop', () => {
      render(
        <FormField label="Amount" type="default">
          <Field error="own error" />
        </FormField>,
      )
      expect(screen.getByRole('textbox', { name: 'Amount' })).not.toHaveAttribute('aria-invalid')
    })

    it('renders exactly what it renders without its own message props', () => {
      const withProps = renderToStaticMarkup(
        <FormField label="Amount" type="default" error="Enter an amount">
          <Field sizing="fill" error="own error" helper="own helper" />
        </FormField>,
      )
      const without = renderToStaticMarkup(
        <FormField label="Amount" type="default" error="Enter an amount">
          <Field sizing="fill" />
        </FormField>,
      )
      expect(withProps).toBe(without)
    })

    it('keeps a caller aria-describedby first, before the wrapper ids', () => {
      const { container } = render(
        <FormField label="Amount" type="default" error="Enter an amount">
          <Field ariaDescribedBy="outside-hint" />
        </FormField>,
      )
      const errorId = container.querySelector('.mn-field-message')!.id
      expect(screen.getByRole('textbox', { name: 'Amount' })).toHaveAttribute('aria-describedby', `outside-hint ${errorId}`)
    })
  })

  describe('CSS: the wrapper is the DS Input frame without its label', () => {
    it('stacks the box and the line with a Scale/100 gap, items at the start', () => {
      expect(declaration(RULES, '.mn-field-group', 'display')).toBe('flex')
      expect(declaration(RULES, '.mn-field-group', 'flex-direction')).toBe('column')
      expect(declaration(RULES, '.mn-field-group', 'align-items')).toBe('flex-start')
      expect(declaration(RULES, '.mn-field-group', 'gap')).toBe('var(--brand-scale-100)')
    })

    it('hugs a fixed box and fills like .mn-field--fill', () => {
      expect(declaration(RULES, '.mn-field-group', 'width')).toBe('min-content')
      expect(declaration(RULES, '.mn-field-group--fill', 'width')).toBe(declaration(RULES, '.mn-field--fill', 'width'))
      expect(declaration(RULES, '.mn-field-group--fill', 'flex')).toBe(declaration(RULES, '.mn-field--fill', 'flex'))
    })

    it('holds the box at its content height on the column axis', () => {
      expect(declaration(RULES, '.mn-field-group > .mn-field', 'flex')).toBe('none')
    })
  })
})

import React from 'react'

/* Gate 115 (v2.18.0) — the v2.17.0 render paths of OverlayHeader and Sheet that
   the omitted-prop guard pins (R115-T2). Not a test file (no `.test.` in the
   name), so vitest does not collect it. Components are passed in, so the same
   list can be rendered against the v2.17.0 tree to mint the pins. Every Sheet
   case passes an explicit `id`, so no `useId` value (which depends on what the
   file rendered before) reaches the markup. */

type AnyComponent = React.ComponentType<Record<string, unknown>>
export type PinCase = { name: string; el: React.ReactElement<Record<string, unknown>> }
const noop = () => {}

export function overlayHeaderCases(OverlayHeader: AnyComponent, Icon: AnyComponent): PinCase[] {
  const out: PinCase[] = []
  const mark = <Icon name="logo_monarch" size="l" />
  const titles: Record<string, string | undefined> = {
    none: undefined,
    short: 'Select a Merchant',
    long: 'A very long overlay title that will certainly need to truncate at phone width',
  }
  for (const [tk, title] of Object.entries(titles))
    for (const tl of [false, true])
      for (const ld of [false, true])
        for (const tr of [false, true])
          for (const back of [false, true])
            for (const close of [false, true])
              out.push({
                name: `title=${tk} tl=${+tl} lead=${+ld} trail=${+tr} back=${+back} close=${+close}`,
                el: (
                  <OverlayHeader
                    title={title}
                    titleId={title ? 'oh-title' : undefined}
                    titleLeading={tl ? mark : undefined}
                    leading={ld ? <span className="probe-leading">L</span> : undefined}
                    trailing={tr ? <a href="#reset">Reset</a> : undefined}
                    onBack={back ? noop : undefined}
                    onClose={close ? noop : undefined}
                  />
                ),
              })
  out.push({
    name: 'labels + id + className',
    el: <OverlayHeader title="T" onBack={noop} onClose={noop} backLabel="Go back" closeLabel="Dismiss" id="oh" className="x" />,
  })
  return out
}

export function sheetCases(Sheet: AnyComponent, Icon: AnyComponent, Link: AnyComponent): PinCase[] {
  const base = { isOpen: true, onClose: noop, id: 'sh' }
  const body = <p>Body</p>
  return [
    { name: 'title + close', el: <Sheet {...base} title="Add a note">{body}</Sheet> },
    { name: 'title, no close', el: <Sheet {...base} title="Add a note" showCloseButton={false}>{body}</Sheet> },
    { name: 'headerIconLeft', el: <Sheet {...base} title="Filters" headerIconLeft={<Icon name="filter_list" size="l" />}>{body}</Sheet> },
    { name: 'headerAction', el: <Sheet {...base} title="Filters" headerAction={<Link label="Reset" onClick={noop} />}>{body}</Sheet> },
    { name: 'onBack', el: <Sheet {...base} title="Category" onBack={noop} backLabel="Back to form">{body}</Sheet> },
    { name: 'headerless', el: <Sheet {...base} ariaLabel="Choose a source">{body}</Sheet> },
    { name: 'actions + fill + flush', el: <Sheet {...base} title="Pick" sizing="fill" contentPadding="none" actions={<button type="button">Done</button>}>{body}</Sheet> },
    { name: 'no home indicator + className', el: <Sheet {...base} title="T" showHomeIndicator={false} className="x">{body}</Sheet> },
  ]
}

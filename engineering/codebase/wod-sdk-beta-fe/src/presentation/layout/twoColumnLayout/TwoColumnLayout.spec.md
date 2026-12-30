# TwoColumnLayout

Renders a two-pane layout — fixed-width aside + flexible main, stacked below `breakpoint`.

Source: [TwoColumnLayout.vue](TwoColumnLayout.vue).

Public import: `import { TwoColumnLayout } from '@wod-sdk-beta/fe/presentation/layout';`.

## Contract

- Compose using the props, slots and events below. Preserve the rendered element’s native semantics and provide the required content/data.
- By default both panes are neutral `div`s: inside an app shell the layout adds no second `main` and no unnamed `aside`. Below `breakpoint` the aside spans the full width above the main pane.
- `asideWidth` reaches the aside as `--two-column-aside-width`, which the stacked aside overrides with the full width.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.

## Props

| Prop | Type | Required | Default | Meaning |
|---|---|---|---|---|
| `asideWidth` | `SizeValue` | no | `'16rem'` | The aside width from `breakpoint` up, a CSS length or a pixel number. |
| `asideSide` | `InlineSide` | no | `Align.Start` | The side the aside sits on, mirrored in right-to-left. Default `start`. |
| `gap` | `Gap` | no | `Gap.Step6` | The gap between the aside and the main pane. |
| `breakpoint` | `Breakpoint` | no | `Breakpoint.Md` | The panes sit side by side from this breakpoint and stack below it, aside first. |
| `asideAs` | `Extract<HtmlElement, 'div' \| 'aside'>` | no | `'div'` | The aside's element: a neutral `div`, or the `aside` landmark. |
| `mainAs` | `Extract<HtmlElement, 'div' \| 'main'>` | no | `'div'` | The main pane's element: a neutral `div`, or the `main` landmark (one per page, so not inside an app shell). |
| `asideLabel` | `string` | no | none | The accessible name of the aside. Applied only when `asideAs` is `'aside'`. |

## Emits

None declared.

## Slots

| Slot | Signature | Meaning |
|---|---|---|
| `aside` | `aside(): unknown;` | The sidebar / aside content. |
| `default` | `default(): unknown;` | The main content. |

## Exposed handle

`{ el }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Focused tests: [TwoColumnLayout.dom.test.ts](../../../../tests/unit/presentation/layout/TwoColumnLayout.dom.test.ts) and [TwoColumnLayout.browser.test.ts](../../../../tests/unit/presentation/layout/TwoColumnLayout.browser.test.ts).
- Public render fixture: [LayoutExamples.ts](../../../../apps/playground/src/gallery/fixtures/LayoutExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.

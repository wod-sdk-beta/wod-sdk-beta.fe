# DiffViewer

Renders a line-level diff in split or unified columns, from its own LCS pass.

Source: [DiffViewer.vue](DiffViewer.vue).

Public import: `import { DiffViewer } from '@wod-sdk-beta/fe/presentation/display';`.

## Contract

- Rows carry `data-state` (`unchanged`, `added`, `removed`); in `split` a removed line shares its row with the added line that follows it.
- A missing `before` or `after` reads as an empty text.
- `class` merges with the box's classes; every other attribute goes to the root element.

## Difference algorithm

The internal Hirschberg LCS pass uses linear working memory; worst-case time remains quadratic.
Common prefixes/suffixes and disjoint line sets skip the expensive pass. Both input texts and
one-based line numbers reconstruct exactly; an optimal tie may select a different unchanged occurrence.
Rendering remains eager, so very large diffs still need application-level paging or a future virtual view.
Regression: `tests/unit/presentation/display/DiffAndWaveform.dom.test.ts`.

## Props

| Prop | Type | Required | Default | Meaning |
|---|---|---|---|---|
| `before` | `string` | yes | `''` | The original text. |
| `after` | `string` | yes | `''` | The modified text. |
| `view` | `DiffView` | no | `DiffView.Split` | Side-by-side columns (`Split`) or one interleaved column (`Unified`). |
| `beforeLabel` | `string \| number` | no | `'Before'` | The label of the original text; rich content goes in the `beforeLabel` slot. |
| `afterLabel` | `string \| number` | no | `'After'` | The label of the modified text; rich content goes in the `afterLabel` slot. |
| `showStats` | `boolean` | no | `true` | Shows the header with the labels and the added and removed counts. |

## Emits

None declared.

## Slots

| Slot | Signature | Meaning |
|---|---|---|
| `beforeLabel` | `beforeLabel?(): unknown;` | The before-label override, when a plain string is not enough. |
| `afterLabel` | `afterLabel?(): unknown;` | The after-label override, when a plain string is not enough. |

## Exposed handle

`{ el }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Public render fixture: [DisplayExamples.ts](../../../../apps/playground/src/gallery/fixtures/DisplayExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Focused test references: [DiffViewer.dom.test.ts](../../../../tests/unit/presentation/display/DiffViewer.dom.test.ts), [DisplayRequiredProps.dom.test.ts](../../../../tests/unit/presentation/display/DisplayRequiredProps.dom.test.ts). Consult the named test assertions for the behavior actually covered.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.

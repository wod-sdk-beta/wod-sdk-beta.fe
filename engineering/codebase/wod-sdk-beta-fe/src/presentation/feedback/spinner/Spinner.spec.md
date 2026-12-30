# Spinner

Renders an indeterminate spinning circle plus a visually hidden label for screen readers.

Source: [Spinner.vue](Spinner.vue).

Public import: `import { Spinner } from '@wod-sdk-beta/fe/presentation/feedback';`.

## Contract

- The spinner is one `role="status"` with a hidden label. `isDecorative` renders neither the role nor the label (the wrapper is `aria-hidden`), for a spinner inside a region that already announces itself: [LoadingState](../loadingState/LoadingState.vue), [LoadingOverlay](../loadingOverlay/LoadingOverlay.vue) and [InlineSpinner](../inlineSpinner/InlineSpinner.vue) use it. Tested in [LoadingRegions.dom.test.ts](../../../../tests/unit/presentation/feedback/LoadingRegions.dom.test.ts).
- Compose using the props, slots and events below. Preserve the rendered element’s native semantics and provide the required content/data.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.

## Props

| Prop | Type | Required | Default | Meaning |
|---|---|---|---|---|
| `size` | `Size` | no | `md` | The diameter step. |
| `tone` | `SpinnerTone` | no | `default` | The color tone. |
| `label` | `string` | no | `'Loading'` | The accessible label. Default `"Loading"`. Ignored when `isDecorative`. |
| `isDecorative` | `boolean` | no | `false` | The decoration mode: no `role` and no hidden label, for a spinner inside a region that already says it is loading. |

## Emits

None declared.

## Slots

None declared.

## Exposed handle

`{ el }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Public render fixture: [FeedbackExamples.ts](../../../../apps/playground/src/gallery/fixtures/FeedbackExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.

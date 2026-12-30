# LoadingOverlay

Renders a scrim and centered spinner that block interaction with a region during a long task.

Source: [LoadingOverlay.vue](LoadingOverlay.vue).

Public import: `import { LoadingOverlay } from '@wod-sdk-beta/fe/presentation/feedback';`.

## Contract

- The scrim is the one `role="status"` region; its spinner is decorative and the caption is the announcement, so "Loading" is said once. A blanked caption leaves one hidden `Loading` (`LoadingOverlay.loading`).
- Compose using the props, slots and events below. Preserve the rendered element’s native semantics and provide the required content/data.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.

## Props

| Prop | Type | Required | Default | Meaning |
|---|---|---|---|---|
| `isOpen` | `boolean` | no | `true` | The mount state. Default `true`. |
| `label` | `string` | no | `'Loading…'` | The caption under the spinner. Rich content → the `label` slot. |
| `isInline` | `boolean` | no | `false` | Scopes the scrim to a `position: relative` parent instead of the viewport. |
| `isBlurred` | `boolean` | no | `false` | Blurs what the scrim covers. |
| `spinnerSize` | `Size` | no | `Size.Lg` | The spinner diameter step. |
| `spinnerTone` | `SpinnerTone` | no | `SpinnerTone.Primary` | The spinner color tone. Default `primary`. |

## Emits

None declared.

## Slots

| Slot | Signature | Meaning |
|---|---|---|
| `default` | `default?(): unknown;` | Extra content below the caption. |
| `label` | `label?(): unknown;` | The caption under the spinner. Falls back to the `label` prop. |

## Exposed handle

`{ el }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Public render fixture: [FeedbackExamples.ts](../../../../apps/playground/src/gallery/fixtures/FeedbackExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.

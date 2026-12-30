# ToastSimple

Renders the atomic toast card — a single tone-driven notification around free-form children.

Source: [ToastSimple.vue](ToastSimple.vue).

Public import: `import { ToastSimple } from '@wod-sdk-beta/fe/presentation/feedback';`.

## Contract

- The `severity` names the surface tone as it is; `role="status"` and `aria-live="polite"` are the live region, and a caller's `role` wins.
- Compose using the props, slots and events below. Preserve the rendered element’s native semantics and provide the required content/data.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.

## Props

| Prop | Type | Required | Default | Meaning |
|---|---|---|---|---|
| `severity` | `Severity` | no | `'neutral'` | The semantic severity palette. |

## Emits

None declared.

## Slots

| Slot | Signature | Meaning |
|---|---|---|
| `default` | `default?(): unknown;` | The toast content. |

## Exposed handle

`{ el }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Public render fixture: [FeedbackExamples.ts](../../../../apps/playground/src/gallery/fixtures/FeedbackExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.

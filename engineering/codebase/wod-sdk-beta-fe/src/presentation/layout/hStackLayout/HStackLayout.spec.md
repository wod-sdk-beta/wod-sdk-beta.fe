# HStackLayout

Renders a `StackLayout` locked to `direction="row"` — children laid out left to right.

Source: [HStackLayout.vue](HStackLayout.vue).

Public import: `import { HStackLayout } from '@wod-sdk-beta/fe/presentation/layout';`.

## Contract

- A `StackLayout` laid out as a row: every other `StackLayout` prop, and every attribute, reaches it.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.

## Props

No declared props.

## Emits

None declared.

## Slots

| Slot | Signature | Meaning |
|---|---|---|
| `default` | `default?(): unknown;` | The children laid out left to right. |

## Exposed handle

`{ el }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Public render fixture: [LayoutExamples.ts](../../../../apps/playground/src/gallery/fixtures/LayoutExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.

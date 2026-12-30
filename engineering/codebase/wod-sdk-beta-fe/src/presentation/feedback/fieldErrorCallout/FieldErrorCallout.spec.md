# FieldErrorCallout

Renders an invalid control's error copy — every merged context error, or one hand-written override.

Source: [FieldErrorCallout.vue](FieldErrorCallout.vue).

Public import: `import { FieldErrorCallout } from '@wod-sdk-beta/fe/presentation/feedback';`.

## Contract

- A default slot that arrives after mount shows, registers with the field for `aria-describedby`, and leaves with its content.
- Compose using the props, slots and events below. Preserve the rendered element’s native semantics and provide the required content/data.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.

## Props

| Prop | Type | Required | Default | Meaning |
|---|---|---|---|---|
| `id` | `string` | no | — | The node's own id. An explicit id detaches it from the context's `errorId`, so the control's `aria-describedby` stops referencing it. |
| `message` | `string \| number` | no | — | The single hand-written message — the scalar half of the default slot. Set it (or fill the default slot) to override the context's `errors`. |

## Emits

None declared.

## Slots

| Slot | Signature | Meaning |
|---|---|---|
| `default` | `default?(): unknown;` | The hand-written message, overriding the context's errors. Falls back to the `message` prop. |

## Exposed handle

`{ el: root }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Public render fixture: [FormsExamples.ts](../../../../apps/playground/src/gallery/fixtures/FormsExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.

## Behavior

- The error paragraph carries no live role: the control's `aria-describedby` already reads it, and N invalid fields must not open N assertive regions. Announce once per submit from the form, or move focus to the first invalid control. A caller can still pass `role`.

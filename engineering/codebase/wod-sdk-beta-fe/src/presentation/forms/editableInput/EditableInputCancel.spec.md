# EditableInputCancel

Renders the discard button, shown only while editing, that drops the draft and leaves edit mode.

Source: [EditableInputCancel.vue](EditableInputCancel.vue).

Public import: `import { EditableInputCancel } from '@wod-sdk-beta/fe/presentation/forms';`.

## Contract

- Mount within the owner supplying `useEditableContext`; a compound part is not an independent root.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.

## Props

No declared props.

## Emits

None declared.

## Slots

| Slot | Signature | Meaning |
|---|---|---|
| `default` | `default?(): unknown` | The button content, a cross icon by default. |

## Exposed handle

`{ el }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Public render fixture: [FormsExamples.ts](../../../../apps/playground/src/gallery/fixtures/FormsExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.

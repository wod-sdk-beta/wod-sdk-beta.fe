# EditableInputInput

Renders the edit-mode input, shown only while editing, focused with the caret at the end on entry.

Source: [EditableInputInput.vue](EditableInputInput.vue).

Public import: `import { EditableInputInput } from '@wod-sdk-beta/fe/presentation/forms';`.

## Contract

- Mount within the owner supplying `useEditableContext`; a compound part is not an independent root.
- The input has the name of the root, its `aria-label` or the label of its `Field`, unless it has a name of its own.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.

## Props

| Prop | Type | Required | Default | Meaning |
|---|---|---|---|---|
| `size` | `InputSize` | no | — | The control size. |
| `isInvalid` | `boolean` | no | `undefined` | Draws the invalid surface and sets `aria-invalid`. Falls back to the surrounding field's `isInvalid`. |

## Emits

None declared.

## Slots

None declared.

## Exposed handle

`{ el: ctx.inputEl }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Public render fixture: [FormsExamples.ts](../../../../apps/playground/src/gallery/fixtures/FormsExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.

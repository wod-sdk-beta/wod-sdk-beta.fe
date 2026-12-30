# SortableGroupMoveButton

Renders a button that moves its item one place, for readers who do not drag.

Source: [SortableGroupMoveButton.vue](SortableGroupMoveButton.vue).

Public import: `import { SortableGroupMoveButton } from '@wod-sdk-beta/fe/presentation/forms';`.

## Contract

- Used inside a `SortableGroupItem`; disabled at the end it points to, and while the list is locked.
- An unstyled button: every attribute goes to it.

## Props

| Prop        | Type            | Required | Default | Meaning                                                                                           |
| ----------- | --------------- | -------- | ------- | ------------------------------------------------------------------------------------------------- |
| `direction` | `StepDirection` | yes      | —       | The direction the item moves in.                                                                  |
| `label`     | `string`        | no       | —       | The button's text and accessible name. Default `"Move item up"` or `"Move item down"`, localized. |

## Emits

None declared.

## Slots

| Slot      | Props | Meaning                                       |
| --------- | ----- | --------------------------------------------- |
| `default` | —     | Replaces the text; the accessible name stays. |

## Exposed handle

None.

## Verification

- Public render fixture: [FormsExamples.ts](../../../../apps/playground/src/gallery/fixtures/FormsExamples.ts). It covers rendering on the client and the server only.
- Behaviour: [SortableGroup.dom.test.ts](../../../../tests/unit/presentation/forms/SortableGroup.dom.test.ts), [EditingBehavior.dom.test.ts](../../../../tests/unit/presentation/forms/EditingBehavior.dom.test.ts).

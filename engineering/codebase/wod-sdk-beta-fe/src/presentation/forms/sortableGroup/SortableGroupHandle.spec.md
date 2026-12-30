# SortableGroupHandle

Renders the handle of a sortable item: it starts the drag, and Arrow Up or Down moves the item one place.

Source: [SortableGroupHandle.vue](SortableGroupHandle.vue).

Public import: `import { SortableGroupHandle } from '@wod-sdk-beta/fe/presentation/forms';`.

## Contract

- Used inside a `SortableGroupItem`. A press makes the item draggable; Arrow Up and Down move it one place. Disabled while the list is locked.
- A `keydown` listener of the caller keeps a key with `preventDefault()`.

## Props

None declared.

## Emits

None declared.

## Slots

| Slot      | Props | Meaning             |
| --------- | ----- | ------------------- |
| `default` | —     | The handle's glyph. |

## Exposed handle

`{ el }`: the rendered button.

## Verification

- Public render fixture: [FormsExamples.ts](../../../../apps/playground/src/gallery/fixtures/FormsExamples.ts). It covers rendering on the client and the server only.
- Behaviour: [SortableGroup.dom.test.ts](../../../../tests/unit/presentation/forms/SortableGroup.dom.test.ts), [PickerSafety.dom.test.ts](../../../../tests/unit/presentation/forms/PickerSafety.dom.test.ts).

# SortableGroupItem

Renders one item of a sortable list, draggable only while its handle is pressed.

Source: [SortableGroupItem.vue](SortableGroupItem.vue).

Public import: `import { SortableGroupItem } from '@wod-sdk-beta/fe/presentation/forms';`.

## Contract

- Used inside a `SortableGroup`.
- `data-dragging` marks the dragged item and `data-over` the one under it.

## Props

| Prop    | Type     | Required | Default | Meaning                                  |
| ------- | -------- | -------- | ------- | ---------------------------------------- |
| `index` | `number` | yes      | —       | The item's place in the list, from zero. |

## Emits

None declared.

## Slots

| Slot      | Props | Meaning                                             |
| --------- | ----- | --------------------------------------------------- |
| `default` | —     | The item's content, with its `SortableGroupHandle`. |

## Exposed handle

`{ el }`: the rendered item.

## Verification

- Public render fixture: [FormsExamples.ts](../../../../apps/playground/src/gallery/fixtures/FormsExamples.ts). It covers rendering on the client and the server only.
- Behaviour: [SortableGroup.dom.test.ts](../../../../tests/unit/presentation/forms/SortableGroup.dom.test.ts).

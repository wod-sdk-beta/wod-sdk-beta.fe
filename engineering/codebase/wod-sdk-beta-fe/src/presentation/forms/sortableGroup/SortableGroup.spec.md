# SortableGroup

Renders a list the reader reorders by dragging a handle, by the handle's arrow keys or by move buttons.

Source: [SortableGroup.vue](SortableGroup.vue).

Public import: `import { SortableGroup } from '@wod-sdk-beta/fe/presentation/forms';`.

## Contract

- The caller owns the order: a move emits `reorder` with both indices, never one outside the list.
- An item drags by its handle only, so the controls inside it stay usable. A list inside an item sorts by itself.
- A moved item keeps the focus of its handle or button; a button the move disables hands it to the item's first other one.
- Disabled or read-only, by its own prop or the surrounding form control, no item moves by any path.
- The hooks `useSortableRoot` and `useSortableItem` are internal: the barrel does not export them, nor their context types. A list is built from the parts below.

## Props

| Prop         | Type      | Required | Default | Meaning                                                                                        |
| ------------ | --------- | -------- | ------- | ---------------------------------------------------------------------------------------------- |
| `isDisabled` | `boolean` | no       | —       | Disables the handles and the move buttons. Falls back to the surrounding field's `isDisabled`. |
| `isReadOnly` | `boolean` | no       | —       | Keeps the items in their order. Falls back to the surrounding field's `isReadOnly`.            |

## Emits

| Event     | Payload                      | Meaning                                                                         |
| --------- | ---------------------------- | ------------------------------------------------------------------------------- |
| `reorder` | `[from: number, to: number]` | Fires when the reader moves an item; the owner puts the item at `from` to `to`. |

## Slots

| Slot      | Props | Meaning                       |
| --------- | ----- | ----------------------------- |
| `default` | —     | The `SortableGroupItem` rows. |

## Parts

[SortableGroupItem](SortableGroupItem.spec.md) rows with a [SortableGroupHandle](SortableGroupHandle.spec.md) or [SortableGroupMoveButton](SortableGroupMoveButton.spec.md)s.

## Exposed handle

`{ el }`: the rendered root.

## Verification

- Public render fixture: [FormsExamples.ts](../../../../apps/playground/src/gallery/fixtures/FormsExamples.ts). It covers rendering on the client and the server only.
- Behaviour: [SortableGroup.dom.test.ts](../../../../tests/unit/presentation/forms/SortableGroup.dom.test.ts), [PickerSafety.dom.test.ts](../../../../tests/unit/presentation/forms/PickerSafety.dom.test.ts) (abandoned drags), [Editors.browser.test.ts](../../../../tests/unit/presentation/forms/Editors.browser.test.ts) (focus).

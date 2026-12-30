# TransferPicker

Renders two lists, the available options and the selected ones, with buttons that move options across.

Source: [TransferPicker.vue](TransferPicker.vue).

Public import: `import { TransferPicker } from '@wod-sdk-beta/fe/presentation/forms';`.

## Contract

- The value is the set of values in the selected list, in its order. Moved ones go to the end.
- The available list shows every option not in the value, in the order of `options`. A value no option has is kept and not shown.
- Each list is a multiple `ListboxPicker` named by its heading; what is checked there is not part of the value. The buttons move the checked options or every one, and disable when nothing would move. A double click moves one option.
- A disabled option never moves. With `isSearchable` a move takes only the options in sight.
- A move button with nothing to move is disabled. The one that holds the focus as it runs out is `aria-disabled` until the focus leaves, so the keyboard keeps its place.
- A read-only picker moves nothing and keeps both lists and their searches in reach; it is described as "Read only", since a `group` has no `aria-readonly`.
- Attributes and `class` reach the group around both lists.
- The flags, the id, the label and the messages fall back to the surrounding `Field`; a prop, `false` included, wins.
- With a `name` the value submits in a hidden input: once per selected value, so an empty set submits nothing. `form` names the form it belongs to, a disabled picker submits nothing and a read-only one keeps its value. A form reset asks for the default back.

## Props

| Prop             | Type                                       | Required | Default                  | Meaning                                                                                           |
| ---------------- | ------------------------------------------ | -------- | ------------------------ | ------------------------------------------------------------------------------------------------- |
| `options`        | `ReadonlyArray<TOption & PickerOption<T>>` | yes      | —                        | Every option, in the order the available list shows them.                                         |
| `modelValue`     | `ReadonlyArray<T>`                         | no       | —                        | The values in the selected list, controlled. The `v-model` binding target.                        |
| `defaultValue`   | `ReadonlyArray<T>`                         | no       | —                        | The initial values when uncontrolled.                                                             |
| `sourceLabel`    | `string`                                   | no       | `"Available"`, localized | The available list's heading.                                                                     |
| `targetLabel`    | `string`                                   | no       | `"Selected"`, localized  | The selected list's heading.                                                                      |
| `isSearchable`   | `boolean`                                  | no       | `false`                  | Whether each list has a search box.                                                               |
| `isDisabled`     | `boolean`                                  | no       | —                        | The disabled state. Falls back to the surrounding field's state.                                  |
| `isReadOnly`     | `boolean`                                  | no       | —                        | Prevents changes while keeping the values submitted. Falls back to the surrounding field's state. |
| `isInvalid`      | `boolean`                                  | no       | —                        | The invalid state. Falls back to the surrounding field's state.                                   |
| `id`             | `string`                                   | no       | —                        | The group's id. Auto-filled from `Field` context when omitted.                                    |
| `name`           | `string`                                   | no       | —                        | The name submitted with the form, once per selected value.                                        |
| `serializeValue` | `(value: T) => string`                     | no       | `String(value)`          | Writes a value for the form.                                                                      |

## Emits

| Event               | Payload                      | Meaning                                                                                                  |
| ------------------- | ---------------------------- | -------------------------------------------------------------------------------------------------------- |
| `update:modelValue` | `[values: ReadonlyArray<T>]` | Fires when the reader moves options across, with the selected values in their order: the `v-model` half. |

## Slots

| Slot     | Signature                                                          | Meaning                                                 |
| -------- | ------------------------------------------------------------------ | ------------------------------------------------------- |
| `option` | `option?(props: { option: TOption; side: TransferSide }): unknown` | Replaces the content of an option's row in either list. |

## Exposed handle

No explicit exposed handle.

## Verification

- [TransferPicker.dom.test.ts](../../../../tests/unit/presentation/forms/TransferPicker.dom.test.ts), [OptionPickerDefects.dom.test.ts](../../../../tests/unit/presentation/forms/OptionPickerDefects.dom.test.ts).
- Render fixture: [FormsExamples.ts](../../../../apps/playground/src/gallery/fixtures/FormsExamples.ts).

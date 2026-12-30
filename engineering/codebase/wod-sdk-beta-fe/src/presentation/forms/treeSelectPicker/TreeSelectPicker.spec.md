# TreeSelectPicker

Renders a trigger that opens a tree of options and shows the picked leaf.

Source: [TreeSelectPicker.vue](TreeSelectPicker.vue) · [TreeSelectPickerNode.vue](TreeSelectPickerNode.vue) (one option, internal).

Public import: `import { TreeSelectPicker } from '@wod-sdk-beta/fe/presentation/forms';`.

## Contract

- `options` are `PickerOptionNode`s: `PickerOption`s with `children`. One with children is a branch, which opens and closes and cannot be picked. A disabled one does neither.
- The value is the picked leaf's `value`, or `null`. A pick closes the popover.
- The popover and its tree take the name of the control. It holds a `TreeViewer`, with its keyboard, and opens with the branches above the picked leaf expanded.
- The trigger shows the leaf's label, or its path with `showPath`. A value no leaf has shows as it is.
- Attributes and `class` reach the trigger, or the box around it while `isClearable`.
- The flags, the id, the label and the messages fall back to the surrounding `Field`; a prop, `false` included, wins.
- With a `name` the value submits in a hidden input: the leaf's value, and an empty string for none. `form` names the form it belongs to, a disabled picker submits nothing and a read-only one keeps its value. A form reset asks for the default back.

## Props

| Prop           | Type                              | Required | Default                        | Meaning                                                                                           |
| -------------- | --------------------------------- | -------- | ------------------------------ | ------------------------------------------------------------------------------------------------- |
| `options`      | `ReadonlyArray<PickerOptionNode>` | yes      | —                              | The top level of the tree. An option with children is a branch, which opens and cannot be picked. |
| `modelValue`   | `string \| null`                  | no       | —                              | The picked leaf's value, controlled. The `v-model` binding target; `null` picks nothing.          |
| `defaultValue` | `string \| null`                  | no       | —                              | The initial leaf when uncontrolled.                                                               |
| `showPath`     | `boolean`                         | no       | `false`                        | Whether the trigger shows the leaf's full path, as `Europe / France / Paris`.                     |
| `placeholder`  | `string`                          | no       | `"Pick an item"`, localized    | The trigger text with nothing picked.                                                             |
| `size`         | `InputSize`                       | no       | `md`                           | The trigger size.                                                                                 |
| `id`           | `string`                          | no       | —                              | The trigger's id. Auto-filled from `Field` context when omitted.                                  |
| `isDisabled`   | `boolean`                         | no       | —                              | The disabled state. Falls back to the surrounding field's state.                                  |
| `isReadOnly`   | `boolean`                         | no       | —                              | Prevents changes while keeping the value submitted. Falls back to the surrounding field's state.  |
| `isRequired`   | `boolean`                         | no       | —                              | The required state. Falls back to the surrounding field's state.                                  |
| `isInvalid`    | `boolean`                         | no       | —                              | The invalid state. Falls back to the surrounding field's state.                                   |
| `isClearable`  | `boolean`                         | no       | `false`                        | Whether a × button over the trigger sets the value back to `null`.                                |
| `clearLabel`   | `string`                          | no       | `"Clear selection"`, localized | The × button's accessible name.                                                                   |
| `name`         | `string`                          | no       | —                              | The hidden input name; the leaf value ships with the form.                                        |

## Emits

| Event               | Payload                   | Meaning                                                                                |
| ------------------- | ------------------------- | -------------------------------------------------------------------------------------- |
| `update:modelValue` | `[value: string \| null]` | Fires when the reader picks a leaf, or clears the value to `null`: the `v-model` half. |

## Slots

None declared.

## Exposed handle

No explicit exposed handle.

## Verification

- [TreeSelectPicker.dom.test.ts](../../../../tests/unit/presentation/forms/TreeSelectPicker.dom.test.ts).
- Render fixture: [FormsExamples.ts](../../../../apps/playground/src/gallery/fixtures/FormsExamples.ts).

# CascaderPicker

Renders a trigger that opens columns side by side, one per level, and shows the picked path.

Source: [CascaderPicker.vue](CascaderPicker.vue).

Public import: `import { CascaderPicker } from '@wod-sdk-beta/fe/presentation/forms';`.

## Contract

- `options` are `PickerOptionNode`s: `PickerOption`s with `children`. One with children opens a column and cannot be picked. A disabled one does neither.
- The value is the picked path, root first (`['europe', 'france', 'paris']`), or `null`. Values are unique among siblings only.
- Each column is a `listbox`: the first is named after the control, like the popover, and the others by their branch.
- A click, Enter, Space or the inward arrow opens a branch's column, and the keys move the focus into it. Picking a leaf sets the path and closes the popover.
- The vertical arrows, Home and End walk a column and the outward arrow goes back one; inward and outward mirror in a right-to-left layout.
- The popover opens on the picked path. The trigger joins the labels with `separator`; a path that no longer resolves shows its values.
- Attributes and `class` reach the trigger, or the box around it while `isClearable`.
- The flags, the id, the label and the messages fall back to the surrounding `Field`; a prop, `false` included, wins.
- With a `name` the value submits in a hidden input: one entry per value of the path, root first, and one empty entry for none. `form` names the form it belongs to, a disabled picker submits nothing and a read-only one keeps its value. A form reset asks for the default back.

## Props

| Prop           | Type                              | Required | Default                        | Meaning                                                                                                |
| -------------- | --------------------------------- | -------- | ------------------------------ | ------------------------------------------------------------------------------------------------------ |
| `options`      | `ReadonlyArray<PickerOptionNode>` | yes      | —                              | The first column's options. One with children opens another column and cannot be picked itself.        |
| `modelValue`   | `ReadonlyArray<string> \| null`   | no       | —                              | The picked path of values, root first, controlled. The `v-model` binding target; `null` picks nothing. |
| `defaultValue` | `ReadonlyArray<string> \| null`   | no       | —                              | The initial path when uncontrolled.                                                                    |
| `placeholder`  | `string`                          | no       | `"Pick an option"`, localized  | The trigger text with nothing picked.                                                                  |
| `separator`    | `string`                          | no       | `" / "`                        | The joiner between path labels on the trigger.                                                         |
| `size`         | `InputSize`                       | no       | `md`                           | The trigger size.                                                                                      |
| `id`           | `string`                          | no       | —                              | The trigger's id. Auto-filled from `Field` context when omitted.                                       |
| `isDisabled`   | `boolean`                         | no       | —                              | The disabled state. Falls back to the surrounding field's state.                                       |
| `isReadOnly`   | `boolean`                         | no       | —                              | Prevents changes while keeping the value submitted. Falls back to the surrounding field's state.       |
| `isRequired`   | `boolean`                         | no       | —                              | The required state. Falls back to the surrounding field's state.                                       |
| `isInvalid`    | `boolean`                         | no       | —                              | The invalid state. Falls back to the surrounding field's state.                                        |
| `isClearable`  | `boolean`                         | no       | `false`                        | Whether a × button over the trigger sets the value back to `null`.                                     |
| `clearLabel`   | `string`                          | no       | `"Clear selection"`, localized | The × button's accessible name.                                                                        |
| `name`         | `string`                          | no       | —                              | The hidden input name; each path value ships as its own entry, root first.                             |

## Emits

| Event               | Payload                                 | Meaning                                                                                                   |
| ------------------- | --------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `update:modelValue` | `[path: ReadonlyArray<string> \| null]` | Fires when the reader picks a leaf, with its path root first, or clears it to `null`: the `v-model` half. |

## Slots

None declared.

## Exposed handle

No explicit exposed handle.

## Verification

- [CascaderPicker.dom.test.ts](../../../../tests/unit/presentation/forms/CascaderPicker.dom.test.ts).
- Render fixture: [FormsExamples.ts](../../../../apps/playground/src/gallery/fixtures/FormsExamples.ts).

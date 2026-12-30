# ChoicePicker

Renders a closed control that opens a list to pick one string from, for a value that is always set; use [SelectPicker](../selectPicker/SelectPicker.spec.md) for an empty or clearable value, other value types, icons or groups, and [RadioGroup](../radioGroup/RadioGroup.spec.md) where every answer should stay visible.

Source: [ChoicePicker.vue](ChoicePicker.vue).

Public import: `import { ChoicePicker } from '@wod-sdk-beta/fe/presentation/forms';`.

## Contract

- A preset of `SelectPicker`, which draws the list, the search and the closed control. It adds a `note` to a row, a
  placeholder for a value no choice holds, and a shorter list in a low window.
- Controlled only: bind `v-model`. It emits a choice that differs from the held value and never an empty one, so the
  value stays what the parent gave.
- With a `placeholder`, a value no choice holds shows the placeholder; without one it shows as it is.
- `note` follows the label in the open list, muted; the closed control shows the label alone, and search and typeahead
  match the label, or `searchText`.
- `label` names the control and its panel through `aria-label`, inside a `Field` too; without it the field's label does.
- With a `name` the value submits in a hidden input, to the form around it or the one `form` names.
- A surrounding `Field` hands it the id, description, invalid, read-only and disabled state, as `SelectPicker` takes
  them. A short window (under 500px high) caps the list's height.
- Automatic attribute inheritance is disabled; `class` and the other attributes reach the trigger button.

## Props

| Prop              | Type                                        | Required | Default | Meaning                                                |
| ----------------- | ------------------------------------------- | -------- | ------- | ------------------------------------------------------ |
| `modelValue`      | `TValue`                                    | yes      | --      | The chosen value.                                      |
| `choices`         | `ReadonlyArray<ChoicePickerChoice<TValue>>` | yes      | --      | `{ value, label, searchText?, note? }`, in list order. |
| `label`           | `string`                                    | no       | Field   | What is being chosen; the accessible name.             |
| `size`            | `InputSize`                          | no       | `'md'`  | The size of the closed control.                        |
| `isDisabled`      | `boolean`                                   | no       | Field   | Blocks opening and picking.                            |
| `isReadOnly`      | `boolean`                                   | no       | Field   | Keeps the value and its focus, and blocks opening.     |
| `isRequired`      | `boolean`                                   | no       | Field   | The required state.                                    |
| `isInvalid`       | `boolean`                                   | no       | Field   | The invalid state.                                     |
| `id`              | `string`                                    | no       | Field   | The id of the closed control.                          |
| `name`            | `string`                                    | no       | --      | The name the form submits the value under.             |
| `isSearchable`    | `boolean`                                   | no       | `false` | A search box over the list.                            |
| `hasTriggerWidth` | `boolean`                                   | no       | `false` | The list takes the control's width.                    |
| `placeholder`     | `string`                                    | no       | --      | Shown while no choice holds the value.                 |

## Emits

| Event               | Signature                              | Meaning               |
| ------------------- | -------------------------------------- | --------------------- |
| `update:modelValue` | `'update:modelValue': [value: TValue]` | A newly picked value. |

## Slots

None.

## Exposed handle

No explicit exposed handle.

## Verification

- Public render fixture: [FormsExamples.ts](../../../../apps/playground/src/gallery/fixtures/FormsExamples.ts).
- Focused tests: [ChoicePicker.dom.test.ts](../../../../tests/unit/presentation/forms/ChoicePicker.dom.test.ts).

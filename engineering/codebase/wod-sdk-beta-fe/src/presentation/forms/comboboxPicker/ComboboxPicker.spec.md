# ComboboxPicker

Renders a text box that opens a list to pick one value from, narrowed by what is typed.

Source: [ComboboxPicker.vue](ComboboxPicker.vue).

Public import: `import { ComboboxPicker } from '@wod-sdk-beta/fe/presentation/forms';`.

## Contract

- With `options` the picker searches them: `<ComboboxPicker v-model="city" :options="cities" placeholder="Any city" />`. The list holds every option while the text is the picked label, else the ones that match; case, accents and apostrophe variants do not count.
- With `options` only a listed value can be picked. A search that ends without a pick returns to the picked label, an emptied box picks nothing (`null`), and a value or label that changes from outside updates the text, in a locked or an open box too, unless the reader has typed. Options that no longer hold the picked value, as a remote search returns them, leave the label last seen.
- Without `options` the caller filters its own `ComboboxPickerItem`s by `v-model:input-value`, and the text stays free: closing changes neither the text nor the value.
- The panel opens on focus, on a click, on the vertical arrows and while typing. It opens at the picked row, so Enter keeps the value; a search highlights the first match. Escape closes it; on a closed picker it empties the text and the value.
- Values are strings or numbers, compared by identity. `null` is none.
- With no default slot, attributes, `id` and `class` reach the box. `placeholder`, `size`, `noResultsLabel` and `placement` are defaults for the parts.
- Rows of its own go in groups with `ListboxPickerGroup`, `ListboxPickerSeparator` and `ListboxPickerEmpty`.
- A read-only box stays focusable with the native `readonly` and never opens.
- The flags, the id, the label and the messages fall back to the surrounding `Field`; a prop, `false` included, wins.
- With a `name` the value submits in a hidden input: the value and never the text, and an empty string for none. `form` names the form it belongs to, a disabled picker submits nothing and a read-only one keeps its value. A form reset asks for the default back; with `options` and no `defaultInputValue` the box then shows the label its value has now.

## Props

| Prop                   | Type                                       | Required | Default                   | Meaning                                                                                              |
| ---------------------- | ------------------------------------------ | -------- | ------------------------- | ---------------------------------------------------------------------------------------------------- |
| `options`              | `ReadonlyArray<TOption & PickerOption<T>>` | no       | —                         | The choices the box searches. Without them the caller filters its own rows, and the text stays free. |
| `modelValue`           | `T \| null`                                | no       | —                         | The picked value, controlled. The `v-model` binding target; `null` picks nothing.                    |
| `defaultValue`         | `T \| null`                                | no       | —                         | The initial value when uncontrolled.                                                                 |
| `inputValue`           | `string`                                   | no       | —                         | The text of the box, controlled. The `v-model:input-value` binding target.                           |
| `defaultInputValue`    | `string`                                   | no       | the picked option's label | The initial text when uncontrolled.                                                                  |
| `canFillInputOnSelect` | `boolean`                                  | no       | `true`                    | Whether a pick fills the box with the option's label.                                                |
| `isDisabled`           | `boolean`                                  | no       | —                         | The disabled state. Falls back to the surrounding field's state.                                     |
| `isReadOnly`           | `boolean`                                  | no       | —                         | Prevents changes while keeping the value submitted. Falls back to the surrounding field's state.     |
| `isRequired`           | `boolean`                                  | no       | —                         | The required state. Falls back to the surrounding field's state.                                     |
| `isInvalid`            | `boolean`                                  | no       | —                         | The invalid state. Falls back to the surrounding field's state.                                      |
| `id`                   | `string`                                   | no       | —                         | The box's id. Auto-filled from `Field` context when omitted.                                         |
| `name`                 | `string`                                   | no       | —                         | The hidden input name submitted with the form; the input carries the value, not the text.            |
| `open`                 | `boolean`                                  | no       | —                         | The panel's open state, controlled. The `v-model:open` binding target.                               |
| `defaultOpen`          | `boolean`                                  | no       | `false`                   | The initial open state when uncontrolled.                                                            |
| `placeholder`          | `string`                                   | no       | —                         | The text of the empty box.                                                                           |
| `size`                 | `InputSize`                                | no       | `md`                      | The size of the box.                                                                                 |
| `noResultsLabel`       | `string \| number`                         | no       | `"No results"`, localized | The text shown when no option holds the typed text.                                                  |
| `placement`            | `Placement`                                | no       | `bottom`                  | The side of the box the panel opens on.                                                              |

## Emits

| Event               | Payload              | Meaning                                                                                         |
| ------------------- | -------------------- | ----------------------------------------------------------------------------------------------- |
| `update:modelValue` | `[value: T \| null]` | Fires when the reader picks an option, or empties the box to `null`: the `v-model` half.        |
| `update:inputValue` | `[text: string]`     | Fires when the text of the box changes, by typing or by a pick: the `v-model:input-value` half. |
| `update:open`       | `[open: boolean]`    | Fires when the reader opens or closes the panel: the `v-model:open` half.                       |

## Slots

| Slot      | Signature                                      | Meaning                                                                                         |
| --------- | ---------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `default` | `default?(): unknown`                          | The parts, in place of the default ones: a `ComboboxPickerInput` and a `ComboboxPickerContent`. |
| `option`  | `option?(props: { option: TOption }): unknown` | Replaces the content of an option's row while `options` draw the list.                          |

## Exposed handle

`{ el }`: the text box.

## Verification

- [ComboboxPicker.dom.test.ts](../../../../tests/unit/presentation/forms/ComboboxPicker.dom.test.ts), [ComboboxPicker.browser.test.ts](../../../../tests/unit/presentation/forms/ComboboxPicker.browser.test.ts), [ChoiceValue.dom.test.ts](../../../../tests/unit/presentation/forms/ChoiceValue.dom.test.ts).
- Render fixture: [FormsExamples.ts](../../../../apps/playground/src/gallery/fixtures/FormsExamples.ts).

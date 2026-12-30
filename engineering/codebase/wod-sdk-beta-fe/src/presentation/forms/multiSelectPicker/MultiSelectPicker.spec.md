# MultiSelectPicker

Renders a control that opens a list to pick any number of values from, and shows the picked ones as tags.

Source: [MultiSelectPicker.vue](MultiSelectPicker.vue).

Public import: `import { MultiSelectPicker } from '@wod-sdk-beta/fe/presentation/forms';`.

## Contract

- The options, the search, the parts and the closed labels work as in [SelectPicker](../selectPicker/SelectPicker.spec.md): `<MultiSelectPicker v-model="labels" :options="options" aria-label="Labels" />`, or the parts in the default slot.
- The value is the set of picked values, in pick order and without repeats. A pick toggles one and keeps the panel open; Backspace on the closed control drops the last.
- With no default slot, attributes, `id` and `class` reach the closed control. `placeholder`, `size`, `maxVisible`, `isSearchable`, `searchPlaceholder`, `noResultsLabel` and `hasTriggerWidth` are defaults for the parts.
- The panel opens at the first picked row, and takes the name of the closed control with its list.
- A read-only control stays focusable with `aria-readonly`, never opens and hides the remove buttons.
- The flags, the id, the label and the messages fall back to the surrounding `Field`; a prop, `false` included, wins.
- With a `name` the value submits in a hidden input: once per picked value, so an empty set submits nothing. `form` names the form it belongs to, a disabled picker submits nothing and a read-only one keeps its value. A form reset asks for the default back.

## Props

| Prop                | Type                                       | Required | Default                   | Meaning                                                                                           |
| ------------------- | ------------------------------------------ | -------- | ------------------------- | ------------------------------------------------------------------------------------------------- |
| `options`           | `ReadonlyArray<TOption & PickerOption<T>>` | no       | —                         | The choices. With no default slot they are the rows; with one they only label the closed control. |
| `modelValue`        | `ReadonlyArray<T>`                         | no       | —                         | The picked values, controlled. The `v-model` binding target.                                      |
| `defaultValue`      | `ReadonlyArray<T>`                         | no       | —                         | The initial values when uncontrolled.                                                             |
| `isEqual`           | `EqualityComparer<T>`                      | no       | `Equality.strictEquals`   | Compares two values.                                                                              |
| `isDisabled`        | `boolean`                                  | no       | —                         | The disabled state. Falls back to the surrounding field's state.                                  |
| `isReadOnly`        | `boolean`                                  | no       | —                         | Prevents changes while keeping the values submitted. Falls back to the surrounding field's state. |
| `isRequired`        | `boolean`                                  | no       | —                         | The required state. Falls back to the surrounding field's state.                                  |
| `isInvalid`         | `boolean`                                  | no       | —                         | The invalid state. Falls back to the surrounding field's state.                                   |
| `id`                | `string`                                   | no       | —                         | The closed control's id. Auto-filled from `Field` context when omitted.                           |
| `name`              | `string`                                   | no       | —                         | The name submitted with the form, once per picked value.                                          |
| `serializeValue`    | `(value: T) => string`                     | no       | `String(value)`           | Writes a value for the form.                                                                      |
| `getOptionLabel`    | `(value: T) => string \| number \| null`   | no       | —                         | Labels a value no option carries.                                                                 |
| `open`              | `boolean`                                  | no       | —                         | The panel's open state, controlled. The `v-model:open` binding target.                            |
| `defaultOpen`       | `boolean`                                  | no       | `false`                   | The initial open state when uncontrolled.                                                         |
| `placement`         | `Placement`                                | no       | `bottom`                  | The side of the closed control the panel opens on.                                                |
| `placeholder`       | `string \| number`                         | no       | —                         | The text of the closed control with nothing picked.                                               |
| `size`              | `InputSize`                         | no       | `md`                      | The size of the closed control.                                                                   |
| `maxVisible`        | `number`                                   | no       | every one, wrapping       | The number of tags shown before the rest collapse into `+N`.                                      |
| `isSearchable`      | `boolean`                                  | no       | `false`                   | Whether the panel has a search box over its rows.                                                 |
| `searchPlaceholder` | `string`                                   | no       | `"Search…"`, localized    | The search box's placeholder and accessible name.                                                 |
| `noResultsLabel`    | `string \| number`                         | no       | `"No results"`, localized | The text shown when the search matches nothing.                                                   |
| `hasTriggerWidth`   | `boolean`                                  | no       | `false`                   | Whether the panel is as wide as the closed control and truncates long rows.                       |

## Emits

| Event               | Payload                      | Meaning                                                                                |
| ------------------- | ---------------------------- | -------------------------------------------------------------------------------------- |
| `update:modelValue` | `[values: ReadonlyArray<T>]` | Fires when the reader adds or removes a value, with the whole set: the `v-model` half. |
| `update:open`       | `[open: boolean]`            | Fires when the reader opens or closes the panel: the `v-model:open` half.              |

## Slots

| Slot      | Signature                                      | Meaning                                                                                                 |
| --------- | ---------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `default` | `default?(): unknown`                          | The parts, in place of the default ones: a `MultiSelectPickerTrigger` and a `MultiSelectPickerContent`. |
| `option`  | `option?(props: { option: TOption }): unknown` | Replaces the content of an option's row while `options` draw the list.                                  |

## Exposed handle

`{ el }`: the button of the closed control.

## Verification

- [MultiSelectPickerOptions.dom.test.ts](../../../../tests/unit/presentation/forms/MultiSelectPickerOptions.dom.test.ts), [Forms.regression.dom.test.ts](../../../../tests/unit/presentation/forms/Forms.regression.dom.test.ts), [PickerClosedLabel.browser.test.ts](../../../../tests/unit/presentation/forms/PickerClosedLabel.browser.test.ts).
- Render fixture: [FormsExamples.ts](../../../../apps/playground/src/gallery/fixtures/FormsExamples.ts).

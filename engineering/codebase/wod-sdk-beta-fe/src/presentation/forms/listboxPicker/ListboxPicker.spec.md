# ListboxPicker

Renders a list of rows to pick one or several from, by click, by arrow keys and by typing.

Source: [ListboxPicker.vue](ListboxPicker.vue).

Public import: `import { ListboxPicker } from '@wod-sdk-beta/fe/presentation/forms';`.

## Contract

- The value is a `ChoiceValue<T, TMultiple>`: `T | null`, or `ReadonlyArray<T>` while `isMultiple`. `null` is none, and marks the row whose value it is, if there is one. An uncontrolled list starts at `null`, or at `[]`.
- `isMultiple` is fixed for the component's life; give it another `key` to switch. A non-literal `:is-multiple="flag"` types the value as the union, which the handler narrows.
- `select` reports every accepted click, Enter or Space, after `update:modelValue`. Picking the picked row of a single list changes nothing and still reports, so a popover that closes on a pick listens to `select`.
- The arrows, Home, End, Page Up and Page Down move the highlight, and typing jumps to the next row that starts with the text (its `searchText`, else what it shows), whatever its accents and apostrophes. The focus stays on the list, which points at the highlighted row. A caller's `@keydown` runs first, and preventing it stops the list's own.
- The highlight starts at the first picked row, else the first enabled one, and the list scrolls to it without moving the page. A move redraws the two rows it touches, not the list. When rows come, go or become disabled it is settled once per update, however many did, so a search over hundreds of rows moves it once; a move per row would exceed Vue's recursive-update limit.
- With a `name` the picked value submits in a hidden input, an empty string for none, and once per member while `isMultiple`; `serializeValue` writes it. `form` names the form it belongs to, which also resets it to its default. A picker that hosts the list submits by itself.
- The field's id, label and messages land on the list unless a picker around it already carries them.
- The flags, the id, the label and the messages fall back to the surrounding `Field`; a prop, `false` included, wins.

## Touch

Under a coarse pointer a row is at least 44px tall with its content centred, against 32px under a fine one.

## Props

| Prop             | Type                        | Required | Default                                   | Meaning                                                                                      |
| ---------------- | --------------------------- | -------- | ----------------------------------------- | -------------------------------------------------------------------------------------------- |
| `variant`        | `SurfaceVariant`            | no       | —                                         | The visual recipe.                                                                           |
| `tone`           | `Tone`                      | no       | —                                         | The color tone the recipe is tinted with.                                                    |
| `radius`         | `SurfaceRadius`             | no       | —                                         | The corner rounding.                                                                         |
| `padding`        | `SurfacePadding`            | no       | `xs`                                      | The inner spacing step.                                                                      |
| `elevation`      | `SurfaceElevation`          | no       | —                                         | The shadow depth.                                                                            |
| `isMultiple`     | `boolean & TMultiple`       | no       | `false`                                   | Whether the value is a set and a pick toggles one member of it.                              |
| `modelValue`     | `ChoiceValue<T, TMultiple>` | no       | —                                         | The selection, controlled. The `v-model` binding target.                                     |
| `defaultValue`   | `ChoiceValue<T, TMultiple>` | no       | none                                      | The initial selection when uncontrolled.                                                     |
| `isDisabled`     | `boolean`                   | no       | —                                         | The disabled state. Falls back to the surrounding field's state.                             |
| `isReadOnly`     | `boolean`                   | no       | —                                         | Prevents changes while the list stays in reach. Falls back to the surrounding field's state. |
| `isRequired`     | `boolean`                   | no       | —                                         | The required state. Falls back to the surrounding field's state.                             |
| `isInvalid`      | `boolean`                   | no       | —                                         | The invalid state. Falls back to the surrounding field's state.                              |
| `isEqual`        | `EqualityComparer<T>`       | no       | `Equality.strictEquals`                   | Compares two values other than `null`.                                                       |
| `indicator`      | `ListboxPickerIndicator`    | no       | a check, or a checkbox while `isMultiple` | The mark of a picked row.                                                                    |
| `id`             | `string`                    | no       | —                                         | The list's id. Auto-filled from `Field` context when omitted.                                |
| `name`           | `string`                    | no       | —                                         | The name submitted with the form, once per picked value while `isMultiple`.                  |
| `serializeValue` | `(value: T) => string`      | no       | `String(value)`                           | Writes a value for the form.                                                                 |
| `tabindex`       | `number`                    | no       | `0`, or `-1` while disabled               | The list's tab index.                                                                        |

## Emits

| Event               | Payload                              | Meaning                                                                                                |
| ------------------- | ------------------------------------ | ------------------------------------------------------------------------------------------------------ |
| `update:modelValue` | `[value: ChoiceValue<T, TMultiple>]` | Fires when the reader picks a row, or toggles one while `isMultiple`: the `v-model` half.              |
| `select`            | `[value: T]`                         | Fires on every accepted activation of a row, after the value; picking the picked row again counts too. |
| `active-change`     | `[id: string \| null]`               | Fires when another row is highlighted, with its id.                                                    |

## Slots

| Slot      | Signature            | Meaning                                                                                              |
| --------- | -------------------- | ---------------------------------------------------------------------------------------------------- |
| `default` | `default(): unknown` | The rows: `ListboxPickerItem`, `ListboxPickerGroup`, `ListboxPickerSeparator`, `ListboxPickerEmpty`. |

## Exposed handle

`{ el }`: the rendered list.

## Verification

- [ListboxPicker.dom.test.ts](../../../../tests/unit/presentation/forms/ListboxPicker.dom.test.ts), [ListboxActiveReconcile.dom.test.ts](../../../../tests/unit/presentation/forms/ListboxActiveReconcile.dom.test.ts), [OptionPick.dom.test.ts](../../../../tests/unit/presentation/forms/OptionPick.dom.test.ts), [RegistryOrder.dom.test.ts](../../../../tests/unit/presentation/forms/RegistryOrder.dom.test.ts), [PickerSafety.dom.test.ts](../../../../tests/unit/presentation/forms/PickerSafety.dom.test.ts).
- Render fixture: [FormsExamples.ts](../../../../apps/playground/src/gallery/fixtures/FormsExamples.ts).

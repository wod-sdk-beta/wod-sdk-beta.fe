# PickerListPanel

Renders the panel under a picker's closed control: a search box when asked, the rows, and a text for none.

Source: [PickerListPanel.vue](PickerListPanel.vue).

Internal: not exported from the barrel.

## Contract

- It is the panel of `SelectPicker` and `MultiSelectPicker`: a `PopoverContent` with an optional search box over a `ListboxPicker`. It holds no state; the picker owns the value, the query and the highlight.
- It draws `options` through `PickerOptionContent` or the `option` slot, or shows the default slot in place of them. The picker narrows the options and says when none is left (`isEmpty`), which for slotted rows only it knows.
- The search box is a `combobox` that keeps the focus and sends the arrows, Home, End, Page Up, Page Down and Enter on to the list; a key of an IME composition, or one held with Shift, Ctrl, Alt or Meta, stays in the box.
- `loadingLabel` shows as a disabled row in place of the text for no rows; the closed control announces it.
- The surface props pass through to the `PopoverContent`; the accessible name goes to it and to the list. The default texts are the `SelectPickerContent.*` keys of the locale.

## Props

| Prop                | Type                          | Required | Default                   | Meaning                                                                                            |
| ------------------- | ----------------------------- | -------- | ------------------------- | -------------------------------------------------------------------------------------------------- |
| `listboxId`         | `string`                      | yes      | —                         | The id of the list, which the picker's closed control points at.                                   |
| `value`             | `unknown`                     | yes      | —                         | The picked value, or the picked set while `isMultiple`.                                            |
| `options`           | `ReadonlyArray<PickerOption>` | no       | —                         | The rows to draw, already narrowed by the search. Omit them while the default slot holds the rows. |
| `isEmpty`           | `boolean`                     | yes      | —                         | Whether the search leaves no row, drawn or slotted.                                                |
| `isEqual`           | `EqualityComparer<unknown>`   | no       | `Equality.strictEquals`   | Compares two values other than `null`.                                                             |
| `isMultiple`        | `boolean`                     | no       | `false`                   | Whether a pick toggles one member of a set.                                                        |
| `isLocked`          | `boolean`                     | no       | `false`                   | Whether the rows cannot be picked.                                                                 |
| `isSearchable`      | `boolean`                     | no       | `false`                   | Whether a search box lies over the rows.                                                           |
| `searchPlaceholder` | `string`                      | no       | `"Search…"`, localized    | The search box's placeholder and accessible name.                                                  |
| `query`             | `string`                      | yes      | —                         | The searched text. The `v-model:query` binding target.                                             |
| `noResultsLabel`    | `string \| number`            | no       | `"No results"`, localized | The text shown while `isEmpty`.                                                                    |
| `loadingLabel`      | `string`                      | no       | —                         | The text shown over the rows while they are on their way, in place of `noResultsLabel`.            |
| `hasTriggerWidth`   | `boolean`                     | no       | `false`                   | Whether the panel is as wide as the closed control and truncates long rows.                        |

## Emits

| Event           | Payload                | Meaning                                                                                        |
| --------------- | ---------------------- | ---------------------------------------------------------------------------------------------- |
| `update:query`  | `[query: string]`      | Fires when the reader edits the search.                                                        |
| `update:value`  | `[value: unknown]`     | Fires when the list asks for a new value: the picked one, or the whole set while `isMultiple`. |
| `select`        | `[value: unknown]`     | Fires on every accepted activation of a row, the picked one's too.                             |
| `active-change` | `[id: string \| null]` | Fires when another row is highlighted, with its id.                                            |

## Slots

| Slot      | Signature                                           | Meaning                                              |
| --------- | --------------------------------------------------- | ---------------------------------------------------- |
| `default` | `default?(): unknown`                               | The rows, in place of the ones drawn from `options`. |
| `option`  | `option?(props: { option: PickerOption }): unknown` | Replaces the content of a row drawn from `options`.  |

## Exposed handle

No explicit exposed handle.

## Verification

- [SelectPickerOptions.dom.test.ts](../../../tests/unit/presentation/forms/SelectPickerOptions.dom.test.ts), [MultiSelectPickerOptions.dom.test.ts](../../../tests/unit/presentation/forms/MultiSelectPickerOptions.dom.test.ts).

# PickerOption

Defines the one option every picker of the family reads, and makes options from an enum's labels.

Source: [PickerOption.ts](PickerOption.ts).

Public import: `import { optionsOf, type PickerOption } from '@wod-sdk-beta/fe/presentation/forms';`.

## Contract

- A `PickerOption<T>` is `{ value, label, description?, icon?, searchText?, isDisabled? }`. `SelectPicker`, `MultiSelectPicker`, `ComboboxPicker` and `TransferPicker` take it as it is. `PillSelect` adds `count` and `hint`; `TreeSelectPicker` and `CascaderPicker` take `PickerOptionNode`, which adds `children`.
- An option may carry more: a picker's `option` slot hands back the caller's own type.
- `optionsOf(displays)` returns the options of an enum in the order of its record. A record holds a label per member, or an option without its `value`: `{ open: 'Open', closed: { label: 'Closed', isDisabled: true } }`. A choice for none goes in front, with the value the model holds for it: `[{ value: null, label: 'All' }, ...optionsOf(StatusLabels)]`.
- `searchText` replaces the label in a search and in type-to-select; add the label to it to keep both.
- Every shape a product has, from an enum to a list on its way, is an example in [SelectPicker](selectPicker/SelectPicker.spec.md) under Options.

## Verification

- [SelectPickerOptions.dom.test.ts](../../../tests/unit/presentation/forms/SelectPickerOptions.dom.test.ts), and the type fixture [ChoiceContract.vue](../../../tests/types/ChoiceContract.vue).

# ListboxPickerEmpty

Renders the text for no rows as a row the highlight skips, which assistive technology still reads.

Source: [ListboxPickerEmpty.vue](ListboxPickerEmpty.vue).

Public import: `import { ListboxPickerEmpty } from '@wod-sdk-beta/fe/presentation/forms';`.

## Contract

- Place it beside no rows. It serves the rows of a `SelectPicker`, a `MultiSelectPicker` and a `ComboboxPicker` too. It is a disabled `option`, since a listbox may hold nothing else, and the highlight skips it.
- Attributes and `class` reach the row.

## Props

No declared props.

## Emits

None declared.

## Slots

| Slot      | Signature            | Meaning   |
| --------- | -------------------- | --------- |
| `default` | `default(): unknown` | The text. |

## Exposed handle

No explicit exposed handle.

## Verification

- [ComboboxPicker.dom.test.ts](../../../../tests/unit/presentation/forms/ComboboxPicker.dom.test.ts).
- Render fixture: [FormsExamples.ts](../../../../apps/playground/src/gallery/fixtures/FormsExamples.ts).

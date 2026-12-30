# ComboboxPickerInput

Renders the text box of a combobox picker: it opens the panel, narrows its rows and moves the highlight.

Source: [ComboboxPickerInput.vue](ComboboxPickerInput.vue).

Public import: `import { ComboboxPickerInput } from '@wod-sdk-beta/fe/presentation/forms';`.

## Contract

- Mount inside a `ComboboxPicker`, which gives it its id, state and defaults. The invalid look follows the root's `isInvalid`. Attributes and `class` reach the box.
- A root's `aria-labelledby` names the box, and inside a `Field` a root with an `id` of its own is named by the field's label. The part's own `aria-label` or `aria-labelledby` wins.
- While open, the vertical arrows walk the enabled rows around the ends, Home and End jump (with Shift they select text in the box), Enter picks and Tab closes. A caller's prevented `@keydown` stops all of them.
- Focusing a box that shows a picked label selects it, so typing replaces it. Text is read after an IME composition ends.
- Under a coarse pointer the box is at least 44px high.

## Props

| Prop          | Type        | Required | Default | Meaning                    |
| ------------- | ----------- | -------- | ------- | -------------------------- |
| `size`        | `InputSize` | no       | `md`    | The size of the box.       |
| `placeholder` | `string`    | no       | —       | The text of the empty box. |

## Emits

None declared.

## Slots

None declared.

## Exposed handle

`{ el }`: the rendered text box.

## Verification

- [ComboboxPicker.dom.test.ts](../../../../tests/unit/presentation/forms/ComboboxPicker.dom.test.ts), [RegistryOrder.dom.test.ts](../../../../tests/unit/presentation/forms/RegistryOrder.dom.test.ts).
- Render fixture: [FormsExamples.ts](../../../../apps/playground/src/gallery/fixtures/FormsExamples.ts).

# MultiSelectPickerTrigger

Renders the button that opens the panel: the picked values as tags and a chevron. Backspace drops the last tag.

Source: [MultiSelectPickerTrigger.vue](MultiSelectPickerTrigger.vue).

Public import: `import { MultiSelectPickerTrigger } from '@wod-sdk-beta/fe/presentation/forms';`.

## Contract

- Mount inside a `MultiSelectPicker`, which gives it its id, state and defaults. The invalid look follows the root's `isInvalid`.
- It opens on a click, Enter, Space and the vertical arrows; Backspace drops the last value. A caller's `@keydown` runs first, and preventing it stops both.
- Its height starts at the `size` step and grows as the tags wrap. Under a coarse pointer it is at least 44px high.

## Props

| Prop         | Type               | Required | Default | Meaning                                                                                          |
| ------------ | ------------------ | -------- | ------- | ------------------------------------------------------------------------------------------------ |
| `size`       | `InputSize` | no       | `md`    | The trigger size.                                                                                |
| `maxVisible` | `number`           | no       | —       | The number of tags shown before the rest collapse into `+N`; the default slot replaces the tags. |

## Emits

None declared.

## Slots

| Slot      | Signature             | Meaning                                                            |
| --------- | --------------------- | ------------------------------------------------------------------ |
| `default` | `default?(): unknown` | The content before the chevron. Default a `MultiSelectPickerTags`. |

## Exposed handle

`{ el }`: the rendered button.

## Verification

- [MultiSelectPickerOptions.dom.test.ts](../../../../tests/unit/presentation/forms/MultiSelectPickerOptions.dom.test.ts), [Forms.regression.dom.test.ts](../../../../tests/unit/presentation/forms/Forms.regression.dom.test.ts).
- Render fixture: [FormsExamples.ts](../../../../apps/playground/src/gallery/fixtures/FormsExamples.ts).

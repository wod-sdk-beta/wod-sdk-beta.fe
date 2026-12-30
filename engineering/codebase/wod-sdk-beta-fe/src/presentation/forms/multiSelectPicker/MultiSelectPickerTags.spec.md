# MultiSelectPickerTags

Renders the picked values as removable tags, the ones past `maxVisible` as a `+N`.

Source: [MultiSelectPickerTags.vue](MultiSelectPickerTags.vue).

Public import: `import { MultiSelectPickerTags } from '@wod-sdk-beta/fe/presentation/forms';`.

## Contract

- Mount inside a `MultiSelectPickerTrigger`, which renders one by default.
- Every tag has a remove button named `Remove {label}` (`MultiSelectPicker.removeTag` in the locale), outside the Tab order: a button cannot hold another one, and Backspace on the trigger drops the last value. A removed tag leaves the focus on the trigger. A locked picker hides them.
- Past `maxVisible` the tags stay on one clipped line and end in a `+N` that is no tag. Without it they wrap and grow the trigger.

## Props

| Prop          | Type               | Required | Default                              | Meaning                                                      |
| ------------- | ------------------ | -------- | ------------------------------------ | ------------------------------------------------------------ |
| `placeholder` | `string \| number` | no       | the root's `placeholder`             | The text shown with nothing picked.                          |
| `maxVisible`  | `number`           | no       | the root's, else every one, wrapping | The number of tags shown before the rest collapse into `+N`. |

## Emits

None declared.

## Slots

| Slot          | Signature                 | Meaning                                                                    |
| ------------- | ------------------------- | -------------------------------------------------------------------------- |
| `placeholder` | `placeholder?(): unknown` | The content shown with nothing picked, richer than the `placeholder` prop. |

## Exposed handle

No explicit exposed handle.

## Verification

- [Forms.regression.dom.test.ts](../../../../tests/unit/presentation/forms/Forms.regression.dom.test.ts), [MultiSelectPickerOptions.dom.test.ts](../../../../tests/unit/presentation/forms/MultiSelectPickerOptions.dom.test.ts).
- Render fixture: [FormsExamples.ts](../../../../apps/playground/src/gallery/fixtures/FormsExamples.ts).

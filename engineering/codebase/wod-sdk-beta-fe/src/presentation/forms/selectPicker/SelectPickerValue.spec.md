# SelectPickerValue

Renders the picked option's text, the placeholder for none, or the loading text until its option is in.

Source: [SelectPickerValue.vue](SelectPickerValue.vue).

Public import: `import { SelectPickerValue } from '@wod-sdk-beta/fe/presentation/forms';`.

## Contract

- Mount inside a `SelectPickerTrigger`, which renders one by default. The label rules are the root's, see [SelectPicker](SelectPicker.spec.md).
- Attributes reach the text element.

## Props

| Prop          | Type               | Required | Default                  | Meaning                                                                      |
| ------------- | ------------------ | -------- | ------------------------ | ---------------------------------------------------------------------------- |
| `placeholder` | `string \| number` | no       | the root's `placeholder` | The text shown with nothing picked.                                          |
| `label`       | `string \| number` | no       | —                        | The text shown in place of the picked option's own; an empty string is none. |

## Emits

None declared.

## Slots

| Slot          | Signature                 | Meaning                                                                    |
| ------------- | ------------------------- | -------------------------------------------------------------------------- |
| `default`     | `default?(): unknown`     | Content shown in place of the picked option's text.                        |
| `placeholder` | `placeholder?(): unknown` | The content shown with nothing picked, richer than the `placeholder` prop. |

## Exposed handle

No explicit exposed handle.

## Verification

- [PickerClosedLabel.browser.test.ts](../../../../tests/unit/presentation/forms/PickerClosedLabel.browser.test.ts).
- Render fixture: [FormsExamples.ts](../../../../apps/playground/src/gallery/fixtures/FormsExamples.ts).

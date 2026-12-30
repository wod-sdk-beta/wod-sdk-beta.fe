# WizardFormFooter

Renders the Back and Next row of a wizard, where Next finishes the last step.

Source: [WizardFormFooter.vue](WizardFormFooter.vue).

Public import: `import { WizardFormFooter } from '@wod-sdk-beta/fe/presentation/forms';`.

## Contract

- Used inside a `WizardForm`.
- While a validator or `onComplete` runs both buttons are `aria-disabled`, not `disabled`, so the keyboard stays on the pressed one, and Next keeps its name behind the dots.
- Back leaves on the first step and hands its focus to Next.

## Props

| Prop          | Type               | Required | Default               | Meaning                                                                                                      |
| ------------- | ------------------ | -------- | --------------------- | ------------------------------------------------------------------------------------------------------------ |
| `prevLabel`   | `string \| number` | no       | `'Back'`, localized   | The Back button's text. Default `"Back"`, localized. Fill the `prevLabel` slot instead for richer content.   |
| `nextLabel`   | `string \| number` | no       | `'Next'`, localized   | The Next button's text. Default `"Next"`, localized. Fill the `nextLabel` slot instead for richer content.   |
| `submitLabel` | `string \| number` | no       | `'Finish'`, localized | Next's text on the last step. Default `"Finish"`, localized. Fill the `submitLabel` slot for richer content. |
| `showPrev`    | `boolean`          | no       | `true`                | Whether the row offers Back after the first step. Default `true`.                                            |

## Emits

None declared.

## Slots

| Slot          | Props | Meaning                                |
| ------------- | ----- | -------------------------------------- |
| `prevLabel`   | —     | Replaces the Back button's text.       |
| `nextLabel`   | —     | Replaces the Next button's text.       |
| `submitLabel` | —     | Replaces Next's text on the last step. |

## Exposed handle

`{ el }`: the rendered root.

## Verification

- Public render fixture: [FormsExamples.ts](../../../../apps/playground/src/gallery/fixtures/FormsExamples.ts). It covers rendering on the client and the server only.
- Behaviour: [WizardForm.dom.test.ts](../../../../tests/unit/presentation/forms/WizardForm.dom.test.ts).

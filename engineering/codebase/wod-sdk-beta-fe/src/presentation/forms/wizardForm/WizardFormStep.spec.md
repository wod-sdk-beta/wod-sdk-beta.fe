# WizardFormStep

Renders one step's panel while the step is active.

Source: [WizardFormStep.vue](WizardFormStep.vue).

Public import: `import { WizardFormStep } from '@wod-sdk-beta/fe/presentation/forms';`.

## Contract

- Used inside a `WizardForm`; the steps follow their order in the page, whenever they mount.
- A `tabpanel` named by its tab in the strip, unnamed without one.
- Another `id` replaces the step.

## Props

| Prop         | Type               | Required | Default | Meaning                                                                                                      |
| ------------ | ------------------ | -------- | ------- | ------------------------------------------------------------------------------------------------------------ |
| `id`         | `string`           | yes      | —       | The step's id, the value of the wizard's `currentStep` while it is active.                                   |
| `label`      | `string \| number` | no       | —       | The text of the step's tab. Default the id.                                                                  |
| `validate`   | `StepValidator`    | no       | —       | Runs before the reader leaves the step; `false` keeps them on it. A prop, not an emit: the wizard awaits it. |
| `isOptional` | `boolean`          | no       | —       | Whether the step's tab says it is optional.                                                                  |
| `isFinal`    | `boolean`          | no       | —       | Whether Next completes the wizard here. The last step does so without it.                                    |

## Emits

None declared.

## Slots

| Slot      | Props | Meaning             |
| --------- | ----- | ------------------- |
| `default` | —     | The step's content. |

## Exposed handle

`{ el }`: the rendered panel, `null` while another step is active.

## Verification

- Public render fixture: [FormsExamples.ts](../../../../apps/playground/src/gallery/fixtures/FormsExamples.ts). It covers rendering on the client and the server only.
- Behaviour: [WizardForm.dom.test.ts](../../../../tests/unit/presentation/forms/WizardForm.dom.test.ts).

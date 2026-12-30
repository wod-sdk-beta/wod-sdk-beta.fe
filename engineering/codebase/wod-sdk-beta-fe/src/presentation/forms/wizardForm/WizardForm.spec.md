# WizardForm

Renders the root of a wizard: it holds the steps, which one is active and whether the wizard is busy.

Source: [WizardForm.vue](WizardForm.vue).

Public import: `import { WizardForm } from '@wod-sdk-beta/fe/presentation/forms';`.

## Contract

- The active step is controlled through `v-model:current-step` or seeded by `defaultCurrentStep`, else the first step.
- Steps stand in the order of the page, whenever they mount. One that appears before the active step does not take its place.
- Next runs the step's `validate` and stays while it is `false`; on the last step, or one marked `isFinal`, it awaits `onComplete`. The wizard is busy meanwhile, and no press moves it. A step the owner opens during the check stays open.
- An error of `validate` or `onComplete` reaches the app's error handler, and leaves the wizard on its step, ready for another try. `useWizard().next()` rejects with it.
- The reader returns to a step they have been on, by Back or the strip, unless `canGoBack` is off. A step counts once it was active, not when a controlled owner declined to open it.
- `class` merges onto the root and wins a conflict; every other attribute goes to the root.

## Props

| Prop                 | Type                          | Required | Default | Meaning                                                                                  |
| -------------------- | ----------------------------- | -------- | ------- | ---------------------------------------------------------------------------------------- |
| `currentStep`        | `string`                      | no       | —       | The active step's id, controlled. The `v-model:current-step` binding target.             |
| `defaultCurrentStep` | `string`                      | no       | —       | The initial active step's id when uncontrolled. Default the first step.                  |
| `onComplete`         | `() => void \| Promise<void>` | no       | —       | Runs when the reader finishes the last step. A prop, not an emit: the wizard awaits it.  |
| `canGoBack`          | `boolean`                     | no       | `true`  | Whether the reader may return to earlier steps, by Back or by the strip. Default `true`. |

## Emits

| Event                | Payload          | Meaning                                                                       |
| -------------------- | ---------------- | ----------------------------------------------------------------------------- |
| `update:currentStep` | `[step: string]` | Fires when the wizard moves to another step. The `v-model:current-step` half. |

## Slots

| Slot      | Props | Meaning                                                                              |
| --------- | ----- | ------------------------------------------------------------------------------------ |
| `default` | —     | The `WizardFormSteps` strip, the `WizardFormStep` panels and the `WizardFormFooter`. |

## Parts

[WizardFormSteps](WizardFormSteps.spec.md), [WizardFormStep](WizardFormStep.spec.md) and [WizardFormFooter](WizardFormFooter.spec.md) go in its slot. `useWizard()` gives a part of your own the same state.

## Exposed handle

`{ el }`: the rendered root.

## Verification

- Public render fixture: [FormsExamples.ts](../../../../apps/playground/src/gallery/fixtures/FormsExamples.ts). It covers rendering on the client and the server only.
- Behaviour: [WizardForm.dom.test.ts](../../../../tests/unit/presentation/forms/WizardForm.dom.test.ts).

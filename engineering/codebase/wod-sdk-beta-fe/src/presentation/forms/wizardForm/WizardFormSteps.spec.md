# WizardFormSteps

Renders the strip of steps, where the reader returns to a visited one while the wizard allows it.

Source: [WizardFormSteps.vue](WizardFormSteps.vue).

Public import: `import { WizardFormSteps } from '@wod-sdk-beta/fe/presentation/forms';`.

## Contract

- Used inside a `WizardForm`; a `tablist` with one tab stop.
- The arrows move the focus along the strip and wrap, following the reading direction; Home and End reach the ends; Enter or Space opens the step.
- A step the reader may not open is `aria-disabled`, and stays focusable. No step opens while the wizard is busy.

## Props

None declared.

## Emits

None declared.

## Slots

None declared.

## Exposed handle

`{ el }`: the rendered strip.

## Verification

- Public render fixture: [FormsExamples.ts](../../../../apps/playground/src/gallery/fixtures/FormsExamples.ts). It covers rendering on the client and the server only.
- Behaviour: [WizardForm.dom.test.ts](../../../../tests/unit/presentation/forms/WizardForm.dom.test.ts).

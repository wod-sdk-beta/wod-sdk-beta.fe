# StepperGroupPanel

Renders one step's panel, and only while that step is the active one — the rest stay unmounted.

Source: [StepperGroupPanel.vue](StepperGroupPanel.vue).

Public import: `import { StepperGroupPanel } from '@wod-sdk-beta/fe/presentation/display';`.

## Contract

- Mount within the owner supplying `useStepperContext`; a compound part is not an independent root.
- The panel is a `TabsGroupPanel`: a `tabpanel` named by its step, a Tab stop with a focus ring, which fades in.
- The panel provides the stepper as its tabs context, so a `TabsGroup` between it and its `StepperGroup` does not
  take it.
- A caller's `tabindex` replaces the `0`. The generated `id` stays, since the step's `aria-controls` names it.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.

## Props

| Prop | Type | Required | Default | Meaning |
|---|---|---|---|---|
| `value` | `string` | yes | — | The value this panel belongs to — pairs it with the `StepperGroupStep` of the same value. |

## Emits

None declared.

## Slots

| Slot | Signature | Meaning |
|---|---|---|
| `default` | `default(): unknown` | The panel content. |

## Exposed handle

`{ el }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Public render fixture: [DisplayExamples.ts](../../../../apps/playground/src/gallery/fixtures/DisplayExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.

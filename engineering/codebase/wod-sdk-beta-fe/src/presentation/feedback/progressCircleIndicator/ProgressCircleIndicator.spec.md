# ProgressCircleIndicator

Renders a circular SVG progress ring with an optional label at its centre.

Source: [ProgressCircleIndicator.vue](ProgressCircleIndicator.vue).

Public import: `import { ProgressCircleIndicator } from '@wod-sdk-beta/fe/presentation/feedback';`.

## Contract

- A value outside 0–`max` is drawn and announced at the nearer end; a `max` of 0 draws an empty scale; `NaN` counts as no value.
- Compose using the props, slots and events below. Preserve the rendered element’s native semantics and provide the required content/data.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.

## Props

| Prop | Type | Required | Default | Meaning |
|---|---|---|---|---|
| `value` | `number` | no | — | The current value, from 0 to `max`. Omit for indeterminate. |
| `max` | `number` | no | `100` | The top of the scale. |
| `size` | `number` | no | `40` | The ring's diameter in px. |
| `thickness` | `number` | no | `4` | The ring's stroke width in px. |
| `tone` | `ColorTone` | no | `Tone.Primary` | The ring tone. Default `primary`. |
| `label` | `string` | no | — | The accessible label for the progress. |

## Emits

None declared.

## Slots

None declared.

## Exposed handle

`{ el }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Public render fixture: [FeedbackExamples.ts](../../../../apps/playground/src/gallery/fixtures/FeedbackExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.

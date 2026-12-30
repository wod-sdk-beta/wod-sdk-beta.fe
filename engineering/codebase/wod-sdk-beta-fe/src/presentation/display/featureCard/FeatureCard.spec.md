# FeatureCard

Renders a feature tile in an outlined card: optional step number, tinted icon badge, title and description.

Source: [FeatureCard.vue](FeatureCard.vue).

Public import: `import { FeatureCard } from '@wod-sdk-beta/fe/presentation/display';`.

## Contract

- Compose using the props, slots and events below. Preserve the rendered element’s native semantics and provide the required content/data.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.

## Props

| Prop | Type | Required | Default | Meaning |
|---|---|---|---|---|
| `title` | `string \| number` | yes | — | The feature title. Rich content goes through the `title` slot. |
| `description` | `string \| number` | no | `undefined` | The copy under the title; without it the default slot is the body. |
| `icon` | `IconAdapter` | no | `undefined` | The icon in the tinted badge, drawn at 20px. |
| `step` | `number` | no | `undefined` | The step number of a "how it works" row, large and faint in the top corner; the body then keeps the default line height. |

## Emits

None declared.

## Slots

| Slot | Signature | Meaning |
|---|---|---|
| `icon` | `icon?(): unknown` | The icon in the tinted badge, sized by the caller; wins over the `icon` prop. |
| `title` | `title?(): unknown` | The rich override for the `title` prop. |
| `description` | `description?(): unknown` | The rich override for the `description` prop. |
| `default` | `default?(): unknown` | The body, used with neither `description` nor its slot. |

## Exposed handle

`{ el: HTMLElement | null }` targets the inner Card root, not its component instance. Read after mount; the handle is null before mount and after the child unmounts. It is suitable for native focus, measurement and scrolling; it does not expose child implementation methods.

## Verification

- Focused tests: [TimelineAndTiles.dom.test.ts](../../../../tests/unit/presentation/display/TimelineAndTiles.dom.test.ts), [RootHandles.dom.test.ts](../../../../tests/unit/presentation/display/RootHandles.dom.test.ts).
- Public render fixture: [DisplayExamples.ts](../../../../apps/playground/src/gallery/fixtures/DisplayExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.

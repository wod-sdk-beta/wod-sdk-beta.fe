# TiltLayout

Renders children on a 3D tilt that follows the cursor through `rotateX` / `rotateY`.

Source: [TiltLayout.vue](TiltLayout.vue).

Public import: `import { TiltLayout } from '@wod-sdk-beta/fe/presentation/layout';`.

## Contract

- The box tilts toward the pointer and returns when it leaves; under reduced motion it stays flat.
- A caller's `style` wins over the tilt, and a caller's pointer handlers run before the component's.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.

## Props

| Prop | Type | Required | Default | Meaning |
|---|---|---|---|---|
| `maxAngle` | `number` | no | `12` | The rotation in degrees at the edges. |
| `perspective` | `number` | no | `800` | The perspective depth in px. |
| `hasGlare` | `boolean` | no | `false` | Whether a highlight follows the pointer. |
| `scale` | `number` | no | `1` | The scale applied while tilted. |
| `as` | `HtmlElement` | no | `'div'` | The rendered tag. |

## Emits

None declared.

## Slots

| Slot | Signature | Meaning |
|---|---|---|
| `default` | `default(): unknown` | The tilted content. |

## Exposed handle

`{ el }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Focused tests: [TiltLayout.dom.test.ts](../../../../tests/unit/presentation/layout/TiltLayout.dom.test.ts).
- Public render fixture: [DisplayExamples.ts](../../../../apps/playground/src/gallery/fixtures/DisplayExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.

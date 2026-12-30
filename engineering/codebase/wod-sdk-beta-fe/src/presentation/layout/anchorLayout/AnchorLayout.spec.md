# AnchorLayout

Renders a positioned overlay anchored to its nearest positioned ancestor — for image-corner controls, badges, hover-revealed actions, and conditionally mounted floating elements.

Source: [AnchorLayout.vue](AnchorLayout.vue).

Public import: `import { AnchorLayout } from '@wod-sdk-beta/fe/presentation/layout';`.

## Contract

- Of the fallthrough attributes only `class` and `style` reach the overlay: it sets no `role` or `aria-*`, so its child carries its own semantics. The computed declarations win over the caller's `style`.
- `appearOn` `hover` and `focusWithin` reveal it from a parent carrying `class="group"`.
- `isOpen` mounts and unmounts it, after its exit transition.
- `AbsolutePositionPreset`: `top-end` · `top-start` · `bottom-end` · `bottom-start` · `top` · `bottom` · `start` · `end` · `center`.
- `start` and `end`, in a preset or in raw insets (`top` · `end` · `bottom` · `start`), follow the writing direction.
- `AnchorLayoutAppearOn`: `always` · `hover` · `focusWithin`. `AnchorLayoutTransition`: `none` · `fade` · `fadeScale` · `fadeSlideUp` · `fadeSlideDown` · `fadeSlideLeft` · `fadeSlideRight`.

## Props

| Prop | Type | Required | Default | Meaning |
|---|---|---|---|---|
| `position` | `AnchorLayoutPosition` | no | `'top-end'` | A preset corner, edge or center, or raw inset offsets. |
| `inset` | `SizeValue` | no | `'0.5rem'` | The distance from the edge for a preset position, unused with raw insets. |
| `zIndex` | `number \| string` | no | `10` | The stacking order. |
| `appearOn` | `AnchorLayoutAppearOn` | no | `AnchorLayoutAppearOn.Always` | What reveals it while mounted. |
| `isOpen` | `boolean` | no | `undefined` | Whether it is mounted; unset, it stays mounted. |
| `transition` | `AnchorLayoutTransition` | no | `undefined` | The show and hide effect; `fade` when anything reveals or mounts it, else `none`. |
| `transitionDurationMs` | `AnchorLayoutDuration` | no | `200` | The duration in ms: one number, or enter and exit apart. |
| `transitionEasing` | `string` | no | `'ease-out'` | The CSS timing function. |
| `asChild` | `boolean` | no | `true` | Whether the overlay merges into its single child instead of wrapping it. |

## Emits

None declared.

## Slots

| Slot | Signature | Meaning |
|---|---|---|
| `default` | `default(): unknown` | A single element when `asChild`, else any content. |

## Exposed handle

No explicit exposed handle.

## Verification

- Focused tests: [AnchorLayout.dom.test.ts](../../../../tests/unit/presentation/layout/AnchorLayout.dom.test.ts).
- Public render fixture: [LayoutExamples.ts](../../../../apps/playground/src/gallery/fixtures/LayoutExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.

# AspectRatioLayout

Renders a box locked to an aspect ratio (width / height).

Source: [AspectRatioLayout.vue](AspectRatioLayout.vue).

Public import: `import { AspectRatioLayout } from '@wod-sdk-beta/fe/presentation/layout';`.

## Contract

- The box is full width and `relative`; a caller's `style` wins over the ratio.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.

## Props

| Prop | Type | Required | Default | Meaning |
|---|---|---|---|---|
| `ratio` | `number` | no | `1` | The width over the height; 1 is a square. |

## Emits

None declared.

## Slots

| Slot | Signature | Meaning |
|---|---|---|
| `default` | `default?(): unknown;` | The content stretched to fill the locked ratio. |

## Exposed handle

`{ el }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Public render fixture: [LayoutExamples.ts](../../../../apps/playground/src/gallery/fixtures/LayoutExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.

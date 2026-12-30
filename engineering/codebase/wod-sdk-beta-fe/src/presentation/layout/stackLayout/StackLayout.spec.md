# StackLayout

Renders a vertical (default) or horizontal flex container with gap and alignment variants.

Source: [StackLayout.vue](StackLayout.vue).

Public import: `import { StackLayout } from '@wod-sdk-beta/fe/presentation/layout';`.

## Contract

- Compose using the props, slots and events below. Preserve the rendered element’s native semantics and provide the required content/data.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.

## Props

| Prop | Type | Required | Default | Meaning |
|---|---|---|---|---|
| `as` | `ElementType` | no | `'div'` | The element or component to render. |
| `direction` | `StackLayoutDirection` | no | `StackLayoutDirection.Column` | The flex main-axis direction. |
| `align` | `StackLayoutAlign` | no | — | The cross-axis alignment of children. |
| `justify` | `StackLayoutJustify` | no | — | The main-axis distribution of children. |
| `wrap` | `StackLayoutWrap` | no | — | The wrapping of children onto more lines. |
| `gap` | `Gap` | no | `Gap.Step4` | The gap between children. |

## Emits

None declared.

## Slots

| Slot | Signature | Meaning |
|---|---|---|
| `default` | `default?(): unknown;` | The children laid out along the stack axis. |

## Exposed handle

`{ el }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Public render fixture: [LayoutExamples.ts](../../../../apps/playground/src/gallery/fixtures/LayoutExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.

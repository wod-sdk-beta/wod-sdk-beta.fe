# InlineLayout

Renders a wrapping horizontal row with a consistent gap.

Source: [InlineLayout.vue](InlineLayout.vue).

Public import: `import { InlineLayout } from '@wod-sdk-beta/fe/presentation/layout';`.

## Contract

- Compose using the props, slots and events below. Preserve the rendered element’s native semantics and provide the required content/data.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.

## Props

| Prop | Type | Required | Default | Meaning |
|---|---|---|---|---|
| `gap` | `Gap` | no | `Gap.Step2` | The gap between children. |
| `align` | `InlineLayoutAlign` | no | `InlineLayoutAlign.Center` | The vertical alignment. |
| `justify` | `Align` | no | — | The distribution of each line; omitted, the items pack at its start. |
| `canWrap` | `boolean` | no | `true` | Whether the row wraps; `false` keeps one line that can truncate. |

## Emits

None declared.

## Slots

| Slot | Signature | Meaning |
|---|---|---|
| `default` | `default?(): unknown;` | The items laid out in the wrapping row. |

## Exposed handle

`{ el }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Public render fixture: [LayoutExamples.ts](../../../../apps/playground/src/gallery/fixtures/LayoutExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.

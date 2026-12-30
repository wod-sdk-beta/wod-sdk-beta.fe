# ClusterLayout

Renders a centered wrapping row — for auth-page action clusters, hero CTAs, footer link groups.

Source: [ClusterLayout.vue](ClusterLayout.vue).

Public import: `import { ClusterLayout } from '@wod-sdk-beta/fe/presentation/layout';`.

## Contract

- An `InlineLayout` with a wider gap and centered lines: its other props, `align` and `canWrap`, reach it too.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.

## Props

| Prop | Type | Required | Default | Meaning |
|---|---|---|---|---|
| `gap` | `Gap` | no | `Gap.Step4` | The gap between children. |
| `justify` | `Align` | no | `Align.Center` | The distribution of each line. |

## Emits

None declared.

## Slots

| Slot | Signature | Meaning |
|---|---|---|
| `default` | `default?(): unknown;` | The items laid out in the centered wrapping row. |

## Exposed handle

`{ el }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Public render fixture: [LayoutExamples.ts](../../../../apps/playground/src/gallery/fixtures/LayoutExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.

# FrameLayout

Renders a bordered shell with padding and radius — `Card` without slot semantics.

Source: [FrameLayout.vue](FrameLayout.vue).

Public import: `import { FrameLayout } from '@wod-sdk-beta/fe/presentation/layout';`.

## Contract

- The padding and radius classes are those of `SurfaceLayout`; `class` wins over every one of them.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.

## Props

| Prop | Type | Required | Default | Meaning |
|---|---|---|---|---|
| `padding` | `Exclude<Padding, 'xs'>` | no | `Padding.Lg` | The inner spacing step. |
| `radius` | `Radius` | no | `Radius.Md` | The border radius. |
| `surface` | `FrameLayoutSurface` | no | `FrameLayoutSurface.Card` | The fill: a raised card, a recessed muted one, or none. |
| `hasBorder` | `boolean` | no | `true` | Whether the shell has a border. |

## Emits

None declared.

## Slots

| Slot | Signature | Meaning |
|---|---|---|
| `default` | `default?(): unknown;` | The content inside the bordered shell. |

## Exposed handle

`{ el }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Public render fixture: [LayoutExamples.ts](../../../../apps/playground/src/gallery/fixtures/LayoutExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.

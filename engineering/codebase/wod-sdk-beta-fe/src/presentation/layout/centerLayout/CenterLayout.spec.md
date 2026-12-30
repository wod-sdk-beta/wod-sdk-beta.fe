# CenterLayout

Renders a flex shorthand that centers its children on both axes.

Source: [CenterLayout.vue](CenterLayout.vue).

Public import: `import { CenterLayout } from '@wod-sdk-beta/fe/presentation/layout';`.

## Contract

- A `FlexLayout` that centers on both axes; `as` and every attribute reach it, and `class` wins over its classes.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.

## Props

No declared props.

## Emits

None declared.

## Slots

| Slot | Signature | Meaning |
|---|---|---|
| `default` | `default?(): unknown;` | The content centered on both axes. |

## Exposed handle

`{ el }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Public render fixture: [LayoutExamples.ts](../../../../apps/playground/src/gallery/fixtures/LayoutExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.

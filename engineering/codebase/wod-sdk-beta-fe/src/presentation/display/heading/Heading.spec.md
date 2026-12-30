# Heading

Renders a semantic heading whose tag (`h1`-`h6`) and visual size are set independently.

Source: [Heading.vue](Heading.vue).

Public import: `import { Heading } from '@wod-sdk-beta/fe/presentation/display';`.

## Contract

- Compose using the props, slots and events below. Preserve the rendered element’s native semantics and provide the required content/data.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.
- Skeleton mode keeps the heading element, its level and its line height: the text stays mounted but transparent
  under one bar per line, as wide as the text, `skeletonWidth`, or `8em` when empty.

## Props

| Prop | Type | Required | Default | Meaning |
|---|---|---|---|---|
| `level` | `HeadingLevel` | no | `2` | The outline level, 1 to 6; the visual size is set apart, through `size`. |
| `size` | `HeadingSize` | no | `HeadingSize.Lg` | The visual size step, on the type ramp: `xs` 14px · `sm` 16px · `md` and `lg` 18px · `xl` 24px · `2xl` and `3xl` 30px · `4xl` 48px. |
| `weight` | `FontWeight` | no | `FontWeight.Semibold` | The font weight. |
| `align` | `Align` | no | — | The text alignment, mirrored in right-to-left. |
| `isSkeleton` | `boolean` | no | `undefined` | Draws the heading as bars; defaults to the nearest `DataRegion` first load. |
| `skeletonWidth` | `SizeValue` | no | — | The skeleton bar's width: pixels or a CSS length; defaults to the heading's own width. |

## Emits

None declared.

## Slots

| Slot | Signature | Meaning |
|---|---|---|
| `default` | `default(): unknown` | The heading's copy. |

## Exposed handle

`{ el }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Focused test: [SmallDisplayContent.dom.test.ts](../../../../tests/unit/presentation/display/SmallDisplayContent.dom.test.ts).
- Public render fixture: [DisplayExamples.ts](../../../../apps/playground/src/gallery/fixtures/DisplayExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.

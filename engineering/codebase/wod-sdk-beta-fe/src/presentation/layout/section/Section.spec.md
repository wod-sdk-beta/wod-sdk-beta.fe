# Section

Renders a full-bleed `<section>` band with an inner centered `ContainerLayout`.

Source: [Section.vue](Section.vue).

Public import: `import { Section } from '@wod-sdk-beta/fe/presentation/layout';`.

## Contract

- Compose using the props, slots and events below. Preserve the rendered element’s native semantics and provide the required content/data.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.

## Props

| Prop | Type | Required | Default | Meaning |
|---|---|---|---|---|
| `tone` | `Tone` | no | — | The tint of the band, drawn as the `subtle` surface; omitted, the band has no fill and no border. |
| `containerSize` | `ContainerLayoutProps['size']` | no | `'lg'` | The max width of the inner `ContainerLayout`. |
| `paddingY` | `Extract<Padding, 'none' \| 'sm' \| 'md' \| 'lg' \| 'xl'>` | no | `'md'` | The top and bottom padding of the band. |
| `isFullBleed` | `boolean` | no | `false` | Whether the content runs edge to edge, with no inner `ContainerLayout`. |

## Emits

None declared.

## Slots

| Slot | Signature | Meaning |
|---|---|---|
| `default` | `default?(): unknown;` | The band content, inside a `ContainerLayout` unless `isFullBleed` is set. |

## Exposed handle

`{ el }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Public render fixture: [LayoutExamples.ts](../../../../apps/playground/src/gallery/fixtures/LayoutExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.

# ImagePreview

Renders an `<img>` that swaps to the fallback slot when the source fails to load.

Source: [ImagePreview.vue](ImagePreview.vue).

Public import: `import { ImagePreview } from '@wod-sdk-beta/fe/presentation/display';`.

## Contract

- URL bindings select an allowed scheme through UrlExtensions before rendering. Custom slots remain caller-owned content.
- An error swaps the image for the `fallback` slot when one is given; a new `src` or `srcset` tries the image again. A caller's `error` listener still runs.
- `alt` defaults to empty, which marks the image decorative.
- `class` merges with `block max-w-full`; every other `<img>` attribute and listener goes to the image.

## Props

The `<img>` attributes (`ImagePreviewProps`), passed as fallthrough attributes.

## Emits

None declared.

## Slots

| Slot | Signature | Meaning |
|---|---|---|
| `fallback` | `fallback?(): unknown;` | The element rendered when the image fails to load. |

## Exposed handle

`{ el }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Behaviour: [ImagePreview.dom.test.ts](../../../../tests/unit/presentation/display/ImagePreview.dom.test.ts).
- Public render fixture: [DisplayExamples.ts](../../../../apps/playground/src/gallery/fixtures/DisplayExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.

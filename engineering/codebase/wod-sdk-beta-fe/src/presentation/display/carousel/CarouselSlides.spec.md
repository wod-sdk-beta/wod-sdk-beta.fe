# CarouselSlides

Renders the sliding track, wrapping each child in its own `role="group"` slide frame.

Source: [CarouselSlides.vue](CarouselSlides.vue).

Public import: `import { CarouselSlides } from '@wod-sdk-beta/fe/presentation/display';`.

## Contract

- Mount within the owner supplying `useCarouselContext`; a compound part is not an independent root.
- The carousel's slide count is the number of rendered children, published after the track mounts and after each of its updates.
- The track moves by `--carousel-index` slides toward the next one of the page direction; reduced motion moves it at once.
- Each slide is named "{index} of {total}", the total being the carousel's `count`, so an explicit `slideCount` outranks the rendered slides there too.
- The track is `aria-live="polite"` unless the carousel context's `isRotating` is `true` (advancing by itself), when it is `off`: a paused, hovered, focused or reduced-motion carousel announces the slide it shows.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.

## Props

No declared props.

## Emits

None declared.

## Slots

| Slot | Signature | Meaning |
|---|---|---|
| `default` | `default(): unknown` | The slides, one child per slide. |

## Exposed handle

`{ el }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Focused test references: [CarouselControls.dom.test.ts](../../../../tests/unit/presentation/display/CarouselControls.dom.test.ts), [MotionGeometry.browser.test.ts](../../../../tests/unit/presentation/display/MotionGeometry.browser.test.ts).
- Public render fixture: [DisplayExamples.ts](../../../../apps/playground/src/gallery/fixtures/DisplayExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.

# Carousel

Renders the carousel root that owns the index, the slide count, and the auto-play pause flag.

Source: [Carousel.vue](Carousel.vue).

Public import: `import { Carousel } from '@wod-sdk-beta/fe/presentation/display';`.

## Contract

- Each controlled axis has one Vue model name and one update event. Primary values use `modelValue` / `update:modelValue`; disclosure uses `open` / `update:open`. Named axes use their declared `update:*` event. Defaults seed uncontrolled state once; external updates do not emit intent.
- Autoplay starts only after client mount; SSR never accesses window for its timer.
- User pause, pointer hover and focus within are independent reasons to suspend autoplay.
- While auto-play is on and motion is allowed, the root renders a pause button (the kit `Button`) before its content. The pause button has one name (`pauseLabel`) in both states; `aria-pressed` carries whether autoplay is paused. `CarouselSlides` is a polite live region whenever the slides do not advance by themselves (autoplay off, paused by the reader, hover or focus, or reduced motion), and `off` while they do.
- Reduced motion suppresses autoplay, and a hidden document holds it; shown again, the slide gets its whole time.
- The carousel context (`CarouselContextValue`, read through `useCarouselContext`) carries a read-only `isRotating`: `true` while autoplay is on, there is a slide to go to, and none of the reader's pause, hover, focus within, reduced motion or a hidden document holds it. On the last slide without `canLoop`, and with one slide, nothing rotates and no timer runs. `CarouselSlides` reads it for `aria-live`; a part that must know whether the slides move by themselves reads it too, not `autoPlayMs` alone.
- When slides are removed under an uncontrolled index, the last slide left comes on screen and `update:index` tells it. A controlled index stays the owner's.
- An index past the slides there are, such as a `defaultIndex` past a lone placeholder, is kept as it is: the
  nearest slide is drawn, the dots, the arrows and `useCarouselContext().index` follow the drawn one, nothing is
  emitted, and the wanted slide comes on screen once it exists. A step from there starts at the drawn slide.
- Only the removal of the stored slide moves the index; a count that shrinks before reaching it does not.
- In a right-to-left page the slides, the arrows, the arrow keys and the swipe are mirrored.
- `controls` decides when `CarouselPrev` / `CarouselNext` show. `hover` hides them until the root is hovered or
  holds focus within, and shows them always under `(hover: none)`, where nothing could reveal them. The root carries
  the named `group/carousel` class the arrows listen to; a consumer's own `group` stays theirs.
- The committed state uses the shared controlled-state helper: supplied controlled state is read from props; user changes report intent. The default seeds uncontrolled state. External prop updates do not themselves emit user changes.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.

## Props

| Prop | Type | Required | Default | Meaning |
|---|---|---|---|---|
| `index` | `number` | no | `undefined` | The controlled active slide index. |
| `defaultIndex` | `number` | no | `0` | The uncontrolled initial slide index. Default `0`. |
| `canLoop` | `boolean` | no | `false` | The wrap-around state. Default `false`. |
| `autoPlayMs` | `number` | no | `undefined` | The auto-advance interval in ms. Omit to disable. |
| `pauseLabel` | `string` | no | `'Pause slides'` | The localized name of the pause button. It stays the same while paused; `aria-pressed` carries the state. |
| `slideCount` | `number` | no | `undefined` | The explicit slide count, which outranks the number of rendered slides (use for virtualised slides). |
| `controls` | `CarouselControls` | no | `CarouselControls.Always` | When the arrows show: `always`, or `hover` (on hover or focus within; always on a device that cannot hover). |

## Emits

| Event | Signature | Meaning |
|---|---|---|
| `update:index` | `'update:index': [index: number];` | Fires when another slide comes on screen, with its index: the reader, auto-play or a removed slide moved it. |

## Slots

| Slot | Signature | Meaning |
|---|---|---|
| `default` | `default(): unknown` | The viewport, arrows and dots. |

## Related exports

`CarouselControls`, `CarouselNavVariant`, `useCarouselContext` with `CarouselContextValue`, and `CarouselNavButtonProps`.

## Exposed handle

`{ el }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Public render fixture: [DisplayExamples.ts](../../../../apps/playground/src/gallery/fixtures/DisplayExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Pause test: [CarouselPause.dom.test.ts](../../../../tests/unit/presentation/display/CarouselPause.dom.test.ts).
- Focused test references: [CarouselAutoplay.ssr.test.ts](../../../../tests/unit/presentation/display/CarouselAutoplay.ssr.test.ts), [MotionControls.dom.test.ts](../../../../tests/unit/presentation/display/MotionControls.dom.test.ts), [CarouselControls.dom.test.ts](../../../../tests/unit/presentation/display/CarouselControls.dom.test.ts), [CarouselSwipe.browser.test.ts](../../../../tests/unit/presentation/display/CarouselSwipe.browser.test.ts), [MotionGeometry.browser.test.ts](../../../../tests/unit/presentation/display/MotionGeometry.browser.test.ts). Consult the named test assertions for the behavior actually covered.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.

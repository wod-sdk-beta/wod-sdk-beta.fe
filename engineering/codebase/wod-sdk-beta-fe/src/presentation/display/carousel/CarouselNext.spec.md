# CarouselNext

Renders the step-forward nav button.

Source: [CarouselNext.vue](CarouselNext.vue).

Public import: `import { CarouselNext } from '@wod-sdk-beta/fe/presentation/display';`.

## Contract

- Mount within the owner supplying `useCarouselContext`; a compound part is not an independent root.
- Disabled on the last slide unless the carousel loops, and always with one slide or none: dimmed to 40%, it lets pointer
  input through. With one slide it is also `inert`, so a click lands on whatever lies beneath — a card's link.
- Shows per the root's `controls`: with `hover`, hidden until the carousel is hovered or holds focus within, always under
  `(hover: none)`; a disabled arrow reveals at 40%.
- `aria-label` and `type` stay fallthrough attributes over the localized defaults.
- A caller's `click` listener runs first; a prevented default holds the slide.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.

## Props

| Prop | Type | Required | Default | Meaning |
|---|---|---|---|---|
| `variant` | `CarouselNavVariant` | no | `CarouselNavVariant.Surface` | The arrow's surface: `surface` (page pill with a hairline ring) or `glass` (a frosted dark pill with light text that reads over any photo; solid under reduced transparency). |

## Emits

None declared.

## Slots

| Slot | Signature | Meaning |
|---|---|---|
| `default` | `default(): unknown` | Replaces the chevron. |

## Exposed handle

`{ el }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Behavior tests: [CarouselControls.dom.test.ts](../../../../tests/unit/presentation/display/CarouselControls.dom.test.ts), [CarouselSwipe.browser.test.ts](../../../../tests/unit/presentation/display/CarouselSwipe.browser.test.ts).
- Public render fixture: [DisplayExamples.ts](../../../../apps/playground/src/gallery/fixtures/DisplayExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.

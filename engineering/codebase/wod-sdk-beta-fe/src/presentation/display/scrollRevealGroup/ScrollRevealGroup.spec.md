# ScrollRevealGroup

Renders its content hidden until it enters the viewport, then fades it in with the chosen effect.

Source: [ScrollRevealGroup.vue](ScrollRevealGroup.vue).

Public import: `import { ScrollRevealGroup } from '@wod-sdk-beta/fe/presentation/display';`.

## Contract

- An `IntersectionObserver` reveals the content at `threshold`; the root then carries `data-revealed`. Content so large that the screen never holds that fraction of it reveals at its first pixel.
- With `isOnce` the first reveal stops the watching; without it the content hides again when it scrolls out.
- Reduced motion, or a runtime without `IntersectionObserver`, shows the content with no watching; reduced motion also drops the transition and transform.
- The server renders the content hidden.
- `class` and `style` merge onto the root, the caller's `style` winning; every other attribute goes to the root.
- Unmount stops the watching.

## Props

| Prop | Type | Required | Default | Meaning |
|---|---|---|---|---|
| `effect` | `ScrollRevealGroupEffect` | no | `ScrollRevealGroupEffect.Fade` | The enter animation: `Fade`, `SlideUp`, `SlideDown`, `SlideLeft`, `SlideRight` or `Zoom`. |
| `durationMs` | `number` | no | `600` | The transition length in ms. Default `600`. |
| `delayMs` | `number` | no | `0` | The transition delay in ms. Default `0`. |
| `threshold` | `number` | no | `0.1` | The visible fraction that counts as revealed; content too large for it reveals at once. |
| `isOnce` | `boolean` | no | `true` | The reveal-once flag; `false` hides the content again when it scrolls out. |
| `as` | `HtmlElement` | no | `HtmlElement.Div` | The rendered tag. |

## Emits

None declared.

## Slots

| Slot | Signature | Meaning |
|---|---|---|
| `default` | `default(): unknown` | The revealed content. |

## Exposed handle

`{ el }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Behaviour: [ScrollRevealGroup.dom.test.ts](../../../../tests/unit/presentation/display/ScrollRevealGroup.dom.test.ts), [MotionGeometry.browser.test.ts](../../../../tests/unit/presentation/display/MotionGeometry.browser.test.ts).
- Public render fixture: [DisplayExamples.ts](../../../../apps/playground/src/gallery/fixtures/DisplayExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.

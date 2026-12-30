# MarqueeGroup

Renders children scrolling continuously, duplicated once for a seamless loop.

Source: [MarqueeGroup.vue](MarqueeGroup.vue).

Public import: `import { MarqueeGroup } from '@wod-sdk-beta/fe/presentation/display';`.

## Contract

- The pause button stays in view at the end of the box (the foot of a vertical one), however long the content.
- `direction` is physical: `left` moves left in a right-to-left page too.
- The built-in pause button (the kit `Button`) pauses animation persistently until resumed; leaving hover does not clear the user choice.
- The second rendered copy is aria-hidden and inert; it cannot duplicate keyboard targets.
- Reduced motion removes scrolling and hides the pause action.
- The pause button has one name (`pauseLabel`) in both states; `aria-pressed` carries whether the animation is paused.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.

## Props

| Prop | Type | Required | Default | Meaning |
|---|---|---|---|---|
| `direction` | `MarqueeGroupDirection` | no | `MarqueeGroupDirection.Left` | The scroll direction. Default `left`. |
| `durationMs` | `number` | no | `30000` | How long one copy of the content takes to pass, in ms. |
| `canPauseOnHover` | `boolean` | no | `true` | The pause-while-hovered behaviour. Default `true`. |
| `pauseLabel` | `string` | no | `'Pause animation'` | The localized name of the pause button. It stays the same while paused; `aria-pressed` carries the state. |
| `gap` | `Gap` | no | `Gap.Step12` | The space between repeated items, a step of the spacing scale; `Step12` is 3rem. |

## Emits

None declared.

## Slots

| Slot | Signature | Meaning |
|---|---|---|
| `default` | `default(): unknown` | The items, rendered twice. |

## Exposed handle

`{ el }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Public render fixture: [DisplayExamples.ts](../../../../apps/playground/src/gallery/fixtures/DisplayExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Focused test references: [MotionGeometry.browser.test.ts](../../../../tests/unit/presentation/display/MotionGeometry.browser.test.ts), [MotionControls.dom.test.ts](../../../../tests/unit/presentation/display/MotionControls.dom.test.ts). Consult the named test assertions for the behavior actually covered.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.

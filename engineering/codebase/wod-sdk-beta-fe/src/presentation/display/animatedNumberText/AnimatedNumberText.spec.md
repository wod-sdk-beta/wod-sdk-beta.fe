# AnimatedNumberText

Renders a number that tweens to `value`: from its previous value on every change, or from `from` on the first run.

Source: [AnimatedNumberText.vue](AnimatedNumberText.vue).

Public import: `import { AnimatedNumberText } from '@wod-sdk-beta/fe/presentation/display';`.

## Contract

- Assistive technology reads the final value once: the root holds a `sr-only` span with the formatted target and an `aria-hidden` span with the animated frame (or the `value` slot). A reader never hears the frames; a test that reads the root's text sees the final value twice, so read the `aria-hidden` span for the frame.
- With `from`, the first run counts from it; without it the first value shows at once. A later `value` continues from the number on screen.
- `canTriggerOnView` holds `from` until a fifth of the number is in view, then counts once to the value current at that moment. It needs `from`; without `IntersectionObserver` the count starts on mount.
- Only a new `value` (or `from`, or motion setting) starts a run: a changed `durationMs` or `easing`, such as an inline function, is read by the next one.
- The frame loop is `useNumberTween` from `foundation/animation`; a duration that is not a positive finite number settles at the target at once.
- Reduced motion shows the target at once, and turning it on stops a running tween.
- The server renders `from`, or `value` without it, in the animated span and the target for readers; no frame is requested.
- Unmount cancels the tween and stops watching the viewport.
- `class` merges with `tabular-nums`; every other attribute goes to the root element.

## Props

| Prop       | Type                        | Required | Default         | Meaning                                                                          |
| ---------- | --------------------------- | -------- | --------------- | -------------------------------------------------------------------------------- |
| `value`    | `number`                    | yes      | —               | The target value; every change tweens the display from where it currently sits. |
| `from`     | `number`                    | no       | —               | The value the first run counts from; without it the first value shows at once.  |
| `durationMs` | `number`                  | no       | `500`           | The tween length in ms, read when a run starts.                                  |
| `easing`   | `(t: number) => number`     | no       | `easeOutCubic`  | The easing applied to the tween's normalized time. Default `easeOutCubic`.       |
| `format`   | `(value: number) => string` | no       | `defaultFormat` | The value formatter. Rich content → the `value` slot.                            |
| `canTriggerOnView` | `boolean`           | no       | `false`         | Holds `from` until the number first comes into view, then counts.                |
| `as`       | `HtmlElement`                | no       | `HtmlElement.Span` | The rendered tag.                                                             |

## Emits

None declared.

## Slots

| Slot    | Signature                                                     | Meaning                                                                     |
| ------- | ------------------------------------------------------------- | --------------------------------------------------------------------------- |
| `value` | `value?(props: { value: number; display: string }): unknown;` | The rich override for the formatted number — receives the live tween value. |

## Exposed handle

`{ el }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Tween test: [NumberTween.dom.test.ts](../../../../tests/unit/presentation/display/NumberTween.dom.test.ts); on the server: [UseNumberTween.ssr.test.ts](../../../../tests/unit/foundation/animation/UseNumberTween.ssr.test.ts) and `AnimatedNumberText server-renders` in [Display.ssr.test.ts](../../../../tests/unit/presentation/display/Display.ssr.test.ts).
- Public render fixture: [DisplayExamples.ts](../../../../apps/playground/src/gallery/fixtures/DisplayExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.

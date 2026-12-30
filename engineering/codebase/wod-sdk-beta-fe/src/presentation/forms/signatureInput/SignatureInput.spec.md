# SignatureInput

Renders a pad the reader signs with a pointer — mouse, pen or finger — plus undo and clear, and reports the signature as an image data URL.

Source: [SignatureInput.vue](SignatureInput.vue).

Public import: `import { SignatureInput, SignatureFormat } from '@wod-sdk-beta/fe/presentation/forms';`.

## Contract

- The model is a data URL, or `null` when unsigned. `modelValue` / `update:modelValue` and `defaultValue` follow the shared controlled-state helper. A change is reported when a stroke ends, on undo and on clear — never mid-stroke.
- `format: 'svg'` (default) exports a vector `image/svg+xml` data URL built from the strokes, with no canvas needed. `'png'` exports the canvas bitmap at the device pixel ratio, falling back to SVG where no 2D context exists.
- The value is the truth: strokes stay on the pad while the held signature is the one they were exported as. An owner that clears it, puts another in place or declines a stroke takes the strokes off.
- An incoming value cannot be turned back into strokes, so it shows as an image until the reader signs again. The first new stroke replaces it; clear removes it.
- The bitmap tracks the pad's CSS size at the device pixel ratio and repaints the strokes on resize. Strokes keep CSS-pixel coordinates, so shrinking the pad crops them.
- One pointer draws at a time, outside the pad too, and its stroke ends on the lift or when the browser takes the pointer; a pad that locks under the pen drops the stroke; the pad takes `touch-action: none`, so a finger draws instead of scrolling. Undo removes the last stroke; clear removes everything.
- Keyboard users cannot draw. The canvas is a `role="img"` named by the caller's `aria-label`, the `Field` label or the localized `SignatureInput.label`. A polite status (`Signed` / `Not signed`) reports the state. Offer a typed-name alternative where a signature is required.
- Disabled, read-only and invalid states fall back to the surrounding `Field`; locked pads ignore the pen and disable undo and clear. The canvas carries the field's id, label and messages; `class` and other attributes reach the root.
- A `name` ships the data URL in a hidden input. A form reset drops the strokes and restores the initial signature.

## Props

| Prop | Type | Required | Default | Meaning |
|---|---|---|---|---|
| `modelValue` | `string \| null` | no | — | The signature data URL, controlled — the `v-model` target. |
| `defaultValue` | `string \| null` | no | `null` | The initial signature when uncontrolled. |
| `format` | `SignatureFormat` | no | `'svg'` | The export format. |
| `penColor` | `string` | no | text color | The ink color. |
| `penWidth` | `number` | no | `2.5` | The stroke width in CSS pixels. |
| `placeholder` | `string` | no | `'Sign here'` | The hint on an empty pad; localized as `SignatureInput.placeholder`. |
| `isDisabled` | `boolean` | no | Field state | Blocks drawing and the controls. |
| `isReadOnly` | `boolean` | no | Field state | Keeps the signature and refuses changes. |
| `isInvalid` | `boolean` | no | Field state | Styles the pad as invalid. |
| `name` | `string` | no | — | The hidden input name. |
| `id` | `string` | no | — | The pad's id; auto-filled from the surrounding field. |

## Emits

| Event | Signature | Meaning |
|---|---|---|
| `update:modelValue` | `'update:modelValue': [signature: string \| null];` | Fires when a stroke ends, on undo and on clear. |

## Slots

None.

## Exposed handle

`{ el }` — the root element.

## Internal

[SignatureExtensions.ts](SignatureExtensions.ts) draws one stroke on the canvas and writes the strokes as an SVG data URL.

## Verification

- Public render fixture: [FormsExamples.ts](../../../../apps/playground/src/gallery/fixtures/FormsExamples.ts).
- Focused tests: [SignatureInput.dom.test.ts](../../../../tests/unit/presentation/forms/SignatureInput.dom.test.ts) — SVG paths, dots, undo, clear, saved signatures, owned values, a lock mid-stroke, lost pointers, read-only and localization; [SignatureInput.browser.test.ts](../../../../tests/unit/presentation/forms/SignatureInput.browser.test.ts) — real canvas ink at the device pixel ratio and PNG export.

## Editing guarantees

Read-only: the pad takes the muted surface, a default cursor and the "Read only" description (an `img` has no `aria-readonly`); strokes, undo and clear are unavailable.

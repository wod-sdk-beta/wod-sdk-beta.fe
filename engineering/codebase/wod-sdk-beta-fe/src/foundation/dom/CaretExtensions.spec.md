# CaretExtensions

Measures where a text offset renders inside a textarea.

Source: [CaretExtensions.ts](CaretExtensions.ts). Internal: not exported from the barrel.

## Contract

- `CaretExtensions.offsetOf(textarea, offset)` returns `{ top, left, height }` in pixels: the position of the character at
  `offset` relative to the textarea's border box, with the textarea's own scroll applied, and the height of its line.
- A textarea exposes no position for its text, so the measure lays the same text out in a hidden copy with the styles
  that move it, then removes the copy. Call it in the browser only.
- `height` is the computed `line-height`, else the height of the measured character.

## Verification

- [CaretExtensions.dom.test.ts](../../../tests/unit/foundation/dom/CaretExtensions.dom.test.ts); real positions in
  [MentionInput.browser.test.ts](../../../tests/unit/presentation/forms/MentionInput.browser.test.ts).

# MentionExtensions

The text rules of a mention: which one the caret is in, and what a pick leaves behind.

Source: [MentionExtensions.ts](MentionExtensions.ts). Internal: not exported from the barrel.

## Contract

- `find(text, caret, trigger)` returns `{ start, query }` for the last `trigger` before the caret that opens the text or
  follows whitespace, while no whitespace stands between it and the caret; else `null`.
- `insert(text, mention, caret, picked)` replaces the text from the trigger to the caret with `picked` and a space, adds
  no second space before one that is already there, and returns the text with the caret offset past the pick.

## Verification

- [MentionExtensions.dom.test.ts](../../../../tests/unit/presentation/forms/MentionExtensions.dom.test.ts).

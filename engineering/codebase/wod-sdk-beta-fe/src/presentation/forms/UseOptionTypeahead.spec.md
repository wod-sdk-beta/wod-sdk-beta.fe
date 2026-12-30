# UseOptionTypeahead

Matches typed letters to the start of an option's text as the search compares them.

Source: [UseOptionTypeahead.ts](UseOptionTypeahead.ts). Internal: not exported from the barrel.

## Contract

- It is `useTypeahead` of `foundation/selection` with `OptionSearchExtensions.fold` as its `normalize`: `e` finds `École`, and `o'z` finds `O‘zbekiston`.
- An apostrophe folds to nothing, so it is no letter of the match. The key still counts as handled: Firefox would search the page with it.

## Verification

- [SelectPickerShapes.dom.test.ts](../../../tests/unit/presentation/forms/SelectPickerShapes.dom.test.ts).

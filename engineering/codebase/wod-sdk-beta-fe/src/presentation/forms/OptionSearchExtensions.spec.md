# OptionSearchExtensions

Compares an option's text with a search query one way in every picker.

Source: [OptionSearchExtensions.ts](OptionSearchExtensions.ts). Internal: not exported from the barrel.

## Contract

- `matches(text, query, locale)` reports whether the text holds the query. Case (in the reader's locale), accents and apostrophe lookalikes do not count, and the query is trimmed; an empty one matches everything.
- `filter(options, query, locale)` returns the options whose text holds the query, in their order, and the list itself for an empty query. `textOf(option)` is that text: the option's `searchText`, else its label.
- `fold(text, locale)` writes a text as both sides compare it; type-to-select goes through it too, see [UseOptionTypeahead](UseOptionTypeahead.spec.md).
- The letters of a script stay apart: only combining marks fold, so `é` matches `e` and `o‘` matches `o`, while `ø` does not match `o`.

## Verification

- [OptionSearchExtensions.dom.test.ts](../../../tests/unit/presentation/forms/OptionSearchExtensions.dom.test.ts).

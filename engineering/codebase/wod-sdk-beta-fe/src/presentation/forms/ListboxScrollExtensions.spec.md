# ListboxScrollExtensions

Scrolls a list to a row without moving the page.

Source: [ListboxScrollExtensions.ts](ListboxScrollExtensions.ts). Internal: not exported from the barrel.

## Contract

- `reveal(list, row)` scrolls the list by the least that puts the row in sight. It reads layout offsets, which an entry animation that scales the panel does not change.
- Use it for a highlight the picker sets itself, such as the picked row of an opening panel. A key of the reader goes through `scrollIntoView`, which may move the page as well.

## Verification

- [PickerLongList.browser.test.ts](../../../tests/unit/presentation/forms/PickerLongList.browser.test.ts).

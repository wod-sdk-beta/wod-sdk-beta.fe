# UseGridEntryFocus

Moves focus onto the tab stop of a month or period grid when its panel mounts with focus inside it.

Source: [UseGridEntryFocus.ts](UseGridEntryFocus.ts). Internal: not exported from the barrel.

## Contract

- `useGridEntryFocus(panel, grid)` takes the framed panel and the grid inside it; call it in `setup()`.
- A popover's focus trap focuses the first button of the panel, which pages the grid. One frame after the mount the focus moves on to the grid's `tabindex="0"` cell.
- A panel mounted without focus inside it, such as a calendar on the page, takes none.
- An unmount cancels the pending frame.

## Verification

- [UseGridEntryFocus.dom.test.ts](../../../tests/unit/presentation/forms/UseGridEntryFocus.dom.test.ts).

# UseActiveDescendant

Points an element at its highlighted row through `aria-activedescendant`.

Source: [UseActiveDescendant.ts](UseActiveDescendant.ts). Internal: not exported from the barrel.

## Contract

- `useActiveDescendant(element, activeId)` writes the attribute after each render and each change of the id, and removes it for `null`.
- It is no template binding: the render that draws a list draws its slot too, so a bound id would redraw every row on every move. A list of 1,000 rows took over 30 ms per arrow key that way.
- The server renders no attribute, since no row is highlighted there.

## Verification

- [ListboxPicker.dom.test.ts](../../../tests/unit/presentation/forms/ListboxPicker.dom.test.ts).

# UseOptionRegistry

Joins the options a picker lists with the ones its mounted rows register, and remembers every label it saw.

Source: [UseOptionRegistry.ts](UseOptionRegistry.ts). Internal: not exported from the barrel.

## Contract

- `items` holds one entry per value: the listed options in their order, each replaced by the mounted row of its value, then the rows no option lists.
- A row registers under its own symbol, so the detached rows of a closed panel and the rows of an opening one can overlap for a moment. Registering an equal option again changes nothing: a row whose `value` object is written anew on each render would otherwise render the slot it lies in without end.
- `labelOf(value)` still answers after the row or the option left. `isListed(value)` reads the listed options alone.
- Values compare through `isEqual`, by identity without it. `null` equals only itself and never reaches `isEqual`.

## Verification

- [UseOptionRegistry.dom.test.ts](../../../tests/unit/presentation/forms/UseOptionRegistry.dom.test.ts), and through a picker in [SelectPickerOptions.dom.test.ts](../../../tests/unit/presentation/forms/SelectPickerOptions.dom.test.ts).

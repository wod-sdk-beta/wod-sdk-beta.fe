# UseFieldWiring

Gives one control the surrounding `Field`'s id, `aria-labelledby`, `aria-describedby`, invalid and required state.

Source: [UseFieldWiring.ts](UseFieldWiring.ts). Internal: not exported from the barrel.

## Contract

- `useFieldWiring()` returns the field context for the first control that calls it inside a `Field`, and provides a claim to everything below it, so the field's id lands on exactly one element. A nested control that calls it gets `undefined`. The context is a live-getter object: read fields off it, never destructure.
- `claimFieldWiring()` provides the claim without reading the context, for a host whose own element carries the wiring (a trigger, a text input) and whose panel embeds controls that must stay unwired.
- `isolateFieldWiring(locks?)` is the claim plus a stand-in context for everything below the caller, for a composite that wires its own element and whose inner controls (a search input, number inputs, checkboxes) are sub-controls. They read no id, label, description, error, invalid or required state from the field, report no unreadable text to it, and still read `isDisabled` and `isReadOnly`: the field's, or those of `locks` when the composite has flags of its own (its `FieldControl` fits). The stand-in's ids are `undefined` at run time, though the context types them `string`, as a real provider always has them.
- `useFieldLocks(own)` reads the two locks a control obeys: its `own` flag, `false` included, else the field's. A disabled `FieldsetLayout` around it comes on top, and no flag undoes it. `useFieldControl`, the choice items, `RowsField` and `SortableGroup` read their locks here.
- `openFieldWiring()` ends a claim made further out. `Field` calls it, so a `Field` inside a host (a part of `AddressEditor`) wires its own control.
- Outside a `Field` none of them has a field to give; `isolateFieldWiring(locks)` still hands the locks down. The disabled and read-only flags are not part of the claim: every control still reads them from `useFieldLocks()`.
- A caller's own `id`, `aria-labelledby` or `aria-describedby` is bound after the wiring and wins.

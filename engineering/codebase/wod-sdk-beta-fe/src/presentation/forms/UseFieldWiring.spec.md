# UseFieldWiring

Gives one control the surrounding `Field`'s id, `aria-labelledby`, `aria-describedby`, invalid and required state.

Source: [UseFieldWiring.ts](UseFieldWiring.ts). Internal: not exported from the barrel.

## Contract

- `useFieldWiring()` returns the field context for the first control that calls it inside a `Field`, and provides a claim to everything below it. A nested control that calls it gets `undefined`.
- `claimFieldWiring()` provides the claim without reading the context, for a host whose own element carries the wiring (a trigger, a text input) and whose panel embeds controls that must stay unwired.
- `isolateFieldWiring()` is the claim plus a stand-in context for everything below the caller, for a composite that wires its own element and whose inner controls (a search input, number inputs, checkboxes) are sub-controls. They read no id, label, description, error, invalid or required state from the field, and still read its `isDisabled` and `isReadOnly`.
- Outside a `Field` none of them has a field to give. The disabled and read-only flags are not part of the claim: every control still reads them from `useFormControl()`.
- A caller's own `id`, `aria-labelledby` or `aria-describedby` is bound after the wiring and wins.

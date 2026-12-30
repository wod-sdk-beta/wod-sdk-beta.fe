# UseDraftValue

Keeps typed text apart from the committed value until a blur or Enter commits it.

Source: [UseDraftValue.ts](UseDraftValue.ts). Internal: not exported from the barrel.

## Contract

- `useDraftValue({ controlled, format, parse, isAllowed?, isSame?, isInactive, onInvalid })` returns a `DraftValue`, a live-getter object: read `text` and `isInvalid` off it, never destructure it. `controlled` is the whole `useControlled` result.
- Typing changes `text` alone. A blur or Enter commits it: empty text commits `null`, unchanged text or an equal value (`isSame`) commits nothing, and an accepted value is written back through `format`.
- Text that `parse` or `isAllowed` refuses stays in the field, sets `isInvalid` and calls `onInvalid`; the next edit clears the mark.
- A commit the value's owner declines shows the owner's value again on the next tick, unless the reader typed on.
- The draft follows the value's formatted text, not its identity: an owner that passes an equal value again keeps the draft being typed.
- `onNativeInput` commits a native date or time input on every change. A half-typed value (`badInput`) is left to the reader, and bounds and step to the browser's validation. A change the owner declines puts the input back on the next tick.
- An event a caller's listener prevented is ignored, and so is every edit while `isInactive`.
- `restore` drops the draft for the committed value; `reset` requests the default from the value's owner.

## Verification

- [UseDraftValue.dom.test.ts](../../../tests/unit/presentation/forms/UseDraftValue.dom.test.ts), and [DateTimeControls.dom.test.ts](../../../tests/unit/presentation/forms/DateTimeControls.dom.test.ts) through DateInput.

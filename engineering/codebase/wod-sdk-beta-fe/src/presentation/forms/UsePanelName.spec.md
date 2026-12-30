# UsePanelName

Names a picker's panel after its closed control.

Source: [UsePanelName.ts](UsePanelName.ts). Internal: not exported from the barrel.

## Contract

- `usePanelName(control, closedControl)` returns the `aria-label` and `aria-labelledby` of the closed control's element, or of the picker's `FieldControl` when the element carries neither.
- Pass the element while the panel is open and `null` while it is closed, so the name is read again on every opening. That also finds a name set on a trigger part instead of the root.

## Verification

- [SelectPickerShapes.dom.test.ts](../../../tests/unit/presentation/forms/SelectPickerShapes.dom.test.ts), [ComboboxPicker.dom.test.ts](../../../tests/unit/presentation/forms/ComboboxPicker.dom.test.ts).

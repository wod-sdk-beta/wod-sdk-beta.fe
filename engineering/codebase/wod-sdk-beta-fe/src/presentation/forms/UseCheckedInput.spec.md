# useCheckedInput

Wires the native input under a drawn checkbox, radio or switch: its state, its form's reset and its locks.

Source: [UseCheckedInput.ts](UseCheckedInput.ts). Internal: not exported from the package.

## Contract

- `useCheckedInput(props, { control, onChange, onSettle? })` returns `input`, `controlled`, `isChecked`, `settle`,
  `onChange` and `onClick`. The calling template names its input `ref="input"` and binds the last two to `change` and
  `click`.
- `modelValue` holds the state while controlled, `defaultValue` seeds it otherwise. `onChange` fires for a change by the
  reader or a form reset, never for a change of the prop.
- `settle` puts the input back on the model. It runs after every change once the owner has answered, so a declined
  change leaves nothing moved, and after a form reset. `onSettle` puts back what else the browser moved.
- A disabled or read-only input takes no change, a synthetic one included; a read-only one refuses the press itself.

## Verification

- [ControlledToggles.dom.test.ts](../../../tests/unit/presentation/forms/ControlledToggles.dom.test.ts),
  [NativeFormState.dom.test.ts](../../../tests/unit/presentation/forms/NativeFormState.dom.test.ts).

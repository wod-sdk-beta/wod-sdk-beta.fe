# UseInputControl

Resolves the id, flags, drawn state and ARIA attributes a text-like input shows, from its props and the surrounding `Field`.

Source: [UseInputControl.ts](UseInputControl.ts). Internal: not exported from the barrel.

## Contract

- `useInputControl(props, attrs, owned?)` returns computed `finalState`, `inputId`, `finalDisabled`, `finalRequired`, `finalReadOnly`, `isInvalid`, `describedBy` and `passthroughAttrs`, plus the live field context `ctx`.
- Each flag is the control's own prop (`isDisabled`, then the deprecated aliases), else the field's. The control must declare its flag props with an explicit `undefined` default, or Vue casts an absent boolean to `false` and the field never shows through.
- `isInvalid` follows the drawn state, so a standalone `state="invalid"` reaches assistive technology.
- `passthroughAttrs` is `attrs` without the `owned` names (default `class` and `value`).
- Adopted by TextInput, PasswordInput and SearchInput; EmailInput, UrlInput and TelInput are wrappers over TextInput. The other controls still carry their own copy of the flag chain.

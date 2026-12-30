# UseNativeFormReset

Routes the native reset of a form to the one owner of a value, and puts the DOM right after it.

Source: [UseNativeFormReset.ts](UseNativeFormReset.ts). Internal: not exported from the barrel.

## Contract

- `useNativeFormReset(source, reset, restore?)` returns a `revision` to key the rendered markup by. `source` is the form element, or a component that exposes it as `el`, such as `HiddenFormInput`.
- `reset` asks the owner for the default, one microtask after the event, and `revision` grows. A cancelled reset does neither.
- A control inside another one in the same form never resets on its own: the outer owner does, and the inner one only runs `restore`.
- `restore` runs once the reset has rendered, for text the browser reset by itself.
- Focus that sat inside the control stays there when the keyed markup is rendered anew: on the element with the same id, else on the one in the same place among its likes.
- An unmount removes the listener.

## Verification

- [CompositeReset.dom.test.ts](../../../tests/unit/presentation/forms/CompositeReset.dom.test.ts), [NativeFormState.dom.test.ts](../../../tests/unit/presentation/forms/NativeFormState.dom.test.ts).

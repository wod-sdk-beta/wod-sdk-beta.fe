# HiddenFormInput

Renders the hidden inputs that carry a custom control's value into its form, and the anchor that ties the control to the form's reset.

Source: [HiddenFormInput.vue](HiddenFormInput.vue).

Internal implementation: compose through the family's public exports in [index.ts](index.ts).

## Contract

- A string submits once, `null` submits an empty string, and an array repeats the name per member, so an empty array submits nothing. A single value therefore always submits; a set submits its members.
- Without a `name`, or while the control is disabled, nothing is submitted. A read-only value is.
- The inputs belong to the form of the control's `form` attribute, so the control owns `form` (`owned: ['form']`).
- The anchor always renders. Give the component's ref to `useNativeFormReset` as a `FormElementHandle`.
- It renders siblings, not a wrapper: place it straight in the control's own box, where a reset looks for the element to give focus back to.

## Props

| Prop      | Type                                      | Required | Default | Meaning                                                                         |
| --------- | ----------------------------------------- | -------- | ------- | ------------------------------------------------------------------------------- |
| `control` | `FieldControl`                            | yes      | —       | The control the inputs belong to: its disabled state and its `form`.            |
| `name`    | `string`                                  | no       | —       | The name the form submits the value under. Without one only the anchor renders. |
| `value`   | `string \| ReadonlyArray<string> \| null` | yes      | —       | A string submits once, `null` as an empty string, a set repeats the name.       |

## Emits

None declared.

## Slots

None declared.

## Exposed handle

`{ el }` — the reset anchor.

## Verification

- [HiddenFormInput.dom.test.ts](../../../tests/unit/presentation/forms/HiddenFormInput.dom.test.ts).

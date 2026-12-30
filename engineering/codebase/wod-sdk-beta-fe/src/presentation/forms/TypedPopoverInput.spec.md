# TypedPopoverInput

Renders a text field that commits typed text, with a popover panel to pick the value from instead.

Source: [TypedPopoverInput.vue](TypedPopoverInput.vue) · look: [TypedPopoverInput.variants.ts](TypedPopoverInput.variants.ts).

Internal implementation: compose through the family's public exports in [index.ts](index.ts).

## Contract

- The control is made with `isHost` and `owned: ['value']`: its input carries the field, and the panel's own controls stay out of it.
- The text and its commit are the draft's ([useDraftValue](UseDraftValue.spec.md)). Text that is no value draws the invalid surface and sets `aria-invalid`, whatever the field says, and holds the form back ([useUnreadableText](UseUnreadableText.spec.md)).
- A caller's listeners run before the draft's, so preventing the event keeps the edit out. A blur ends the edit first, so a caller's `onBlur` finds the value committed.
- The panel is a dialog that opens from the trailing button, has the name of that button (`openLabel`), and closes through the slot's `close`, on a dismissal and once the value locks.
- Under a coarse pointer the button answers taps on a 44px area and the text stops short of it, except in the `xs` field.
- `nativeType` hands over to the browser's own picker: a bare input with `min`, `max` and `step`, no button and no panel.
- The `value` attribute of a native input stays as first rendered; later text goes to its property alone, since each write of the attribute makes Firefox empty a half-typed date.
- A native form reset asks the value's owner for its default and drops an unfinished draft.
- A change of `nativeType` renders the other input over the value held, and drops an unfinished or refused draft.
- The class on this component sizes the box; the attributes on the control reach the input.

## Props

| Prop          | Type               | Required | Default | Meaning                                                                         |
| ------------- | ------------------ | -------- | ------- | ------------------------------------------------------------------------------- |
| `control`     | `FieldControl`     | yes      | —       | The control the field belongs to, made as a host that owns `value`.             |
| `draft`       | `DraftValue`       | yes      | —       | The typed text and its commit.                                                  |
| `nativeType`  | `NativePickerType` | no       | —       | The browser's own picker to render instead: `date`, `time` or `datetime-local`. |
| `min` / `max` | `string`           | no       | —       | The bounds a native input takes, as ISO text.                                   |
| `step`        | `number`           | no       | —       | The step a native input takes, in its own unit.                                 |
| `placeholder` | `string`           | no       | —       | The empty-state text of the text field.                                         |
| `size`        | `InputSize`        | no       | —       | The control size.                                                               |
| `border`      | `InputBorder`      | no       | —       | The border weight.                                                              |
| `ring`        | `InputRing`        | no       | —       | The focus-ring weight.                                                          |
| `icon`        | `IconAdapter`      | yes      | —       | The icon of the button that opens the panel.                                    |
| `openLabel`   | `string`           | yes      | —       | The accessible name of the button that opens the panel, and of the panel.       |
| `invalidMessage` | `string`        | yes      | —       | The error of text that is no value.                                             |

## Emits

None declared.

## Slots

| Slot      | Signature                                      | Meaning                                                                     |
| --------- | ---------------------------------------------- | --------------------------------------------------------------------------- |
| `panel`   | `panel(props: { close: () => void }): unknown` | The popover's panel; `close` shuts it, for a pick that completes the value. |
| `default` | `default?(): unknown`                          | What else the field's box holds, such as `HiddenFormInput`.                 |

## Exposed handle

`{ el }` — the rendered input.

## Verification

- [TypedPopoverInput.dom.test.ts](../../../tests/unit/presentation/forms/TypedPopoverInput.dom.test.ts), and [DateTimeControls.dom.test.ts](../../../tests/unit/presentation/forms/DateTimeControls.dom.test.ts) through DateInput.

# UseUnreadableText

Holds back the form of an input while it shows refused text, and keeps that text out of what a form sends.

Source: [UseUnreadableText.ts](UseUnreadableText.ts). Internal: not exported from the barrel.

## Contract

`useUnreadableText({ control, input, draft, message })` acts while `draft.isInvalid` holds, in the same turn, since Enter submits right after it ends the edit:

- A native form: the input gets `message` as its custom validity, so the browser refuses the submit and shows it. Text the browser cannot read itself (`badInput`) is left to the browser's own check and words.
- A form of the engine: the control tells its bound `Field` through `reportUnreadable` ([Field](field/Field.spec.md)), whose errors are then `message` alone and whose form does not submit. This holds under `novalidate` too.
- A plain form with `novalidate` asked for no checks: it submits, and sends the held value (`draft.heldText`) in the place of the refused text, found by the input's position among the controls of its name. So does any `FormData` read off the form.
- A field bound to another path shows the value held there. The text goes along where an array operation moved the row, which the release of the report tells.
- An input a `KeepAlive` keeps aside holds nothing back; it reports again once it is back.
- A control inside a composite that keeps the field to itself reports to no field: the composite holds the value.

## Verification

- [UnreadableInput.browser.test.ts](../../../tests/unit/presentation/forms/UnreadableInput.browser.test.ts), [UnreadableField.browser.test.ts](../../../tests/unit/formsEngine/UnreadableField.browser.test.ts) under both engines.

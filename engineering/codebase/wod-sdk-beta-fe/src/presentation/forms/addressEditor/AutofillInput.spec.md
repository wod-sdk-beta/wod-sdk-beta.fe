# AutofillInput

Renders a native text field only a browser's autofill reaches, for a picker it cannot fill in itself.

Source: [AutofillInput.vue](AutofillInput.vue).

Internal: not exported.

## Contract

- Rendered by `AddressEditor` beside a picker. It is out of the tab order and hidden from screen readers, and carries no `name`, so no form submits it.
- It reports the text a browser writes and empties itself, since a browser leaves a field that holds a value alone.
- Visually hidden, not `display: none`, which a browser does not fill.

## Props

| Prop           | Type      | Required | Default | Meaning                                                                          |
| -------------- | --------- | -------- | ------- | -------------------------------------------------------------------------------- |
| `autocomplete` | `string`  | yes      | —       | The kind of value the browser fills in, such as `country`.                       |
| `maxLength`    | `number`  | no       | —       | The greatest length: a short one asks the browser for a code in place of a name. |
| `isDisabled`   | `boolean` | no       | —       | Whether the browser may not fill the field in.                                   |

## Emits

| Event  | Payload          | Meaning                                                            |
| ------ | ---------------- | ------------------------------------------------------------------ |
| `fill` | `[text: string]` | Fires when the browser fills the field in, with the text it wrote. |

## Slots

None declared.

## Exposed handle

None.

## Verification

- Behaviour: [AddressEditor.dom.test.ts](../../../../tests/unit/presentation/forms/AddressEditor.dom.test.ts), by the events a browser sends; no test drives a real autofill.

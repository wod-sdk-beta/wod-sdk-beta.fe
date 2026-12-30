# PickerTrigger

Renders the button that shows a picker's value and opens the enclosing `Popover`, wired to the field.

Source: [PickerTrigger.vue](PickerTrigger.vue).

Internal implementation: compose through the family's public exports in [index.ts](index.ts).

## Contract

- The picker makes its control with `hasReadOnlyHint`: a button has no `aria-readonly`, so the trigger renders `ReadOnlyHint` beside itself and describes itself with it.
- The control's id, label, description and invalid state land on the button, with the picker's passthrough attributes and then the trigger's own. Listeners of both run.
- A labelled trigger is named by the label and then itself, so the value it shows is heard: a button has no value of its own. A `role="combobox"` trigger keeps the label alone, and a caller's `aria-label` stays the whole name.
- The picker passes its caller's class on: `:class="$attrs.class"`. It styles the trigger, or, while `isClearable`, the box the trigger and the × button share.
- `isClearable` shows a × button beside the icon while the picker holds a value and is not locked. It emits `clear`, and focus returns to the trigger.
- A required control describes its trigger as "Required" (`Field.required` in the locale): a button has no `aria-required`.
- A disabled trigger is a disabled button. A read-only one stays focusable and does not open.
- `asChild` wires the slot's own element instead and draws no field look, for a trigger with its own shape, such as a swatch.

## Props

| Prop | Type | Required | Default | Meaning |
|---|---|---|---|---|
| `control` | `FieldControl` | yes | — | The picker's field control, made with `hasReadOnlyHint`. |
| `size` | `InputSize` | no | `md` | The trigger size. |
| `icon` | `IconAdapter` | no | — | The icon at the inline end. |
| `isEmpty` | `boolean` | no | `false` | Whether nothing is picked, which mutes the text as a placeholder. |
| `isClearable` | `boolean` | no | `false` | Whether a × button over the trigger empties the picker. |
| `clearLabel` | `string` | no | `"Clear selection"`, localized | The × button's accessible name. |
| `asChild` | `boolean` | no | `false` | Renders the slot's own element as the trigger, wired but without a look. |

## Emits

| Event | Payload | Meaning |
|---|---|---|
| `clear` | none | The reader pressed the × button; the picker empties itself. |

## Slots

| Slot      | Signature            | Meaning                                                       |
| --------- | -------------------- | ------------------------------------------------------------- |
| `default` | `default(): unknown` | The value text, or the trigger element itself when `asChild`. |

## Exposed handle

`{ el }` — the rendered trigger.

## Verification

- The computed name of every picker that draws it: [PickerTriggerName.browser.test.ts](../../../tests/unit/presentation/forms/PickerTriggerName.browser.test.ts).
- [PickerTrigger.dom.test.ts](../../../tests/unit/presentation/forms/PickerTrigger.dom.test.ts), and [CascaderPicker.dom.test.ts](../../../tests/unit/presentation/forms/CascaderPicker.dom.test.ts) through a picker.

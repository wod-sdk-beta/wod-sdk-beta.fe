# PickerOptionContent

Renders an option as its icon, its label and its description, inside the row a picker draws.

Source: [PickerOptionContent.vue](PickerOptionContent.vue).

Internal: not exported from the barrel.

## Contract

- Every picker draws an option through it: the icon, the label and the description under it.
- A list as wide as its trigger truncates the elements marked `data-option-text`; elsewhere long text wraps.

## Props

| Prop     | Type           | Required | Default | Meaning             |
| -------- | -------------- | -------- | ------- | ------------------- |
| `option` | `PickerOption` | yes      | —       | The option to show. |

## Emits

None declared.

## Slots

None declared.

## Exposed handle

No explicit exposed handle.

## Verification

- [SelectPickerOptions.dom.test.ts](../../../tests/unit/presentation/forms/SelectPickerOptions.dom.test.ts).

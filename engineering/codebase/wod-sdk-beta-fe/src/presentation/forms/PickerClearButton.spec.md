# PickerClearButton

Renders the × button that lies over a picker's trigger, beside its icon; the caller places it with `end-*`.

Source: [PickerClearButton.vue](PickerClearButton.vue).

Internal: not exported from the barrel.

## Contract

- It lies over the trigger, not in it: a button cannot hold another one. The caller places it with `end-*` and gives the focus back to the trigger, since the button leaves with the value.
- Its target is at least 24px, and 44px under a coarse pointer outside the dense `xs` step.
- Place a `PickerClearGap` inside the trigger so its text stops before the button.

## Props

| Prop    | Type        | Required | Default | Meaning                                         |
| ------- | ----------- | -------- | ------- | ----------------------------------------------- |
| `label` | `string`    | yes      | —       | The accessible name, such as `Clear selection`. |
| `size`  | `InputSize` | no       | `md`    | The size of the trigger it lies on.             |

## Emits

None declared.

## Slots

None declared.

## Exposed handle

No explicit exposed handle.

## Verification

- [PickerTrigger.dom.test.ts](../../../tests/unit/presentation/forms/PickerTrigger.dom.test.ts), [FormTouchTargets.browser.test.ts](../../../tests/unit/presentation/forms/FormTouchTargets.browser.test.ts).

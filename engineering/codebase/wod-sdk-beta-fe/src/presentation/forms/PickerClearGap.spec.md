# PickerClearGap

Renders the empty room of a `PickerClearButton` and the line between it and the trigger's icon.

Source: [PickerClearGap.vue](PickerClearGap.vue).

Internal: not exported from the barrel.

## Contract

- Place it inside the trigger, before its icon: it keeps the room of a `PickerClearButton` free and draws the line between the two. Hidden from assistive technology.

## Props

| Prop   | Type        | Required | Default | Meaning                  |
| ------ | ----------- | -------- | ------- | ------------------------ |
| `size` | `InputSize` | no       | `md`    | The size of the trigger. |

## Emits

None declared.

## Slots

None declared.

## Exposed handle

No explicit exposed handle.

## Verification

- [PickerTrigger.dom.test.ts](../../../tests/unit/presentation/forms/PickerTrigger.dom.test.ts).

# PeriodPicker

Renders the trigger and popover shared by `MonthPicker` and `YearPicker`, in period-index space.

Source: [PeriodPicker.vue](PeriodPicker.vue).

## Contract

Internal implementation: the public pickers convert their models at the boundary.

- The model is a period index (`null` picks nothing) and follows the shared controlled-state helper; picking closes the popover.
- The panel is a dialog named as the trigger is, else by the placeholder.
- The trigger is [PickerTrigger](PickerTrigger.spec.md), wired to the surrounding `Field`; attributes and `class` reach it.
- The trigger shows the localized long month and year, or the year, unless `formatIndex` is supplied.
- A `name` submits `serializeIndex(value)`, empty with none picked; a native form reset restores the default.

## Props

| Prop | Type | Required | Default | Meaning |
|---|---|---|---|---|
| `kind` | `PeriodKind` | yes | — | Months or years. |
| `modelValue` | `number \| null` | no | — | The picked index, controlled. |
| `defaultValue` | `number \| null` | no | `null` | The initial index when uncontrolled. |
| `min` / `max` | `number \| null` | no | `null` | The selectable range. |
| `isIndexDisabled` | `(index: number) => boolean` | no | — | The custom disable predicate. |
| `formatIndex` | `(index: number) => string` | no | — | The trigger formatter. |
| `serializeIndex` | `(index: number) => string` | yes | — | The hidden input serializer. |
| `placeholder` | `string` | yes | — | The trigger text with nothing picked. |
| `name` | `string` | no | — | The hidden input name. |
| `isClearable` | `boolean` | no | — | A × button on the trigger empties the picker while it holds a value and is not locked. |
| `clearLabel` | `string` | no | `'Clear selection'` | The × button's accessible name; localized as `SelectPicker.clearLabel`. |
| `size` | `InputSize` | no | — | The trigger size. |
| `id` | `string` | no | Field id | The control's id. |
| `isDisabled` | `boolean` | no | Field state | Blocks interaction. |
| `isReadOnly` | `boolean` | no | Field state | Keeps the value but blocks changes. |
| `isRequired` | `boolean` | no | Field state | The required state. |
| `isInvalid` | `boolean` | no | Field state | Draws the invalid surface. |

## Emits

| Event | Signature | Meaning |
|---|---|---|
| `update:modelValue` | `[index: number \| null]` | Fires when the reader picks a cell or clears the pick. |

## Slots

None declared.

## Exposed handle

`{ el }` — the trigger element.

## Verification

- Exercised through [PeriodPickers.dom.test.ts](../../../tests/unit/presentation/forms/PeriodPickers.dom.test.ts) and [DateControlWiring.dom.test.ts](../../../tests/unit/presentation/forms/DateControlWiring.dom.test.ts).

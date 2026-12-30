# HeatmapCalendarGridTooltip

Renders the one tooltip of a `HeatmapCalendarGrid`'s days, in the top layer, above the day and inside the viewport.

Source: [HeatmapCalendarGridTooltip.vue](HeatmapCalendarGridTooltip.vue).

Internal implementation: compose through the family’s public exports in [index.ts](index.ts).

## Contract

- The grid passes `source` once and never reads the hint in its template; this component alone redraws per hint.
- Shows nothing while the hint is `null`; else a `role="tooltip"` with the hint's label, anchored to its cell.

## Props

| Prop     | Type                                                          | Required | Default | Meaning          |
| -------- | ------------------------------------------------------------- | -------- | ------- | ---------------- |
| `source` | `{ readonly hint: ShallowRef<HeatmapCalendarGridHint \| null> }` | yes      | —       | Holds the hint. |

## Emits

None declared.

## Slots

None declared.

## Verification

- Exercised through its owning family:
  [HeatmapCalendarGrid.dom.test.ts](../../../../tests/unit/presentation/display/HeatmapCalendarGrid.dom.test.ts).

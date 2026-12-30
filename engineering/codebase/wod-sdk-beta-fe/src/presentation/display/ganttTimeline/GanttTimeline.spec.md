# GanttTimeline

Renders a GanttTimeline chart — a task label column beside a day-scaled timeline of bars and milestones.

Source: [GanttTimeline.vue](GanttTimeline.vue).

Public import: `import { GanttTimeline } from '@wod-sdk-beta/fe/presentation/display';`.

## Contract

- A named group (`GanttTimeline.ganttTimelineChart`, `Gantt chart`); the label column's head is `GanttTimeline.task`.
- Months and task dates are written in the active `LocaleProvider` locale. A bar is named `{label}: {start} – {end}`.
- The header names a month over the first day drawn and over each 1st.
- A bar is drawn for its days inside the range, with the days done filled; a task outside the range keeps its row alone.
- The today line follows the viewer's day and moves at midnight, on the page's shared clock
  ([UseMinuteClock.spec.md](../../../foundation/datetime/hooks/UseMinuteClock.spec.md)).
- Days run in the reading direction: under `dir="rtl"` the bars and the arrows, milestones and today line are mirrored.
- Each milestone's `label` is the `<title>` of its marker.
- The day gridlines and weekend shading are one layer under all the rows.
- Automatic attribute inheritance is disabled; `class` merges onto the root and every other attribute reaches it.

## Props

| Prop | Type | Required | Default | Meaning |
|---|---|---|---|---|
| `tasks` | `ReadonlyArray<GanttTimelineTask>` | yes | `() => []` | The tasks, one per row. |
| `dependencies` | `ReadonlyArray<GanttTimelineDependency>` | no | `() => []` | The arrows between tasks. |
| `milestones` | `ReadonlyArray<GanttTimelineMilestone>` | no | `() => []` | The dated markers. |
| `from` | `Temporal.PlainDate` | no | the earliest task start, else today | The first day drawn. |
| `to` | `Temporal.PlainDate` | no | the latest task end, else the first day | The last day drawn. |
| `cellWidth` | `number` | no | `40` | The width of one day (px). |
| `rowHeight` | `number` | no | `36` | The height of one row (px). |
| `labelWidth` | `number` | no | `200` | The width of the label column (px). |
| `hasWeekends` | `boolean` | no | `true` | Shades the weekends. |

## Emits

| Event | Signature | Meaning |
|---|---|---|
| `task-click` | `'task-click': [task: GanttTimelineTask];` | Fires when a task bar is clicked. |

## Slots

| Slot | Signature | Meaning |
|---|---|---|
| `task` | `task?(props: { task: GanttTimelineTask }): unknown;` | Overrides a task's label, in both the label column and the bar. |

## Exposed handle

`{ el: root }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Public render fixture: [DisplayExamples.ts](../../../../apps/playground/src/gallery/fixtures/DisplayExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Focused tests: [GanttTimeline.dom.test.ts](../../../../tests/unit/presentation/display/GanttTimeline.dom.test.ts) (names,
  range, clipped bars, today), [TimeGridsRtl.browser.test.ts](../../../../tests/unit/presentation/display/TimeGridsRtl.browser.test.ts),
  [DisplayRequiredProps.dom.test.ts](../../../../tests/unit/presentation/display/DisplayRequiredProps.dom.test.ts).
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.

# EventCalendarEventRow

Renders one event of a list view as a button: its color dot, label and time.

Source: [EventCalendarEventRow.vue](EventCalendarEventRow.vue).

Internal implementation: compose through the family’s public exports in [index.ts](index.ts).

## Contract

- The root is a `<button>`; `class` merges onto it and every other attribute reaches it.
- The dot takes the event's `color`, else the theme's primary.
- The label is the event's, else `(no title)` (`EventCalendarViewer.untitled`).
- The time, in `timeZone`: the days of a span of several days, else `All day`, the start of an event that takes no
  time, or start and end.

## Props

| Prop        | Type                       | Required | Default       | Meaning                                                |
| ----------- | -------------------------- | -------- | ------------- | ------------------------------------------------------ |
| `event`     | `EventCalendarViewerEvent` | yes      | —             | The event the row writes.                              |
| `timeZone`  | `string`                   | yes      | —             | The zone its days and times are written in.            |
| `density`   | `Density`                  | no       | `comfortable` | The room it takes: day list, agenda or day sheet.      |
| `isOngoing` | `boolean`                  | no       | `false`       | Marks an event that started before the listed days.    |

## Emits

| Event    | Signature                      | Meaning                     |
| -------- | ------------------------------ | --------------------------- |
| `select` | `select: [event: MouseEvent];` | Fires when the row is pressed. |

## Slots

None declared.

## Verification

- Exercised through its owning family: [EventCalendarViewerDays.dom.test.ts](../../../../tests/unit/presentation/display/EventCalendarViewerDays.dom.test.ts)
  covers the dot, the multi-day label, the untitled name and the press.

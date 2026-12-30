# MonthDaySheet

Renders the events of one day of a month grid in a dialog, a bottom sheet on a phone.

Source: [MonthDaySheet.vue](MonthDaySheet.vue).

Internal implementation: compose through the family’s public exports in [index.ts](index.ts).

## Contract

- Lists every event that touches `day` in `timeZone`, start ascending, as spacious rows
  ([EventCalendarEventRow.spec.md](EventCalendarEventRow.spec.md)).
- The title is the day; the description counts its events; a day without one says so (`MonthView.noEvents`).

## Props

| Prop       | Type                                      | Required | Default | Meaning                       |
| ---------- | ----------------------------------------- | -------- | ------- | ----------------------------- |
| `day`      | `Temporal.PlainDate`                      | yes      | —       | The day the sheet lists.      |
| `events`   | `ReadonlyArray<EventCalendarViewerEvent>` | yes      | —       | The calendar's events.        |
| `timeZone` | `string`                                  | yes      | —       | The zone events project into. |
| `open`     | `boolean`                                 | yes      | —       | Whether the sheet shows.      |

## Emits

| Event         | Signature                                           | Meaning                             |
| ------------- | --------------------------------------------------- | ----------------------------------- |
| `update:open` | `'update:open': [open: boolean];`                   | Fires when the reader closes it.    |
| `event-click` | `'event-click': [event: EventCalendarViewerEvent];` | Fires when an event row is pressed. |

## Slots

None declared.

## Verification

- Exercised through its owning family: [EventCalendarViewerDays.dom.test.ts](../../../../tests/unit/presentation/display/EventCalendarViewerDays.dom.test.ts).

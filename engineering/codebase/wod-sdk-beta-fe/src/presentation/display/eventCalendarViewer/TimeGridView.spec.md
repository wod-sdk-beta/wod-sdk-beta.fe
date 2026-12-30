# TimeGridView

Renders the week / day time grid of an `EventCalendarViewer`.

When the week grid's hour gutter and seven day columns exceed the available width, the week becomes a vertical day list. A single day keeps its hour grid.

Source: [TimeGridView.vue](TimeGridView.vue).

Internal implementation: compose through the family’s public exports in [index.ts](index.ts).

## Contract

- The now line crosses today's column at the time in `timeZone` and moves each minute, on the page's shared clock.
- A block is labelled with the event's own start, also where the event is drawn from midnight or from the first hour.
- The all-day strip draws up to three rows of pills and folds the rest into `+N more`, again at each new width. The hour
  gutter follows the strip's height, so each hour stays level with its row.
- Today's column header, or its heading in the list, carries `aria-current="date"`.
- The week list draws each event as a compact row ([EventCalendarEventRow.spec.md](EventCalendarEventRow.spec.md)).
- Compose using the props, slots and events below. Preserve the rendered element’s native semantics and provide the required content/data.
- Undeclared attributes follow Vue fallthrough to the rendered root when the component has a single element root.
- A column header and a slot's accessible name write the weekday through the viewer's date names, so a runtime with no data for the locale still reads the SDK's weekday word; the day number and the header's pattern stay `Intl`'s.

## Props

| Prop        | Type                                      | Required | Default | Meaning                          |
| ----------- | ----------------------------------------- | -------- | ------- | -------------------------------- |
| `today`     | `Temporal.PlainDate`                      | yes      | —       | Today in `timeZone`; its column takes the now line. |
| `timeZone`  | `string`                                  | yes      | —       | The zone events project into.    |
| `events`    | `ReadonlyArray<EventCalendarViewerEvent>` | yes      | —       | The events, start ascending.     |
| `days`      | `number`                                  | yes      | —       | How many day columns to draw.    |
| `firstDay`  | `Temporal.PlainDate`                      | yes      | —       | The day of the first column.     |
| `hourRange` | `readonly [number, number]`               | yes      | —       | The first and last hour.         |

## Emits

| Event         | Signature                                                 | Meaning                                   |
| ------------- | --------------------------------------------------------- | ----------------------------------------- |
| `event-click` | `'event-click': [event: EventCalendarViewerEvent];`       | Fires when an event block is clicked.     |
| `slot-click`  | `'slot-click': [day: Temporal.PlainDate, hour?: number];` | Fires when an empty hour cell is clicked. |

## Slots

None declared.

## Exposed handle

No explicit exposed handle.

## Verification

- This internal part is exercised through its owning family; no independent public render fixture is claimed.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.

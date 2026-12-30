# AgendaView

Renders the chronological agenda list of an `EventCalendarViewer`.

Source: [AgendaView.vue](AgendaView.vue).

Internal implementation: compose through the family’s public exports in [index.ts](index.ts).

## Contract

- Lists the events that run or start within 31 days of `focusDay`; a running one sits under that day, marked `Ongoing`.
- Each event is a comfortable row ([EventCalendarEventRow.spec.md](EventCalendarEventRow.spec.md)) titled by its label, else `(no title)`.
- Today's heading carries `aria-current="date"`.
- Compose using the props, slots and events below. Preserve the rendered element’s native semantics and provide the required content/data.
- Undeclared attributes follow Vue fallthrough to the rendered root when the component has a single element root.
- A day heading writes its weekday and month through the viewer's date names, so a runtime with no data for the locale still reads the SDK's words; the day number and the heading's pattern stay `Intl`'s.

## Props

| Prop       | Type                                      | Required | Default | Meaning                          |
| ---------- | ----------------------------------------- | -------- | ------- | -------------------------------- |
| `focusDay` | `Temporal.PlainDate`                      | yes      | —       | The first day the list covers.   |
| `today`    | `Temporal.PlainDate`                      | yes      | —       | Today in `timeZone`.             |
| `timeZone` | `string`                                  | yes      | —       | The zone events project into.    |
| `events`   | `ReadonlyArray<EventCalendarViewerEvent>` | yes      | —       | The events to list.              |

## Emits

| Event         | Signature                                           | Meaning                              |
| ------------- | --------------------------------------------------- | ------------------------------------ |
| `event-click` | `'event-click': [event: EventCalendarViewerEvent];` | Fires when an agenda row is clicked. |

## Slots

None declared.

## Exposed handle

No explicit exposed handle.

## Verification

- This internal part is exercised through its owning family; no independent public render fixture is claimed.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.

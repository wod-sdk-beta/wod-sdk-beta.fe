# MonthView

Renders the month grid of an `EventCalendarViewer`.

Source: [MonthView.vue](MonthView.vue).

Internal implementation: compose through the family’s public exports in [index.ts](index.ts).

## Contract

- Compose using the props, slots and events below. Preserve the rendered element’s native semantics and provide the required content/data.
- Undeclared attributes follow Vue fallthrough to the rendered root when the component has a single element root.
- Weekday headers are `weekdayName` short names, rotated to start on `weekStartsOn`; a bar's date range names its months through the viewer's date names. Where the runtime has no data for the locale (Chrome has none for Uzbek) the SDK's own names stand in.
- The grid is a weekday header and six week rows. Each row is one seven-column grid with explicit rows: dates first, then one row per bar lane, then the single-day pills, so a bar can span the days of its row.

- A date button is named by its whole date (`Nov 30, 2026`), on a phone with its event count; today's carries
  `aria-current="date"`.
- A pill is named by its label and start (`Standup at 09:00 AM`), an all-day one by its label and `All day`. An event
  without a label is named by the words it draws, `(no title)`.

## Multi-day bars

An event that touches more than one calendar day in `timeZone` is multi-day; every other event is a single-day pill in its day. The shared boundary rule applies: the end instant is exclusive, so an event ending at midnight leaves that day, and a zero-duration event stays on its start day.

- A multi-day event draws as one bar per week row it touches, clipped to the visible grid. A bar covers the columns of its days, starting at column `data-bar-column` (1-based) for `data-bar-span` columns, and carries its text once per row segment, truncated.
- Only the event's own first day starts a bar rounded (`data-bar-start`) and only its own last day ends one rounded (`data-bar-end`). An edge that continues past the row stays square and flush with the cell border; the corners are logical (`rounded-s` / `rounded-e`), so right-to-left grids round the right end.
- Lanes stack from the top of the row. Bars go in order of first day, longer first, and each takes the lowest lane whose bars end before it starts, so no two bars in one row and lane overlap. Lane numbers are per row (`data-bar-lane`, 0-based).
- From `sm` up, each bar segment is a `button` named by `MonthView.eventRange`: the event's label, then its whole date range, `Expo, Sep 9, 2026 – Sep 24, 2026`. Clicking one fires `event-click`, never `slot-click`.
- A bar uses the event's `color` with a readable text color, else the theme's soft primary tokens.

## Overflow

A day cell draws at most 4 items — bar lanes and single-day pills together. The drawn lanes are the row's lane count up to 4, in every column of the row, so the pills share what the lanes leave: with two lanes, two pills per day.

- A bar that needs a lane past the fourth is not drawn.
- `+N more` (`MonthView.more`) counts the hidden bars and pills. Activating it opens every event touching that day in a dialog.
- A row with no bars draws four pills, and the rest count into `+N more`.

## Phone layout

- The phone layout follows the device class an app root provided with `provideDeviceTargets` (phone when its effective
  class is phone, at any width), else the viewport (below `sm`); see `useIsPhone` in `UseIsPhone.ts`.
  A desktop or tablet class keeps the wide layout in a narrow viewport.
- Under a coarse pointer the wide layout's date buttons are at least 44px tall, the number centred, and take the tap
  across an invisible area at least 44px wide that runs from the date's start into its cell, so the number keeps its
  place; its pills, bars and `+N more` buttons are at least 44px tall. A fine pointer keeps the dense cells.
- Below `sm`, compact weeks reserve space for the dates and single-day event dots above the decorative multi-day bars. The whole date cell opens a bottom sheet. Its accessible name includes the event count.
- The sheet ([MonthDaySheet.spec.md](MonthDaySheet.spec.md)) shows the date and matching event count, including ongoing multi-day events and items beyond the grid's display limit. Each event opens through `event-click`. Dismissing returns focus to the date. It stays open when `focusDay` moves inside the month shown, and closes when the grid shows another month or layout.

## Props

| Prop        | Type                                      | Required | Default | Meaning                          |
| ----------- | ----------------------------------------- | -------- | ------- | -------------------------------- |
| `focusDay`  | `Temporal.PlainDate`                      | yes      | —       | A day of the month to draw.      |
| `today`     | `Temporal.PlainDate`                      | yes      | —       | Today in `timeZone`.             |
| `timeZone`  | `string`                                  | yes      | —       | The zone events project into.    |
| `events`    | `ReadonlyArray<EventCalendarViewerEvent>` | yes      | —       | The events, start ascending.     |
| `weekStartsOn` | `Weekday`                              | yes      | —       | The first weekday of a row.      |

## Emits

| Event         | Signature                                                 | Meaning                               |
| ------------- | --------------------------------------------------------- | ------------------------------------- |
| `event-click` | `'event-click': [event: EventCalendarViewerEvent];`       | Fires when an event block is clicked. |
| `slot-click`  | `'slot-click': [day: Temporal.PlainDate, hour?: number];` | Fires when a date button is clicked.  |

## Messages

| Key                           | Fallback                   | Meaning                                                    |
| ----------------------------- | -------------------------- | ---------------------------------------------------------- |
| `MonthView.eventRange`        | `{title}, {start} – {end}` | A bar segment's accessible name; the dates carry the year. |
| `MonthView.more`              | `+{count} more`            | The events a day holds beyond what fits.                   |
| `MonthView.eventsOne`         | `{count} event`            | A day's count of events that `Intl.PluralRules` calls one. |
| `MonthView.events`            | `{count} events`           | A day's count of events, in any other form.                |
| `MonthView.eventsFew`         | that of `events`           | The count in the form of a few.                            |
| `EventCalendarViewer.eventAt` | `{title} at {time}`        | A single-day pill's accessible name.                       |

## Slots

None declared.

## Exposed handle

No explicit exposed handle.

## Verification

- This internal part is exercised through its owning family; no independent public render fixture is claimed.
- Focused tests: [MonthViewBars.dom.test.ts](../../../../tests/unit/presentation/display/MonthViewBars.dom.test.ts) covers a three-week event's bar per row and column spans, rounded and square ends, lane assignment and reuse, the no-overlap invariant, single-day pills under the lanes, and the overflow counts. The bars' placement is read from `data-bar-*` attributes and the grid styles; the tests do not measure rendered pixels.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.

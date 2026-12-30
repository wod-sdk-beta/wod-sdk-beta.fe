# ScheduleView

Renders a single day of a multi-resource schedule — one row per resource across an hours grid.

Source: [ScheduleView.vue](ScheduleView.vue).

Public import: `import { ScheduleView } from '@wod-sdk-beta/fe/presentation/display';`.

## Contract

- The header's day and every time are written in the active `LocaleProvider` locale, by the clocks of `date`'s zone,
  whatever zone a booking was made in.
- A booking is drawn for the part inside the hours drawn, at least 15 minutes wide, and named by its whole time; one
  with no such part is not drawn.
- An `hourRange` that ends after 24, such as `[20, 28]` for a night shift, draws on into the next day: its hours,
  slots and bookings.
- The axis is the day's wall clock ([DayAxis.ts](../DayAxis.ts)): on a day with a clock change each booking and slot
  still sits under its hour.
- Bookings of one resource at one time are drawn over each other.
- An empty slot is named by `ScheduleView.emptySlot` (`Empty slot at {time}`); the group by `ScheduleView.schedule`.
- Compose using the props, slots and events below. Preserve the rendered element’s native semantics and provide the required content/data.
- Automatic attribute inheritance is disabled; the source explicitly forwards and merges supported fallthrough attributes.

## Props

| Prop | Type | Required | Default | Meaning |
|---|---|---|---|---|
| `resources` | `ReadonlyArray<ScheduleResource>` | yes | `() => []` | The rows of the schedule. |
| `bookings` | `ReadonlyArray<ScheduleBooking>` | yes | `() => []` | The bookings to place in the rows. |
| `date` | `Temporal.ZonedDateTime` | no | now | The day to render; its calendar date and zone anchor the grid. |
| `hourRange` | `readonly [number, number]` | no | `() => [8, 20]` | The first hour drawn, 0 to 23, and the last, up to 24 past it; an invalid pair draws the whole day. |
| `slotMinutes` | `number` | no | `30` | The length of one empty slot; the last one takes the minutes left. |

## Emits

| Event | Signature | Meaning |
|---|---|---|
| `booking-click` | `'booking-click': [booking: ScheduleBooking];` | Fires when a booking is clicked. |
| `slot-click` | `(resourceId: string, time: Temporal.ZonedDateTime)` | Fires when an empty slot is clicked; the slot overlay renders only while `@slot-click` is bound. |

## Slots

| Slot | Signature | Meaning |
|---|---|---|
| `resource` | `resource?(props: { resource: ScheduleResource }): unknown;` | Overrides a resource row's label. Falls back to `resource.label`. |
| `booking` | `booking?(props: { booking: ScheduleBooking }): unknown;` | Overrides a booking's body. Falls back to the label + time range. |

## Exposed handle

`{ el: root }`. Read this through a component template ref after mount; the referenced DOM node may be absent while unmounted.

## Verification

- Public render fixture: [DisplayExamples.ts](../../../../apps/playground/src/gallery/fixtures/DisplayExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Focused tests: [ScheduleView.dom.test.ts](../../../../tests/unit/presentation/display/ScheduleView.dom.test.ts) (words,
  zone, placement, clock changes), [TimeGridsRtl.browser.test.ts](../../../../tests/unit/presentation/display/TimeGridsRtl.browser.test.ts),
  [EventEmits.dom.test.ts](../../../../tests/unit/presentation/display/EventEmits.dom.test.ts) (slot clicks).
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.

# useMinuteClock, useToday

The time of day and today's date, moved each minute. Source: [UseMinuteClock.ts](UseMinuteClock.ts).

Public import: `import { useMinuteClock, useToday } from '@wod-sdk-beta/fe/foundation/datetime';`.

## Contract

- `useMinuteClock()` returns the time in epoch milliseconds. It is read at the call, then on the client at each minute.
- One timer serves every reader of the page, set for the next minute boundary. The last reader to stop clears it.
- A hidden page runs no timer; when it shows again every reader is moved to now at once.
- It starts through `onClientReady` (on mount in a component, at once in an `effectScope`), never runs on a server, and
  stops with the scope.
- `useToday(timeZone?)` is the date of that clock in a zone, the viewer's by default. The same `PlainDate` object stays
  until the day changes, so a reader of the day is not woken each minute.

## Verification

- [UseMinuteClock.dom.test.ts](../../../../tests/unit/foundation/datetime/UseMinuteClock.dom.test.ts).

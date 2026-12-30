# useVisitInvitation

`useVisitInvitation({ record, policy, onChange, now? })` applies a bounded invitation policy to caller-owned visit
state: `isDue`, `recordInvitation()` and `markCompleted()`. The record is stored by the caller; `onChange` receives each
new record.

- `isDue` is judged at `now`, in epoch milliseconds. `now` is a number, ref or getter; when given it is the only clock.
- Without `now`, the hook reads [useMinuteClock](../datetime/hooks/UseMinuteClock.spec.md), the page's one timer: moved
  at each minute and when a hidden page shows again, so `isDue` turns true as the retry delay passes without a re-render
  trigger. It never runs on the server and stops with the scope.
- `isVisitInvitationDue(record, policy, now = Date.now())` is the pure rule: due when not permanently hidden and under
  `maxInvitations`, immediately for a first invitation, else once `retryDelayMs` (`completedRetryDelayMs` after a
  completion) has passed since `lastInvitationAt`.
- `recordInvitation(now)` and `markCompleted(now)` take a `Date` and stamp it; they do not read the clock.

Regression coverage: [UseVisitInvitation.test.ts](../../../tests/unit/foundation/hooks/UseVisitInvitation.test.ts) (the
rule) and [VisitInvitation.dom.test.ts](../../../tests/unit/foundation/hooks/VisitInvitation.dom.test.ts) (the clock).

# UseCalendarControl

Wires a month calendar to its `Field` and holds the month on view and the focused day.

Source: [UseCalendarControl.ts](UseCalendarControl.ts). Internal: not exported from the barrel.

## Contract

- `useCalendarControl(props, initialDate)` returns `{ control, groupAttrs, viewMonth, focusedDate, isDayDisabled }`; call it in `setup()`.
- `control` is [useFieldControl](UseFieldControl.spec.md) as a host that owns `form` and `aria-label`, with the read-only hint.
- `groupAttrs` is what the calendar's root binds beside `class`: `role="group"` inside a field or while read-only, the field's id, label and description, `data-invalid` and the caller's own attributes, which win.
- The view opens on `defaultMonth`, else `initialDate`, else today; the focused day on `initialDate`, else today.
- `isDayDisabled` is true for every day while the control is disabled or read-only, else outside `min` and `max` or refused by `isDateDisabled`.

## Verification

- Exercised through [DateControlWiring.dom.test.ts](../../../tests/unit/presentation/forms/DateControlWiring.dom.test.ts) and [DateTimeControls.dom.test.ts](../../../tests/unit/presentation/forms/DateTimeControls.dom.test.ts).

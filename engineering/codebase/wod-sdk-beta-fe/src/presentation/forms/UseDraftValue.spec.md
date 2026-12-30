# UseDraftValue

Keeps what the reader types apart from the value its owner holds, until a blur or Enter ends the edit.

Source: [UseDraftValue.ts](UseDraftValue.ts). Internal: not exported from the barrel.

## Contract

`useDraftValue({ controlled, format, parse, isAllowed?, isSame?, isInactive, onInvalid? })` returns a `DraftValue`, a live-getter object: read fields off it, never destructure it. `controlled` is the whole `useControlled` result. A typed field binds `onInput`, `onBlur` and `onKeydown`; a native date, time or number input binds the `onNative…` handlers. Bind the blur in the capture phase, so that the edit has ended when a caller's own blur listener, such as a form field's, runs.

While the reader types:

- Typed text commits nothing. A native input commits each value it can read, and nothing for text the browser (`badInput`) or `parse` cannot read.
- Nothing the owner answers is written into a field in use: not a late answer, and not a clamp or rounding given at once. Any other change of the value, such as a clear, a new record or a reset, shows at once and ends the edit. A clamp that comes late cannot be told from such a change, and shows too.

When the edit ends, on a blur, on Enter, or at once for a change made while the keyboard is not in a native input:

- The field reads itself once more. Empty text commits `null`, also for a date whose last segment was cleared, which the browser reports with no input event. A value commits if it differs, by `isSame`, from the one held, or for a native input from the one it last asked for.
- The owner's answer is then written into the field, unless the reader typed on. A declined change gives way to what is held a task later, and not while a press is still down (`afterGesture`): the submit of the same Enter or click sends what was typed, also over an owner that answers late. An owner that has answered at once before is not waited for, so its decline shows on the next tick and the submit sends the held value. A first commit it declines cannot be told from a late answer, and is sent as typed. A native input keeps the reader's own spelling of the value, such as `1.0`.
- Text that is no value, or that `isAllowed` refuses in a typed field, stays in the field and sets `isInvalid`. Nothing is emitted: the model keeps the last value the field committed, such as the 3rd on the way to the 31st of February, or 5 under `5e`. `onInvalid` gets the text once, not again for a visit; a native input hands over `''`, since the browser tells none.
- A visit that types nothing changes nothing.
- The way from one segment of a date to the next ends no edit, although Firefox fires `input` there with no element focused.

A native input's `submitOn: 'change'`, live `v-model` and plain `novalidate` form see each readable value on the way; a form with checks, or of the engine, holds the unreadable end back from a save.

The mark goes with the next text that reads as a value or is empty, a new value from the owner, `restore`, and a lock (`isInactive`), which shows the held value again. An owner that sets the value it holds already is not seen: a clear of a field that holds `null` leaves refused text standing, unless the clear goes through a form engine's field.

- Enter is prevented in a typed field, and left to submit the form from a native one.
- The draft follows the value's formatted text, not its identity: an owner that passes an equal value again changes nothing.
- An event a caller's listener prevented is ignored, and so is every edit while `isInactive`.
- `heldText` is the value held, as text. `restore` drops the draft for it; `reset` requests the default from the value's owner.
- What refused text does to a form is [useUnreadableText](UseUnreadableText.spec.md).

What the browser reads differs, and the control follows it:

- Firefox reads a digit that can still get a second one, such as the 3 of 31, once that segment ends: with the second digit, on the way to the next segment or on leaving the field. Enter before that sends the date without it, as in a plain field: neither `value` nor `badInput` tells.
- Firefox steps no number text it cannot read on an arrow key; Chrome and Safari step from nothing.
- WebKit on Linux ignores every key in a date or time field, so it is never half typed.

## Verification

- [UseDraftValue.dom.test.ts](../../../tests/unit/presentation/forms/UseDraftValue.dom.test.ts), [UnreadableInput.browser.test.ts](../../../tests/unit/presentation/forms/UnreadableInput.browser.test.ts) (native inputs under real keys), and [DateTimeControls.dom.test.ts](../../../tests/unit/presentation/forms/DateTimeControls.dom.test.ts) through DateInput.

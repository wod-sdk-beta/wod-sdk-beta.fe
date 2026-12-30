# SliderKeyExtensions

Maps the ARIA slider pattern's keys to the values they lead to.

Source: [SliderKeyExtensions.ts](SliderKeyExtensions.ts). Internal: not exported from the barrel.

## Contract

- `next(key, { value, min, max, step, largeStep, isShift?, isRtl? })` returns the value a key moves to, or `null` for any other key: prevent the event's default only on a number.
- ArrowUp and ArrowRight raise the value by `step`, ArrowDown and ArrowLeft lower it. Right to left the two horizontal arrows swap. With Shift an arrow moves by `largeStep`, as Page Up and Page Down do. Home is `min`, End is `max`.
- The result is unbounded: the caller clamps and snaps it (`NumberExtensions`), or wraps it for a hue.
- `moves(key)` is whether a key moves a slider: a native range input, which takes no `readonly`, refuses only those.
- `largeStepOf({ min, max, step }, asked?)` is the Page key step: `asked` when it is a positive number, else a tenth of the span on the step grid; never below `step`.

## Verification

- [SliderKeyExtensions.dom.test.ts](../../../tests/unit/presentation/forms/SliderKeyExtensions.dom.test.ts).

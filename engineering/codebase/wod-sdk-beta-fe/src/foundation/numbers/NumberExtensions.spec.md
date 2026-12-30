# NumberExtensions

Bounding and step arithmetic for native numbers. Source: [NumberExtensions.ts](NumberExtensions.ts). Public entry: `@wod-sdk-beta/fe/foundation/numbers`; code inside the package imports the file itself, so it does not load the decimal engine.

## Contract

- `clamp(value, min, max)` keeps a value inside the bounds. `max` wins when the bounds cross, and `NaN` stays `NaN`.
- `clampFraction(value)` keeps a ratio inside `[0, 1]`; `NaN` stays `NaN`.
- `decimalsOf(value)` counts the decimal places a number is written with, scientific notation included.
- `round(value, decimals)` rounds to that many places and drops floating-point residue (`0.1 + 0.2` reads `0.3`).
- `snap(value, { min, max, step })` rounds to the nearest grid point, counted from `min`, then clamps, so `max` is reachable off the grid. The result carries the decimals of the finer of `step` and `min`. A non-positive or non-finite `step` only clamps.

Exact decimal arithmetic is [ExactNumber](ExactNumber.spec.md)'s.

## Verification

- [NumberExtensions.test.ts](../../../tests/unit/foundation/numbers/NumberExtensions.test.ts).

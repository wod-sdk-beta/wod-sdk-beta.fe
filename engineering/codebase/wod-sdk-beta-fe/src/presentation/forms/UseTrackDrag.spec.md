# UseTrackDrag

Follows one pointer from a primary press on a track to its release, wherever it travels.

Source: [UseTrackDrag.ts](UseTrackDrag.ts). Internal: not exported from the barrel.

## Contract

- `useTrackDrag({ el, isInactive, onStart?, onMove, onEnd? })` returns `isDragging` and `listeners`. Bind `v-on="drag.listeners"` on the element that takes the press, after the passthrough attributes, so a caller's listener runs first and may prevent the press.
- A `TrackPoint` is 0 to 1 from the track's top-left corner, and past that range outside it: the control clamps, snaps or wraps it, and mirrors `x` right to left.
- An accepted press calls `onStart`, then `onMove` with the same point. Every later move of that pointer calls `onMove`; the lift, or the browser taking the pointer away, calls `onEnd` once.
- `onEnd(event, point)` takes the release place of a lift, and `null` after a cancelled or lost pointer.
- The press is captured, so the drag goes on outside the track and the window; a pointer the browser refuses to capture still drags.
- Other buttons, a second finger, a prevented press and a track with no size are ignored. A value that locks during a drag ignores the moves until the release.

## Verification

- [UseTrackDrag.dom.test.ts](../../../tests/unit/presentation/forms/UseTrackDrag.dom.test.ts), and [RangeSliderInput.dom.test.ts](../../../tests/unit/presentation/forms/RangeSliderInput.dom.test.ts) through RangeSliderInput.

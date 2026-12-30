# Gestures

## Notes on `GestureMath.ts`

The pure core of the gestures slice: every recognition decision — direction, velocity, scale, rotation, and each
threshold gate — computed from plain numbers, with no DOM, no Vue, and no time source of its own.

WHY THE MATH IS SPLIT OUT AT ALL: gesture bugs are almost never listener bugs, they are ARITHMETIC bugs — a
diagonal that resolves to the wrong axis, a velocity that divides by a zero interval, a rotation that jumps 350°
instead of reporting -10°. Those are exactly the cases that are miserable to reach through a synthesized pointer
stream and trivial to pin as a table of inputs. The composables in this slice are deliberately thin wrappers so that
the part which can be exhaustively tested, is.

TWO CONVENTIONS TO KNOW BEFORE READING ANY SIGNATURE:

- VELOCITY IS PX PER MILLISECOND, not px/s. Every duration in this slice arrives as `elapsedMs` (that is what
  the event timeline hands over), so px/ms keeps the unit chain honest with no hidden ×1000. For calibration:
  a deliberate flick lands near 0.5–2 px/ms, a slow drag well under 0.1.

- COORDINATES ARE SCREEN AXES. `y` grows DOWNWARD (the DOM's convention, not the maths class's), so a positive
  `dy` is a downward move and `pointerAngle` rotates clockwise. Every function here follows the DOM rather than
  silently flipping a sign, because the inputs come from `clientX`/`clientY` and the outputs go back to CSS.

NOTHING HERE THROWS. A degenerate input — a zero elapsed time, a pinch that starts with both pointers on the
same pixel, a non-finite coordinate from a synthetic event — returns the identity answer (0 velocity, scale 1,
no direction) rather than an exception or a `NaN` that poisons a transform downstream. A gesture recognizer
firing mid-interaction has no caller in a position to catch anything.

## Notes on `GestureAxis.ts`

The axis-constraint vocabulary. Separate from the composables for the same reason as `SwipeDirection` — a pure module
(and the threshold math in `GestureMath`) needs these values without importing Vue.

An axis does TWO things at once, and both matter: it gates RECOGNITION (a vertical twitch must not start an
`axis: 'x'` drag, or a horizontal carousel steals the page's scroll) and it constrains the REPORTED delta (the
off-axis component is zeroed, so a consumer can bind `dx` straight to a transform without re-clamping it).

## Notes on `SwipeDirection.ts`

The swipe vocabulary, kept in its own file so a consumer can `switch` on `SwipeDirection.Left` without pulling
Vue into a pure module — the same value/composable split `foundation/device` uses for `PointerType` vs `UsePointer`.

SCREEN AXES, NOT READING ORDER. `Up` means "toward smaller `clientY`", which is what the pointer actually did.
A right-to-left locale does not flip these; a consumer that wants "swipe toward the start of the line" maps
`Left`/`Right` through its own direction context. Baking RTL in here would make the same finger motion report
two different directions depending on a document attribute the pointer knows nothing about.

## Notes on `UseDrag.ts`

`useDrag` — the single-pointer engine the rest of this slice is built on.

WHY POINTER EVENTS AND NOTHING ELSE: a mouse/touch pair means writing the gesture twice, then discovering the
two disagree — touch fires a compatibility mouse sequence after every tap, `touchmove` has no capture model,
and a stylus is a third case both miss. `PointerEvent` is one stream for mouse, touch, and pen, carries the
device in `pointerType` (so an allowlist is a field read, not a UA sniff), and is the only one of the three with
`setPointerCapture`. There is no legacy fallback here on purpose: every browser this library targets ships it.

WHY CAPTURE **AND** WINDOW LISTENERS — the non-obvious part. `setPointerCapture` keeps the element as the event
TARGET once the pointer wanders off it, which is what a consumer reading `event.target` expects and what stops
another element's hit-testing from interfering mid-drag. What it does not do is survive its own absence: if the
call fails (a stale pointer id, a test DOM without the method), events would simply stop arriving and the drag
would freeze mid-gesture with a consumer stuck in its dragging state. So the move/up/cancel listeners are bound
to `window` for the lifetime of the gesture — they arrive with or without capture — and capture is requested on
top for its targeting. Belt and braces, one set of listeners, no double-fire.

AN OPTION IS READ WHEN IT IS USED, never by the effect that attaches the listeners: a new `threshold` mid-drag must
not detach them and strand the consumer in its dragging state. `isEnabled` is the exception, tracked on its own: turning
a drag or a hold off drops the running one, with no `onDragEnd`, since the owner that turned it off resets itself. The
target is tracked on its own too, for both hooks: another element drops the running one, while a getter that re-runs
with the same element leaves it alone.

SSR: the effect is post-flush and bails on a null element, so nothing here runs on the server — there is no
element to bind to. `window` is only ever touched from inside a `pointerdown` handler, which by construction
cannot fire outside a browser.

TOUCH NEEDS `touch-action` — the one thing a consumer must do. The browser claims a touch pointer for scrolling
and then fires `pointercancel`, killing the drag mid-stroke. Set `touch-action: none` on the draggable element
(or `pan-y` / `pan-x` when only one axis is yours). This slice deliberately does not write the style itself: it
is headless, and silently blocking page scroll on a consumer's element is not a decision a composable should
make.

NOTHING HERE ANIMATES, so nothing here consults `useReducedMotion` — these composables report where a pointer
went, which is a fact, not a motion preference. A consumer that TWEENS the reported delta (spring-back,
momentum, snap) owns that call and should read `foundation/device`' `useReducedMotion` at its own layer.

## Notes on `UseLongPress.ts`

`useLongPress` — fires once the pointer has been held still for long enough.

THE DELAY IS NOT THIS SLICE'S TO INVENT. `PressExtensions.longPressDelayMs` already defines the `min` / `max` /
`default` every press-driven component in the library honours, and `clampLongPressDelay` in `GestureMath` is the
only place a requested delay meets those bounds. A second 500 here would be a second source of truth that drifts
the first time one of them is tuned — a hold on a `Button` and a hold through this composable must mean the
same thing.

WHY A MOVE TOLERANCE RATHER THAN "ANY MOVEMENT CANCELS": no real touch is still. A finger resting on glass
wanders a few pixels from tremor alone and a stylus is worse, so a zero-slack rule makes long-press fire for
mice and almost never for the touchscreens it exists to serve. The tolerance is straight-line, not per-axis —
a hold has no direction to be lenient about.

NO POINTER CAPTURE HERE, deliberately, unlike `useDrag`. Capture exists to keep tracking a pointer that LEAVES
the element; a hold that leaves the element is a hold that has been abandoned, and should cancel. The move and
release listeners go on `window` precisely so that departure is observed rather than missed.

SSR: the effect is post-flush and bails on a null element, so nothing here runs on the server, and `window` is
only ever touched from inside a `pointerdown` handler.

## Notes on `index.ts`

gestures — foundation seam. Headless pointer-gesture recognizers: `useDrag` (single-pointer, with capture) and
`useLongPress` (hold), plus the pure math (`GestureMath`, swipe direction and pinch arithmetic included) every
recognizer is a thin wrapper over.

HOUSE RULES, which consumers should follow too:

- POINTER EVENTS, ONE MODEL. Mouse, touch, and pen arrive on a single stream, so each gesture is written once
  rather than as a mouse/touch pair that drifts apart. Device filtering is `pointerType` — a field the browser
  reports about the pointer in the user's hand, not a UA string it claims about itself. There is no touch- or
  mouse-event fallback here, and adding one would reintroduce the double-fire the pointer model exists to end.

- RECOGNITION IS ARITHMETIC, AND THE ARITHMETIC IS PURE. Direction, velocity, scale, rotation, and every
  threshold gate live in `GestureMath` with no DOM and no Vue, because that is where gesture bugs actually
  are — a diagonal resolving to the wrong axis, a velocity dividing by a zero interval, a rotation reporting
  350° instead of -10°. The composables own listeners and lifecycle; they own no formulas.

- NOTHING THROWS, AND NOTHING LEAKS. A degenerate input returns the identity answer (zero velocity, scale 1,
  no direction) rather than an exception or a `NaN` that poisons a transform. On scope disposal every listener is
  detached, every timer cleared, and every held pointer capture released — including mid-gesture.

WHAT A CONSUMER STILL OWNS:

- `touch-action`. Touch drags and pinches need `touch-action: none` (or `pan-x` / `pan-y`) on the element, or
  the browser claims the pointer for scrolling and cancels the gesture. These composables are headless and will not
  write a style that silently disables page scroll on someone else's element.
- Motion. Nothing here animates, so nothing here reads `useReducedMotion` — a reported delta is a fact, not a
  preference. A consumer that TWEENS one (spring-back, momentum, snap) owns that call and should consult
  `foundation/device`' `useReducedMotion` at its own layer.

NOT HERE, on purpose:

- `PressExtensions.longPressDelayMs` stays in `foundation/dom` and is NOT re-exported. `useLongPress` clamps
  against it via `clampLongPressDelay` so a hold configured on a component and a hold configured through this
  slice can never disagree; a second delay constant here would be the drift it exists to prevent.
- Pointer capability questions (`is this a coarse pointer`, `can it hover`) belong to `foundation/device`.
  This slice asks what a pointer DID, never what the device IS.

# useMotionLoop

An endless movement of one element: a dashed line that flows, a phone that tips over and back.

Source: [UseMotionLoop.ts](UseMotionLoop.ts).

Public import: `import { useMotionLoop } from '@wod-sdk-beta/fe/foundation/animation';`.

## Contract

- `useMotionLoop(element, loop, options?)` runs `loop.keyframes` again and again, each round `loop.durationMs` long and
  at an even pace, while `loop` gives a movement. Element and movement may be refs or getters; `undefined` rests it.
- Reduced motion keeps the element at its own styles: nothing runs, and no final frame is committed. An explicit
  `options.isReducedMotion` wins over the reader's setting.
- It pauses while the element is out of view and plays again when it returns.
- A `durationMs` that is not a positive number runs nothing.
- It cancels when the movement goes, the element is swapped or the scope is disposed.
- A getter that builds the same movement again (the same keyframes and length) keeps the round under way.
- A server render, and a host without `element.animate`, run nothing.

## Verification

- Focused tests: [UseMotionLoop.dom.test.ts](../../../tests/unit/foundation/animation/UseMotionLoop.dom.test.ts).
- The rest of the slice: [Animate.dom.test.ts](../../../tests/unit/foundation/animation/Animate.dom.test.ts),
  [Flip.test.ts](../../../tests/unit/foundation/animation/Flip.test.ts) and
  [LayoutMotion.dom.test.ts](../../../tests/unit/foundation/animation/LayoutMotion.dom.test.ts) (`useFlip`,
  `AnimatedLayout`), with real geometry and reflows in
  [LayoutMotion.browser.test.ts](../../../tests/unit/foundation/animation/LayoutMotion.browser.test.ts).

## Notes on `Animate.ts`

The WAAPI seam of the animation vector — one way to start an animation, one handle shape to control it.

WHY a wrapper at all, when `element.animate()` already exists:

 - THREE FAILURE MODES COLLAPSE INTO ONE PATH. A null element (SSR, an unattached ref), a host without WAAPI
   (Safari < 13.1, jsdom), and a reduced-motion user all want the same outcome: the state change lands, the
   tween does not. Each caller would otherwise re-derive that branch — and most would forget one of the three.

 - `finished` NEVER REJECTS. The native `Animation.finished` promise rejects with an `AbortError` when the
   animation is cancelled, so every `await` needs a try/catch and every un-awaited handle risks an unhandled
   rejection. Here `finished` SETTLES — on finish, on cancel, or on browser removal — because the only thing
   callers actually want to know is "the animation is no longer running, run cleanup". It resolves `void`; a
   caller that must distinguish the two reads the element's state, not the promise.

 - DURATION 0 IS THE REDUCED-MOTION CONTRACT. `isReducedMotion: true` and `durationMs: 0` take the exact same
   branch: commit the final keyframe synchronously and return a settled handle. Reduced motion means "skip the
   tween", never "skip the state change" — an element that was going to end up opaque still ends up opaque.

`isReducedMotion` is an explicit OPTION, not a `useReducedMotion()` call inside. That keeps `animate` a pure
function usable outside Vue (an imperative controller, a node test) and leaves exactly one place — the
composable layer — that reads the media query. See `UseFlip.ts` for the Vue side that wires the two together.

## Notes on `Flip.ts`

FLIP — First, Last, Invert, Play. The technique for animating a layout change that the browser has already
committed: snapshot the geometry BEFORE the change ("First"), let the change happen, measure again ("Last"),
apply the transform that visually puts the element back where it was ("Invert"), then animate that transform
away ("Play"). The element ends at its real layout position, and only compositor-cheap `transform` was
animated — never `top`/`left`/`width`, which reflow every frame.

NON-OBVIOUS DECISIONS:

 - THE MATH IS SEPARATE FROM THE DOM. `computeFlipTransform` takes two plain rects and returns four numbers.
   That is the whole algorithm, and it is exhaustively unit-testable in node with hand-built rects — no
   browser, no layout engine, no flake. `measureRect` and `playFlip` are the thin DOM shell around it.

 - `transform-origin: top left`. The translate is derived from the rects' top-left corners, so the scale must
   pivot there too. With the CSS default (`50% 50%`) a scaled element drifts by half the size delta and the
   inverted frame no longer overlays the original position — the single most common FLIP bug.

 - NO INLINE INVERT, NO CLEANUP. The inverted transform is the FIRST KEYFRAME, not an inline style. A
   play-pending WAAPI animation already applies its first frame in the next style recalc, so there is no
   unstyled flash to guard against; and with `fill: 'none'` the element is left with ZERO inline residue when
   the animation ends or is cancelled. The inline-then-clear variant has to race its own cleanup against a
   paint at the end and can strand a `transform` on the node if the handle is dropped.

 - DIVISION IS GUARDED, ALWAYS. A "last" rect of zero width/height is routine — a `display: none` ancestor,
   an element measured mid-unmount, a collapsed flex child. Dividing by it yields `Infinity`, which becomes
   `scale(Infinity)`, which WAAPI rejects. Every ratio here falls back to `1` unless it is finite.

## Notes on `UseFlip.ts`

The Vue binding for FLIP: snapshot geometry across an update, animate the difference.

ONE `flush: 'post'` WATCHER ON `deps`. It runs after the patch but still inside the same tick, so "Last" and the
invert land in the same frame as the layout change, and the first thing the user sees is the animation's first frame.

"First" is the box kept at the last commit, never one measured before the patch: a pre-flush watcher of a component
keyed on a prop runs in the middle of its parent's patch, after an earlier sibling has already left the DOM. A run still
under way is measured where it is on screen, and the next move starts there.

THE BOX IS READ AGAINST THE ELEMENT AROUND THE TARGET (its parent or shadow host, past `display: contents`), with that
element's own scroll added. What moves or scrolls around the two is no part of the move: content put above a list, a
page or panel scroll. So put the hook on the item of a list, not inside a wrapper of it: a move of the wrapper is not
seen. A target moved to another such element moves at once. A `position: fixed` target is read against the viewport.

ONE `ResizeObserver` PER SUCH ELEMENT serves every target in it, and reads them again when it changes size: a window
resize that rewraps a list, an item that grows by its own state. A run shows its target off its box, so a target under
way then keeps none until the run ends, and a change before that moves it at once, since a stale box is worse than a
missed move. A target that renders nothing (`display: none`, detached) keeps none either. A reflow that leaves that size
alone (two items trading height, content shifting inside a fixed-height list) still counts with the next move.

A mount keeps the first box (`onClientReady`: at once in an effect scope, never on a server) and animates nothing: it is
an enter transition, which is `foundation/primitives`' `Presence`, not this slice. A target that appears later is kept
when it appears.

Reduced motion is read here (`useReducedMotion`) rather than inside `playFlip`, keeping the pure layer
Vue-free. An explicit `isReducedMotion` option still wins, so a consumer can force either behaviour.

## Notes on `index.ts`

animation — foundation seam. Imperative motion: a Web Animations API wrapper (`animate`) and the FLIP layout
technique built on it (`measureRect` / `computeFlipTransform` / `playFlip`, the `useFlip` composable, and the
`AnimatedLayout` container). Replaces hand-rolled `element.animate()` calls and the `requestAnimationFrame`
tweens that appear whenever a list needs to reorder smoothly.

HOUSE RULES, which consumers should follow too:

 - LAYOUT, NOT PRESENCE. This slice animates elements that STAY MOUNTED and CHANGE POSITION. Enter/exit —
   an element appearing or leaving the tree — is `foundation/primitives`' `Presence`, which defers unmount
   until a CSS transition/animation ends. They compose: wrap a list item in `Presence` for its fade-in and
   put the list in `AnimatedLayout` so its neighbours slide to their new places. Neither reimplements the
   other, and nothing here holds an element mounted.

 - REDUCED MOTION IS A PARAMETER, NOT A LOOKUP. Every pure entry point takes an explicit `isReducedMotion`
   option, so it stays testable (and usable) outside Vue. Only the Vue layer (`useFlip`,
   `AnimatedLayout`) calls `foundation/device`' `useReducedMotion`, and an explicit option still overrides it.
   Reduced motion NEVER skips the state change — it commits the final state instantly (`animate`) or leaves
   the already-committed layout alone (`playFlip`).

 - THE MATH IS PURE AND SEPARATELY TESTABLE. `computeFlipTransform` is four divisions over two plain rects,
   exercised in the node project; the DOM shell around it is exercised in the browser project. New geometry
   behaviour belongs in the pure function, where it can be tested without a layout engine.

 - KEEP THE BOX, MEASURE AFTER THE PATCH. The geometry before a change is the box kept after the one before it, the
   geometry after it is read in a `flush: 'post'` watcher or `onUpdated`. A rect read after paint makes the animation
   visibly jump. `useFlip` and `AnimatedLayout` encode this.

 - ONE NUMBER LOOP. `useNumberTween` is the frame loop behind every counting number; a component that animates a
   number reads `value` and calls `tweenTo` or, under reduced motion, `settle`.

NOT HERE, on purpose:
 - `useReducedMotion` — it lives in `foundation/device` and is not re-exported; one export site per composable.
 - Scroll, gesture, and media-driven motion — separate foundation seams own those inputs.
 - Spring/physics integration and enter/exit choreography — this is the primitive layer they would build on.

# Observers

## Notes on `ObserveIntersection.ts`

The Vue-free core of the intersection half of this slice. Every composable here is a thin lifecycle wrapper over
`observeIntersection`, which means a router guard, an analytics probe, or a plain script can watch an element
without pulling Vue in — and means the observer's own semantics are proven in one place rather than three.

A DISPOSER, NOT AN OBSERVER, IS RETURNED. Handing back the `IntersectionObserver` would invite callers to keep
observing other elements on it, and then a single `disconnect()` from one owner would silently stop everybody
else's. A disposer is the smallest capability that still cleans up, and it is idempotent so a double-dispose
(a watcher re-run that cleans up twice, a `finally` that also runs on the happy path) is not an error.

ABSENT API ⇒ A NO-OP DISPOSER, NEVER A THROW. On the server there is no `IntersectionObserver` at all, and in a
pre-2019 browser there is none either. Both are the same shape of problem — the element can never be reported
as intersecting — so both take the same branch. Callers decide what "unknown visibility" means for them;
reveal-on-scroll content should fail OPEN, so it is never stranded invisible.

THRESHOLDS ARE COPIED ON THE WAY IN. `IntersectionObserverInit.threshold` is a mutable `number[]` in lib.dom,
but this slice accepts `readonly number[]` so a consumer can pass a frozen module constant. The copy is what
bridges the two, and it also stops the browser from ever holding a reference to a caller's array.

## Notes on `ObserveMutation.ts`

The Vue-free core of the mutation half of this slice. Same contract as `ObserveIntersection`: a disposer, an
idempotent one, and a no-op rather than a throw when the API is absent.

AN EMPTY INIT IS A `TypeError`, SO IT IS NEVER SENT. `MutationObserver.observe` throws outright unless at least
one of `childList`, `attributes`, or `characterData` is true — a genuinely surprising failure, because the
mistake (`observe(el)` with no options, or an options object holding only `subtree`) reads as "watch
everything". This module defaults to `{ childList: true }` in exactly that case, which is what the caller who
wrote nothing meant, and turns a runtime crash into a working observer.

THE SPEC'S IMPLICIT FLAGS ARE MADE EXPLICIT. Per DOM, `attributeFilter` implies `attributes: true` and
`attributeOldValue` implies it too (likewise `characterDataOldValue` → `characterData`). Relying on the
implication would make the "did the caller request anything?" test above wrong for an options object holding
only a filter — so the implications are resolved here, before the emptiness check, not left to the engine.

RECORDS ARRIVE BATCHED AND ARE PASSED THROUGH BATCHED. Unlike intersection entries, mutation records are a
transaction: "these things changed together, in this order". Splitting them into one call per record would
destroy that grouping and make a consumer that only cares about the net effect re-derive it.

## Notes on `UseIntersectionObserver.ts`

`useIntersectionObserver` — the MULTI-element form: many targets, ONE observer, one callback.

AN OBSERVER PER LIST ITEM IS THE CLASSIC PERFORMANCE MISTAKE THIS COMPOSABLE EXISTS TO PREVENT. Reaching for
a per-row observer inside a row component feels natural and scales badly: a 500-row table builds 500 observers, and
the browser then walks 500 separate observation sets on every scroll-driven intersection pass instead of one.
The API is explicitly built for the many-target case — `observe()` takes an element, and a single observer
delivers ALL of their entries in one batched callback. That batching is the win, and it only exists if the
targets share an observer.

THE OBSERVER SURVIVES TARGET CHURN. Rows mount and unmount constantly; rebuilding the observer for each would
throw away the batching AND re-fire an initial callback for every surviving target. So the effect diffs the
live target set against what is currently observed and issues only `observe()` / `unobserve()` for the delta.
A new observer is constructed exactly once per options change — nothing else. That is why the observer and
its observed set live OUTSIDE the effect and the teardown hangs off `onScopeDispose` rather than the
watcher's `onCleanup`: a per-run cleanup would be the churn this design exists to avoid.

NO `once` HERE, ON PURPOSE. It is per-TARGET state, and this composable shares one observer across all of
them: honouring it would mean either disconnecting everybody on the first target's hit, or tracking a
per-element settled set — which is one observer per item, i.e. the thing this composable exists to avoid. A
consumer wanting once-per-row semantics keeps that bookkeeping in its own state, where the row identity
already lives.

POST-FLUSH, and the targets are read through `toValue`, so the effect re-runs exactly when the reactive target
list changes. Under SSR the list resolves empty and nothing is constructed.

## Notes on `UseMutationObserver.ts`

`useMutationObserver` — react to DOM changes made by code this component does not own: a third-party widget
that injects nodes, a portal target filling in, a `contenteditable` the user is typing into, an external
script toggling an attribute. Inside Vue you use reactive state; this is the escape hatch for everything
outside it.

THE CALLBACK IS CALLED THROUGH THE CLOSURE, so consumers never have to memoize it. Mutation callbacks are
usually written inline and usually close over reactive state; a component's `setup` runs once, so the one the
consumer passes is the one and only, and the subscription itself is never churned by its identity.

SUBSCRIPTION LIFECYCLE IS A PLAIN POST-FLUSH EFFECT. A template ref is reactive, so `watchPostEffect` re-runs
exactly when the node or the options change and never otherwise: both are compared by value outside the effect, since
observing again drops the records still queued. `useResizeObserver` does the same with its element and `isEnabled`,
since observing again reports a size that did not change.

RECORDS ARRIVE AS A BATCH AND ARE PASSED THROUGH AS ONE. They are a transaction; see `ObserveMutation`.

NO `once` KNOB. Unlike an intersection, "the DOM changed once" is almost never the interesting event — the
consumer wants the mutations for as long as the node is mounted. A caller that genuinely wants one shot
disconnects from inside the callback, which is why the observer is handed to it.

## Notes on `index.ts`

observers — foundation seam. The browser's element-watching APIs as headless composables plus Vue-free cores:
`IntersectionObserver` (is it on screen, and how much) and `MutationObserver` (did the DOM under it change).

Resize subscriptions share this capability through useResizeObserver.

HOUSE RULES, which consumers should follow too:

 - EVERY COMPOSABLE IS A LIFECYCLE WRAPPER OVER A VUE-FREE CORE. `observeIntersection` and `observeMutation`
   take an element and a callback and return a disposer; the composables add "which element, for how long, and
   when to re-subscribe". Non-Vue code (a router guard, an analytics probe, a plain script) uses the cores
   directly and gets identical semantics — the observer's behaviour is proven once, not once per composable.

 - A TEMPLATE REF IS REACTIVE, which is what deletes the React original's whole ref-diffing machine. There, a
   `RefObject` mutating does not re-render, so every hook had to re-read `ref.current` after EVERY render and
   diff it against what was actually observed — otherwise it kept observing a node detached three renders ago
   and reported a stale answer forever. Here a post-flush effect re-runs exactly when the element or the
   options change, so the subscription is rebuilt when it should be and never otherwise.

 - NOTHING THROWS AND NOTHING LEAKS. A missing API (server-side render, pre-2019 browser) yields a no-op
   disposer. Every composable disconnects on scope disposal.

 - ONE OBSERVER FOR MANY TARGETS. `useIntersectionObserver` shares a single observer across a list; an
   observer per row is the classic long-list performance mistake and the multi-element form exists to make
   the right thing the easy thing.

WHAT A CONSUMER STILL OWNS:
 - The root's scrollability. An `IntersectionObserver` `root` must be an ancestor of its targets and is
   normally the scroll container; pointing it at a sibling reports nothing, silently.
 - Motion. Nothing here animates, so nothing here consults `useReducedMotion`. A consumer that TWEENS a
   reveal or scrubs on an intersection ratio owns that call at its own layer (`foundation/device`).

NOT HERE, on purpose:
 - `PerformanceObserver` / `ReportingObserver`. They observe the DOCUMENT's behaviour, not an element's, and
   belong with instrumentation rather than in a UI element-watching slice.
 - Scroll position. `IntersectionObserver` answers "is it visible", not "where is the scrollbar" —
   `foundation/virtualization` owns windowing and offsets.

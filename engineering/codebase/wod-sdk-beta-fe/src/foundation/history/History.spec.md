# History

## Notes on `HistoryCore.ts`

The engine both history flavors run on — one linear entry list plus one pointer, and every branch rule
(truncate · evict · coalesce · group) implemented exactly once. The command flavor and the snapshot flavor
differ only in what an entry's payload is and how two payloads merge; they must never differ in when the
redo branch dies, so that decision lives here and nowhere else.

The model is an array + an `index` cursor, not a past/future pair of stacks. `entries.slice(0, index)` is
applied, `entries.slice(index)` is redoable. One array means truncation is `entries.length = index` — the
single most important rule in an undo stack, expressed as one line that cannot drift between flavors.

Non-obvious decisions:

- The store is exposed through GETTERS (`canUndo`, `size`, `undoLabel`), not snapshot values. A history is a
  long-lived mutable object a toolbar re-reads after every notification; a frozen boolean would be stale the
  moment anything pushed. This is also why a facade must delegate getter-by-getter — a spread would evaluate
  each one once and bake the answer in.
- `version()` sits alongside `subscribe()` for the same reason `CommandRegistry` has one: a subscribing
  composable re-reads after every notification, and a value with fresh identity per call would look changed
  every time. The monotonic revision is the identity-stable cursor a composable subscribes to.
- Coalescing anchors on the LAST PUSH, and any undo / redo / clear drops the anchor. Merging a fresh keystroke
  into an entry the user just travelled back through would rewrite history they are currently inspecting.
- A failed `undo` / `redo` leaves the cursor exactly where it was and reports through `onError`. A half-moved
  pointer is worse than a failed undo: every later entry would then revert against a state that never existed.
- While an entry's own work runs, `push` records nothing and a nested `undo` / `redo` returns `false`: a synchronous
  watcher that records every change also sees the ones travel makes, and those belong to the entry that travels.
- `transact` flattens by depth counter rather than by nesting entries. A nested group is a caller's structural
  detail; the user pressing ⌘Z wants the OUTERMOST intent reversed in one step, so inner labels are dropped.
- A transaction whose body throws still commits what it buffered. The mutations already landed in the world —
  discarding them would leave the stack unable to reverse work that actually happened.

## Notes on `SnapshotHistory.ts`

The snapshot-based flavor — a history of STATES rather than of work. Each entry keeps the value before a
change and the value after it, so travelling is an assignment and there is no way for undo to disagree with do.

Choose this flavor when the edited state is small and immutable — a form's values, a filter set, a colour
picker, a small drawing model. It cannot desynchronise the way the command flavor can, and a caller writes no
reversal logic at all. The price is memory and identity: every entry pins a whole state object, and undoing
hands back the previous REFERENCE, so anything holding the old value keeps working while anything that mutated
it in place has already corrupted both ends of the entry. Keep the state immutable and this flavor is the
simpler one by a wide margin.

Non-obvious decisions:

- `record` publishes `present` immediately, then hands the before/after pair to the core. The caller has
  already decided the new state is current; the history is a witness, not a gatekeeper.
- Merging two adjacent snapshots keeps the OUTER pair (`previous.before` → `next.after`) and discards the
  intermediate value. That is precisely what coalescing means for states: one undo jumps the whole run.
- Recording the identical reference is a no-op. A setter that returns its own input is a common shape and must not
  deposit an entry that undoes to the value it already holds.

## Notes on `UndoHistory.ts`

The command-based flavor — a history of REVERSIBLE ACTIONS. Each entry pairs the work that applies a change
with the work that reverses it, so the stack stores intent (`do` / `undo`) rather than data.

Choose this flavor when the state being edited is large, shared, or lives outside Vue — a canvas document,
a graph, a server-backed list. Reversing a cell edit costs one closure regardless of how big the document is,
and the change can reach anywhere (a ref, a DOM node, a store) because nothing here inspects state at all.
The price is that correctness is the caller's: an `undo` that does not exactly reverse its `do` silently
desynchronises the app from its history, and nothing in this file can detect that. `SnapshotHistory` makes
the opposite trade — see the barrel header for the side-by-side.

Non-obvious decisions:

- `push` does NOT run `do`. The overwhelmingly common shape is "the change already happened, record how to
  take it back", so `do` exists purely to replay on redo. `execute` is the other half for callers that want
  the history to drive the change instead.
- Merged actions replay forward in push order and unwind in REVERSE order. Any other pairing fails as soon as
  two coalesced edits touch the same field: undoing the first before the second restores a stale value.

## Notes on `UseUndoHistory.ts`

The Vue seam over the two history flavors — ownership and reactivity, no history logic.

A history is a long-lived mutable object whose interesting members are getters, so a component cannot simply
hold it and expect its template to update: nothing about `canUndo` flipping is visible to Vue.
`useHistoryVersion` closes that gap by subscribing to the store and mirroring its monotonic revision into a
`shallowRef` — identity-stable between changes, which a derived value like `size` or a fresh array would not
be. Every composable here calls it, so the returned history object is the same object throughout while the
values read off it stay fresh: read them inside a `computed` that touches the version.

Non-obvious decisions:

- Options are captured at SETUP, because the history is created once. `maxEntries` and `coalesceMs` are
  configuration and effectively constant; `onError` and `now` are routed through `toValue` instead, since
  those two are routinely fresh closures and a stale one would swallow real errors.
- `useUndoableState` is deliberately uncontrolled-only. A controlled seam (`value` / `onChange`) would let a
  parent change the value out of band, and the history's `present` — the anchor every entry's `before` was
  captured against — would silently stop matching the rendered state. Travel would then restore states the
  parent never agreed to. A caller who must own the value should own a `createSnapshotHistory` too and drive
  `record` from its own reducer.
- The setter takes per-call record options, because `coalesceKey` is a property of the interaction (a drag, a
  typing burst), not of the composable. A component types with one key and drags a slider with another.
- Nothing here touches a platform global, so the subscription could run at setup — it is still attached through
  `useStoreVersion` (on mount in a component, at once in a bare `effectScope`; dropped with the scope),
  matching every other subscription in the port.

## Notes on `UseUndoShortcuts.ts`

The keyboard binding — opt-in, and separate from the history on purpose.

⌘Z is conventional, not universal: a history driving a background job queue, a wizard's step stack, or a
second nested editor must not silently steal the window's undo key. So `createUndoHistory` binds nothing, and
a surface that wants the convention calls this composable. Chords route through `foundation/shortcuts`'
parser, so `mod` resolves to ⌘ on Apple and Ctrl elsewhere and the app never hard-codes a platform.

Non-obvious decisions:

- Redo binds BOTH `mod+shift+z` and `mod+y`. The first is the Apple/Linux convention, the second the Windows
  one, and users carry the muscle memory of whichever they learned. Binding one and not the other reads as a
  broken redo to half the audience.
- The target is typed as `UndoRedoTarget`, the four-member subset both flavors satisfy — this composable works
  with a command history, a snapshot history, or an app's own object that merely behaves like one.
- `useHotkeyMap` lets a Ctrl/⌘ combo through even while a text field has focus (a bare key is suppressed, a
  mod combo is not), so ⌘Z fires while the user is typing. That is right for an app-owned document and WRONG
  where the field's own native undo should win — `preventDefault` defaults to true and will suppress it.
  Scope with `target` or gate with `isEnabled` on surfaces where the browser should keep the key.
- The handler map is built as a getter rather than a fixed object: `useHotkeyMap` accepts a
  `MaybeRefOrGetter` and keys its attachment off the parsed chord set, so a reactive `undoChords` re-binds
  and an unchanged one costs nothing.

## Notes on `index.ts`

undo — foundation seam. Undo/redo history, headless: the branch rules (truncate · maxEntries · coalesce · group)
in one engine, exposed through two flavors that suit different applications, plus the Vue and keyboard seams.

TWO FLAVORS, ONE CORE. The choice is about what an entry costs and who guarantees correctness:

- `createUndoHistory` — COMMAND based. An entry is a `do` / `undo` pair, so reversing a change costs one
  closure no matter how large the document is, and the change may live anywhere: a ref, a canvas, a DOM node,
  a server. The caller guarantees `undo` exactly reverses `do`; nothing here can check that. Reach for it on
  big or externally-owned state.
- `createSnapshotHistory` — SNAPSHOT based. An entry is the state before and after, so travelling is an
  assignment and undo cannot disagree with do. It pins a whole state object per entry and hands back the old
  REFERENCE, which is correct for immutable state and corrupting for state mutated in place. Reach for it on
  small, immutable state — a form, a filter set, a colour picker.

Both run on `HistoryCore`, so the rule that actually decides whether an undo stack feels right — a new entry
after an undo TRUNCATES the redo branch — is written once and cannot drift between them. Same for `maxEntries`
(evicting the oldest entry), coalescing (a same-keyed push inside `coalesceMs` merges into the previous entry,
which is what makes a typed word one undo step instead of eight), `transact` (every push inside the body
becomes one reversible entry, nested calls flattening into the outermost), and the failure rule: an `undo` or
`redo` that throws leaves the cursor exactly where it was and reports to `onError`, never half-travelled.

COMPOSES WITH `foundation/commands`. A `Command` is an invocable action with an id and a title; an entry here
is a reversible one. The pairing is a command whose `run` applies a change and then pushes its inverse —
`registry.register({ id: 'row.delete', title: 'Delete row', run: () => history.execute(deleteRow(id)) })` —
which gives one action a palette row, a chord, a menu item, AND a place in the undo stack. The two slices stay
independent: a history needs no registry, and most commands (navigate, open settings) are not reversible at all.

KEYBOARD IS OPT-IN. `useUndoShortcuts` binds ⌘Z / ⌘⇧Z / ⌘Y through `foundation/shortcuts`, and only when a
surface asks. A history driving a wizard's steps or a nested editor must not silently claim the window's undo
key, so no factory here binds anything on its own.

# Selection

## Notes on `UseFilters.ts`

The Vue seam over the pure filter model — clause-list state, controlled or uncontrolled.

`setFilter` upserts BY FIELD, which is the filter-bar shape: one control per column, changing it replaces
that column's clause in place rather than stacking a second one. The model itself allows several clauses on
one field (a `gt` and an `lt` AND-ed into a range), and that stays reachable through `setFilters` — the
upsert is a convenience over the common case, not a restriction of the model.

As with `useSort`, no `filterItems(items)` convenience: the pure `applyFilters(items, controls.filters.value)`
belongs in the consumer's own `computed`. A function handed back from here would close over items it does not
own.

## Notes on `UseSelection.ts`

The Vue seam over the pure selection model — state ownership only. Every op here is `commit(pureOp(...))`;
no selection logic lives in this file, so a headless caller and a component behave identically.

Controlled value = the KEY ARRAY, not the whole `SelectionState`. A consumer that controls selection wants
to own "what is selected" (it round-trips to a URL, a form, a server); it does not want to own the anchor,
which is interaction history with no meaning outside this composable. So the keys flow through
`useControlled` while the anchor stays internal — which is what makes shift-click keep working on a fully
controlled list, where a naive implementation loses the anchor whenever the parent republishes its keys.

The mode is applied by re-deriving the state through `createSelection` in a `computed`, so a controlled
parent that hands `['a','b']` to a `single`-mode list gets the model's normalisation rather than an invalid
state.

`commit` short-circuits on reference equality: the pure ops return the same state for a no-op, so an inert
click (a `none`-mode row, deselecting an unselected key) fires no `onSelectionChange` at all.

## Notes on `UseSort.ts`

The Vue seam over the pure sort model — descriptor-list state, controlled or uncontrolled.

Deliberately NOT exposed here: a `sortItems(items)` convenience. The honest seam is: the composable owns the
descriptors, the consumer calls the pure `applySort(items, controls.descriptors.value, accessors)` inside its
own `computed`. A sorting function handed back from here would close over items it does not own, and would
invite exactly the re-sort-on-every-read bug this model exists to avoid. Same for `useFilters`.

The controlled value is the descriptor ARRAY even for single-field sort, so switching a surface from
single to multi is a flag (`isMultiple`) rather than a state-shape migration.

## Notes on `UseTypeahead.ts`

APG-correct type-to-select matcher (WAI-ARIA listbox/combobox typeahead). Accumulates printable
chars into a buffer (resets after `resetAfterMs` idle): a repeated single char cycles to the next
label starting with it (after `getActiveIndex()`, wrap-around), else prefix-matches the whole
buffer case-insensitively; disabled items skipped. `normalize` rewrites every label and typed character
first, as to drop accents; a key it empties is taken and matches nothing. On a hit `onMatch(item, index)` fires; consumed
keys return `true`, others `false` to fall through. Space is typeable only while buffering (a
leading Space reaches the caller). SSR-safe; reset timer cleared when the scope is disposed.

`items`, `isEnabled` and `resetAfterMs` may each be a ref or getter and are read per keystroke, so the
matcher tracks a live list without the original's options-in-a-ref indirection. The callbacks
(`getLabel`, `onMatch`, …) are read off the options object at call time — pass a `reactive`
options object if they must be swappable.

## Notes on `index.ts`

selection — foundation seam. The canonical selection / sort / filter model for every list-shaped surface:
pure immutable state machines plus thin Vue wrappers, with nothing rendered and nothing fetched.

The vector exists because these three were being re-derived per component — a table grew a sort cycle, a
listbox grew a selection set, a filter bar grew a comparator — and each copy quietly answered the hard
questions differently: where nullish values land, whether shift-click replaces or unions, whether a third
header click clears. Those answers are user-visible behaviour, so they belong in one tested model rather
than in whichever component was written last.

Layering: this slice is pure state + comparison. It knows nothing about rows, keyboards, or the DOM, so a
virtualised grid, a server-driven table, and a headless test all drive the same model. Components are the
CONSUMERS — the model never reaches back into `presentation`.

Vocabulary is aligned with `foundation/http`'s `Page` / `TokenPage`: `SortDescriptor` and
`FilterDescriptor` are the client-side shapes a product's `{Noun}QueryDto` echoes back through
`IHasAppliedQuery`, so client-sorted and server-sorted surfaces speak one language.

String ordering goes through `foundation/i18n`' `compareStrings` (one cached `Intl.Collator`, numeric-
aware). This slice adds no collator of its own — text must not order differently here than in a component.

## Notes on `Field.ts`

The one field-reading seam shared by the sort and filter models. Both answer the same question —
"given an item and a field name, what value do I compare?" — so the vocabulary lives here rather than
being defined twice and drifting.

Accessors are OPTIONAL by design: the overwhelmingly common table column sorts on a plain property, so
`readField` falls back to a direct property read when no accessor is registered for the field. That
keeps the zero-config call (`applySort(rows, [{ field: 'name', direction: 'asc' }])`) working while
still letting a computed column (`fullName`, `total`) register a real accessor.

The map is `Partial` on purpose: with `noUncheckedIndexedAccess` a `Partial<Record<TField, F>>` lookup
is `F | undefined` for BOTH a `string` field type and a literal union, so the guard below type-checks
identically either way — no cast, no `any`.

## Notes on `Filter.ts`

Filter — predicate composition over a small, CLOSED operator set. Seven operators, no `or`, no nesting,
no expression tree: this is deliberately not a query language. A filter bar, a column filter menu, and a
faceted sidebar all reduce to "field, operator, value, AND-ed together", and every product that has
needed more has needed a *server* query, not a richer client model. Growing this into a DSL would put a
second, weaker query engine in the client and invite it to drift from the backend's.

Operator semantics, all of which are choices rather than derivations:
  - `equals`      — no cross-type coercion; `'2'` does not equal `2`. Strings compare case-folded.
  - `contains`    — substring of the value's text form.
  - `startsWith`  — prefix of the value's text form.
  - `gt` / `lt`   — strict, via the sort model's `compareValues` (numbers, dates, Temporal, text).
  - `between`     — INCLUSIVE on both bounds; reversed bounds are normalised rather than matching nothing.
  - `in`          — membership, entry-wise `equals`.

Text operators are CASE-INSENSITIVE by default (`isCaseSensitive: true` opts out) because a filter box is
a human typing, not a key lookup.

Case folding here uses `toLocaleLowerCase`, not the collator that `Sort` uses. That split is intentional:
`contains`/`startsWith` need substring semantics, which a collator cannot express, and having `equals`
silently follow collator rules would make `'2'` match `'02'` under numeric collation. Ordering is a
collator's job; matching is not.

An absent field value (`null` / `undefined` / `NaN`) matches ONLY a nullish `equals` (or an `in` list
containing one). Every other operator rejects it — there is no ordering or substring of an absence.

## Notes on `Selection.ts`

Selection — the canonical model behind every selectable surface (DataTable rows, Listbox options, tree
nodes, transfer lists). Pure and immutable: every op takes a state and returns a state, never mutates,
and returns the SAME reference when the op changed nothing — so a memoized consumer can skip work on an
inert click without a deep compare.

Why a `Set` plus a separate anchor rather than one array of keys: membership is the hot path (one test
per rendered row), and the anchor is selection *history*, not selection *content* — a shift-click must
know where the last plain click landed, and that has to survive ops that don't touch the key set.

Why `mode` lives IN the state instead of being a per-call argument: the invariants then hold
structurally. `none` makes every mutating op inert and `single` caps the set at one key no matter which
op a caller reaches for, so a single-select list cannot accumulate keys by calling the wrong function.

The set-shaped ops (`selectAll`, `invert`, `toggleAll`, `selectionStatus`) all take an explicit key list
rather than reading some ambient "all rows". That list is the caller's CURRENT FILTERED PAGE, which is
the whole point: a header checkbox on a filtered table must mean "all matching rows", and selections
made outside the current filter must survive it.

## Notes on `Sort.ts`

Sort — the canonical descriptor list + comparator behind every sortable surface. A list of
`SortDescriptor`s rather than one `{ field, direction }` because multi-field sort is the same model with
more entries: precedence IS array order, so a header click that appends a field reads the same as one
that replaces it.

Two rules are load-bearing and neither is guessable from the types, so they are stated here and tested:

1. NULLISH SORTS LAST IN BOTH DIRECTIONS. The direction flip is applied to the value comparison only,
   never to the nullish check. A blank cell is an absence, not a smallest-value — flipping to `desc`
   to see the biggest revenue must not float every revenue-less row to the top.
2. THE CYCLE IS `asc → desc → none`. A third click clears the field rather than returning to `asc`, so
   "unsorted" stays reachable by clicking — otherwise a user who sorts a table can never get back to
   the server's natural order.

String comparison goes through `foundation/i18n`' `compareStrings` — the SDK's one cached, numeric-aware
`Intl.Collator`. There is no second collator in this slice, deliberately: text ordering must not differ
between a DataTable header and a headless `applySort` call.

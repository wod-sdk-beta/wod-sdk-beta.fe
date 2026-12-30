# Structural collection comparisons

Deep comparison supports plain records, arrays, dates, regular expressions, maps, sets, and binary views.
ExactNumber comparisons use numeric equality. Other class and opaque instances use identity.
Unknown objects cannot compare equal merely because their internal state has no enumerable keys.

Cyclic comparisons retain only currently active pair assumptions.
A failed Map or Set candidate cannot leave nested assumptions cached as successful comparisons.

Record omission normalizes numeric property keys to strings before matching Object.keys output.

## Notes on `Arrays.ts`

Arrays — the immutable list operations every list-shaped surface re-derives: dedupe, group, split,
reorder, and the four positional edits (insert / remove / replace / toggle).

WHY A SLICE AND NOT A DEPENDENCY. `lodash` / `remeda` cover most of this, but the SDK ships as a
peer-light package: one utility import must not pull a second collection library into every product
bundle. Each function here is a handful of lines and the behaviour is pinned by one test file.

EVERY FUNCTION RETURNS A NEW ARRAY — including the no-op cases (`move(items, 2, 2)`,
`removeAt(items, 99)`). A conditional identity return is the classic reactivity footgun: a caller relying on
referential change to re-render would silently stop updating for exactly the inputs that look harmless.
The copy is O(n) and n here is a rendered list. (`selection`'s `applySort` deliberately makes the other
choice — it returns the input for an empty descriptor list — because an unsorted render is its hot path.)

POSITIONAL EDITS CLAMP, THEY DO NOT THROW. Drag-and-drop, keyboard reorder, and server-echoed indices
all produce out-of-range values under normal operation; a thrown `RangeError` in a render path turns a
cosmetic bug into a blank screen. `chunk` and `range` are the exceptions and DO throw, because a zero or
negative step is a programmer error with no sane fallback — and would loop forever.

## Notes on `Comparison.ts`

Comparison — structural equality for memo boundaries: `v-memo`, `computed` guards, "is this form
dirty", "did the server actually send something new".

THREE FUNCTIONS, THREE COSTS, PICK DELIBERATELY. `arrayShallowEqual` is O(n) reference checks and is
what a list-prop memo wants. `shallowEqual` is the same one level deep on either arrays or objects.
`deepEqual` walks the whole structure — correct, and the one you must not put on a hot path over a large
payload without meaning to.

`shallowEqual` DELEGATES its plain-object case to `foundation/collections`' `Equality.shallowEquals` rather
than re-deriving it; this file only adds the array dispatch and the deep walk, which that helper
deliberately does not do.

WHY A DEEP VARIANT LIVES HERE AT ALL. `forms-engine` already carries a local `deepEqual`, scoped to form
values (primitives, plain objects, arrays, `Date`, `File`/`Blob`) and reachable only from that layer —
`foundation` may not import upward. This one is the general one: it additionally handles `Map`, `Set`,
`RegExp`, `ArrayBuffer` and typed arrays, and it terminates on circular structures.

CIRCULARITY IS CO-INDUCTIVE. A pair already being compared higher in the stack is ASSUMED equal, so two
structures that loop the same way compare equal instead of recursing forever — the standard rule, and
the only one that terminates. The in-progress pair is dropped again when a comparison fails, because the
`Map`/`Set` matchers below probe candidate pairs whose failure must not be remembered as a success.

TYPED ARRAYS COMPARE BYTE-WISE (same constructor, same byte length, same bytes). One consequence worth
knowing: `+0` and `-0` differ in bits, so they compare UNEQUAL inside a `Float64Array` while comparing
equal as plain numbers. Bit-equality is the right reading for a buffer.

## Notes on `Records.ts`

Records — the keyed-collection half of the slice: turning a list into a lookup, and reshaping the
lookup without mutating it.

MAP FOR DERIVED LOOKUPS, RECORD FOR DECLARED SHAPES. `keyBy` returns a `Map` because the key comes from
the data at runtime and may be any type — a plain object would stringify a numeric id and reorder
integer-like keys ahead of string ones. `pickKeys` / `omitKeys` / `invertRecord` take records because
their keys are part of the caller's declared type, and the return type is derived from it (`Pick` /
`Omit`), which is the whole reason to prefer them over hand-written destructuring.

`mapValues` straddles the two on purpose: it is overloaded so `groupBy(...)` → `mapValues(groups, (rows)
=> rows.length)` keeps its `Map`, while a config record stays a record. One name, because the intent is
identical and a caller should not have to remember which container they are holding.

STRING KEYS ONLY on the record helpers. They walk `Object.keys`, so own enumerable STRING keys are
visited: symbol keys are skipped, and a numeric key comes back as its string form (JavaScript's rule,
not this slice's). Prototype-inherited properties are never copied.

## Notes on `SetOps.ts`

SetOps — the four set relations, expressed over ARRAYS rather than `Set`s.

WHY ARRAYS IN AND ARRAYS OUT. A `Set` is the right internal index and the wrong public type here: `v-for`
renders lists, `key` bindings need a stable order, and a `Set` has no index. Every caller that reached for
`new Set([...a].filter(...))` had to spread it straight back to an array anyway, losing order on the way.
These take arrays, index with a `Set` internally, and hand back arrays.

ORDER IS DEFINED, NOT INCIDENTAL. Results follow the FIRST argument's order, then (for `union` and
`symmetricDifference`) the second's. Set theory says these are unordered; a rendered list disagrees, and
an undefined order would reshuffle rows on every recompute.

SET SEMANTICS MEAN DE-DUPLICATION. All four collapse duplicates within the inputs — `union([a, a], [])`
is `[a]`. Use `foundation/collections`' `Arrays` helpers when you want a bag, not a set.

The optional `keyFn` is what makes these usable on entities: two fetches return equal-but-not-identical
row objects, so `difference(next, previous, (row) => row.id)` is the real-world call, not the identity one.

## Notes on `SlidingWindow.ts`

Chooses the window of `size` items that follows the current item through a series of `count`. The window keeps the
current item in its middle while it can; at either end of the series it stops moving and the current item drifts
toward that edge. An even `size` puts the current item one place before the middle. A `size` larger than the series
covers all of it. A pure function of three numbers: the same input always gives the same window, nothing is held
between calls, and a non-finite or out-of-range input is clamped instead of thrown.

With 10 items and the third current, a window of 3 covers items 2 to 4 with the current one in the middle, and a
window of 5 covers items 1 to 5 with the current one in the middle; with the first current, the window covers the
first items and the current one is its first. Dots, thumbnail strips, breadcrumbs and any "a few around here"
display can draw the answer without redoing the edge cases.

## Notes on `Tree.ts`

Tree — turning the flat `{ id, parentId }` list an API returns into something a tree view can render,
and walking it once it is nested.

THE OUTPUT WRAPS, IT DOES NOT SPREAD. `buildTree` returns `TreeNode<T>` — `{ item, children }` — rather
than `{ ...item, children }`. Spreading copies every row (wasteful on a large list), breaks referential
equality against the source rows (so every memo downstream misses), and collides the moment a row has
its own `children` field. The wrapper holds the ORIGINAL item reference.

SERVER DATA IS NOT A TREE UNTIL PROVEN. Two malformed shapes arrive in practice and neither may throw or
hang, because the alternative is a blank screen for one bad row:

1. ORPHAN — `parentId` names a row that is not in the list (deleted, or filtered out by paging). The
   orphan is PROMOTED TO A ROOT. Dropping it would silently hide data; a root is visible and wrong in
   a way a user can report.
2. CYCLE — a parent chain that loops (`a → b → c → a`, or a row that is its own parent). Every row ON
   the cycle is PROMOTED TO A ROOT and its upward link is severed. Rows merely BELOW a cycle keep
   their parent and nest normally under whichever cycle member became a root. Nothing is dropped and
   every row appears exactly once. Detection visits each parent edge once, so building is O(n).

Duplicate ids resolve to the first owner. Every input row has exactly one output node.

`flattenTree` / `findInTree` take a `childrenKey` because a consumer's own nested shape (`items`,
`nodes`, `subRows`) is as common as this slice's own, and both guard against a self-referential node so
a hand-built structure cannot hang them either.

## Notes on `index.ts`

collections — foundation seam. Pure, immutable operations over arrays, keyed collections, and trees.
Nothing here renders, fetches, or holds state; every function takes a collection and returns a NEW one.

The vector exists because these were being re-derived per component and per product — a `groupBy` in one
table, a `uniqueBy` in one picker, a hand-rolled `arrayMove` in each drag list — and each copy answered
the edge cases differently: whether a dedupe keeps the first or last match, whether a reorder index is
measured before or after the removal, whether a deep comparison hangs on a cycle. Those differences are
user-visible, so they belong in one tested model.

WHY NOT A DEPENDENCY. `lodash` / `remeda` / `immer` are all deliberately absent. The SDK ships as a
peer-light package: a single utility import must not pull a second collection library into every
consumer's bundle, and the subset actually needed is small enough to own and test.

BOUNDARY WITH `foundation/selection`. That slice is the DESCRIPTOR-DRIVEN model — `SortDescriptor`s,
`FilterDescriptor`s, `applySort`, `compareValues` — the thing a data table's headers drive. This slice is
strictly below it: raw array/map/set/tree shape operations with no notion of a field name, a direction,
or a locale. Consequently this slice EXPOSES NO SORT HELPER at all. Ordering has exactly one home: use
`applySort` for descriptor-driven sorts and `foundation/i18n`' `compareStrings` (the one cached,
numeric-aware `Intl.Collator`) for ad-hoc text ordering. A second comparator here would let a tree order
its rows differently from the table beside it, which is precisely the drift the SDK exists to prevent.

BOUNDARY WITH `foundation/collections`' `Equality`. That helper owns the comparer VOCABULARY (`strictEquals`,
`byKey`, `shallowEquals` over a record) and is reused here rather than re-implemented — `toggleItem`
defaults to `Equality.strictEquals`, and `shallowEqual`'s plain-object case delegates to
`Equality.shallowEquals`. What this slice adds is the array dispatch and the deep walk.

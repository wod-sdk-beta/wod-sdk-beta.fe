# useAdaptiveList

Returns a cursor-paged list that loads its next page before the reader reaches the end. Source: [UseAdaptiveList.ts](UseAdaptiveList.ts).

Public import: `import { useAdaptiveList } from '@wod-sdk-beta/fe/foundation/virtualization';`.

> **Deprecated** since `0.0.72`: use [`useLoadMore`](UseLoadMore.spec.md) with `LoadMoreButton`. It stays until its
> last consumers (fe-events `EventsFeed.vue`, the playground `FormsGroup.vue`) move, then it is removed.

## Contract

- Headless and network-free: the consumer supplies `load(cursor, signal)`, binds `sentinel` to an empty element after the last item and renders `items`.
- `load` receives `null` for the first page, then the previous page's `next`. It resolves `{ items, next, hasMore }`; `items` append in load order, and `hasMore: false` ends the loading.
- The first page loads after mount, on the client only. A server render holds an empty list.
- An `IntersectionObserver` with `rootMargin` (default `'0px 0px 75% 0px'`) watches the sentinel, so a page starts loading while the sentinel is still that far below the fold. `root` names a scroll container; omit it for the viewport.
- The observer is rebuilt after every page that lands. A fresh observer reports the sentinel's current state, so a viewport that is still not full keeps loading, and a sentinel that scrolled away loads nothing.
- One page loads at a time. `loadMore()` joins the load in flight and is a no-op once `hasMore` is `false` or while `isEnabled` is `false`.
- A rejected `load` sets `error`, keeps the loaded items and `hasMore`, and drops the observer. Nothing retries on its own; `loadMore()` clears `error` and tries again.
- `reset()` aborts the load in flight (its `signal`), ignores that request's late answer, clears the items, the cursor and `error`, and loads the first page. Call it when a filter or search changes.
- Without `IntersectionObserver` nothing loads by itself; `loadMore()` still works.
- It never removes an item from the DOM. Pair `items` with `useVirtualList` for a feed long enough to need windowing.

## Options

| Option       | Type                                                                                          | Required | Default             | Meaning                                                       |
| ------------ | --------------------------------------------------------------------------------------------- | -------- | ------------------- | ------------------------------------------------------------- |
| `load`       | `(cursor: TCursor \| null, signal: AbortSignal) => Promise<AdaptiveListPage<TItem, TCursor>>` | yes      | —                   | Loads one page.                                               |
| `root`       | `MaybeRefOrGetter<Element \| Document \| null \| undefined>`                                  | no       | the viewport        | The scroll container the sentinel is measured against.        |
| `rootMargin` | `string`                                                                                      | no       | `'0px 0px 75% 0px'` | The margin that starts a load before the sentinel is visible. |
| `isEnabled`  | `MaybeRefOrGetter<boolean>`                                                                   | no       | `true`              | Suspends loading, the first page included, while `false`.     |

`TItem` is the item type and `TCursor` the cursor type (default `string`).

## Returns

| Member      | Type                                  | Meaning                                                            |
| ----------- | ------------------------------------- | ------------------------------------------------------------------ |
| `items`     | `Readonly<Ref<ReadonlyArray<TItem>>>` | Every item loaded so far. Replaced on each page, never mutated.    |
| `isLoading` | `Readonly<Ref<boolean>>`              | Whether a page is loading.                                         |
| `error`     | `Readonly<Ref<unknown>>`              | What the last `load` rejected with, or `null`.                     |
| `hasMore`   | `Readonly<Ref<boolean>>`              | Whether another page may follow.                                   |
| `sentinel`  | `Ref<HTMLElement \| null>`            | The element to bind after the last item: `<div ref="sentinel" />`. |
| `loadMore`  | `() => Promise<void>`                 | Loads the next page now; the retry after an `error`.               |
| `reset`     | `() => Promise<void>`                 | Starts over from the first page.                                   |

## Verification

- Focused tests: [UseAdaptiveList.dom.test.ts](../../../tests/unit/foundation/virtualization/UseAdaptiveList.dom.test.ts) — the first page, the next page with its cursor through a mocked `IntersectionObserver` and its `rootMargin`, no load while outside the margin, a refilled viewport, the stop at `hasMore: false`, `reset()` with a request in flight and after the end, error and retry, `isEnabled`.

## Notes on `LoadMorePaging.ts`

Skip/take endpoints: the cursor is the number of server rows consumed. The end is an empty page, `next >= total`
when the server counts, else a page shorter than asked. Rows deleted server-side before the cursor are still
skipped — prefer `cursorPaging` where the endpoint offers a keyset.

## Notes on `Measurements.ts`

The item-geometry model the windowing math runs on: a prefix-sum array of cumulative start offsets, plus the
binary search that turns a scroll offset back into an item index.

WHY A PREFIX SUM AND NOT AN ARRAY OF SIZES — this is the whole reason the file exists. A virtual list answers
exactly one question on every scroll frame: "which item is at pixel X?". Held as per-item sizes that question
is a running total, i.e. a linear scan: O(n) per frame, and at 100k rows it is precisely the cost
virtualization was introduced to remove. Held as CUMULATIVE offsets the array is sorted by construction, so
the same question is a binary search over it: O(log n) — ~17 comparisons at 100k items, and flat as the list
grows. Every read below is written against that invariant; nothing here may scan.

LAYOUT: `offsets` has length `count + 1`. `offsets[i]` is item `i`'s start edge, and the extra tail entry
`offsets[count]` is the total size. That tail is not padding — it is what makes `size(i)` = `offsets[i + 1] -
offsets[i]` and `paddingEnd` = `total - offsets[endIndex + 1]` index-safe with no special case for the last
item, which is where off-by-one bugs in this kind of code normally live.

IMMUTABILITY: a `Measurements` is never updated in place — a measured size is recorded by building a new one.

KNOWN COST: a build is O(n), so `useVirtualList` reads a whole batch of measured rows against one build. A
Fenwick/BIT would make updates O(log n) too; it is the documented upgrade path if rebuilding ever shows up.

## Notes on `UseAdaptiveList.ts`

A cursor-paged list that fetches its next page before the reader reaches the end. Headless — it renders nothing and
owns no network code: the consumer supplies `load(cursor)`, binds `sentinel` to an empty element after the last
item, and renders `items`.

THE SENTINEL IS THE WHOLE TRIGGER. An `IntersectionObserver` with a bottom `rootMargin` watches the element, so a
page starts loading while it is still `rootMargin` below the fold. The observer is rebuilt after every page that
lands: a fresh observer reports the sentinel's CURRENT state, which is what keeps a tall viewport loading until it
is full and what keeps a stale "still intersecting" answer from fetching a page nobody needs.

A FAILURE STOPS THE LOADING. `error` is set, the observer is dropped, and nothing is retried on its own — a
sentinel that stays in view would otherwise hammer a failing endpoint. `loadMore()` is the retry.

`reset()` IS A NEW LIST. It aborts the request in flight, ignores its late answer, clears the items and the
cursor, and loads the first page again — what a changed filter or search wants.

SSR: the effect that observes and the first load run after mount, so a server render holds an empty list.

## Notes on `Windowing.ts`

The windowing math: given where the list is scrolled and how big the viewport is, which slice of items must
actually exist in the DOM, and how much empty space stands in for the rest.

Everything here is a PURE FUNCTION of numbers — no Vue, no DOM, no time. That is deliberate: this is the
part with the off-by-one edges (boundary-exact scroll positions, overscan clamping, an empty list, a viewport
larger than the content), so it has to be exhaustively testable in node without a layout engine. The Vue
composable is a thin shell over these two functions.

TWO PATHS, ONE ANSWER:

 - FIXED SIZE (`estimateSize` is a number, no `getOffset`) — the index at a pixel is a division. O(1), no
   search, no array. The overwhelmingly common list.
 - VARIABLE SIZE (`getOffset` supplied) — the index at a pixel is a binary search over cumulative offsets,
   O(log n) (`Measurements.findIndexByOffsetAccessor`). A linear scan would be O(n) on EVERY scroll frame,
   which is the exact cost virtualization exists to remove, so it is not an option here.

Both paths are defined to return the same thing: the last item whose start edge is at or before the pixel.
The tests assert they agree, because a silent divergence between them would only show up as a one-row flicker
at certain scroll positions.

CLAMPING IS PART OF THE CONTRACT, not defensive noise. Real scroll containers report values this math must
survive: negative offsets during macOS rubber-band overscroll, offsets past the end during a bounce, a
viewport taller than the content, `count` dropping to 0 mid-flight. Each is clamped to the nearest sane
window rather than producing a NaN range that renders nothing.

## Notes on `index.ts`

virtualization — foundation seam. Render a 100k-row list by mounting the ~20 rows that are actually on screen:
the pure windowing math (`computeRange` / `computeScrollOffset` over a prefix-sum `Measurements` model) and
the `useVirtualList` composable that binds it to a real scroll container. Replaces the "just render everything and
hope" lists and the hand-rolled `slice(start, end)` windows that drift out of sync with the scrollbar.

HOUSE RULES, which consumers should follow too:

 - HEADLESS. Nothing here renders, and nothing here has an opinion about markup. It returns numbers; the
   consumer owns the DOM. That is what lets the same composable drive a table body, a chat log, and a grid.

 - THE MATH IS PURE AND SEPARATELY TESTABLE. `computeRange` is arithmetic over plain numbers, exercised in
   the node project; only the scroll/resize plumbing needs a browser. New windowing behaviour belongs in
   `Windowing`/`Measurements`, where it can be proven without a layout engine.

 - O(log n) OR IT DOES NOT SHIP. Item lookup is a binary search over cumulative offsets, never a scan. A
   linear pass runs on every scroll frame and is the exact cost this seam exists to remove.

 - MEASURE UPWARDS, ANCHOR THE VIEW. `measureItem` is how estimates become truth. When a re-measured item
   sits above the fold the composable corrects the scroll position by the same delta, so the content under the
   user's eyes does not move. Consumers get that for free — but only if they size the spacer from
   `totalSize`, which is what gives the container room to hold the corrected offset.

COMPOSES WITH `foundation/primitives`' `ScrollViewport`: that primitive IS the scroll container this
composable watches — it owns the clipping, the fixed/max height, and the stable scrollbar gutter, and it
exposes the scrollable node. Pass that same template ref as `target`. They are two halves of one list and
neither duplicates the other: `ScrollViewport` never windows, `useVirtualList` never renders a box.

USAGE SKETCH — absolute positioning inside a `totalSize` spacer:

```
  const scrollRef = useTemplateRef<HTMLElement>('scroller');
  const { virtualItems, totalSize } = useVirtualList({
    count: () => rows.value.length,
    estimateSize: () => 48,
    target: scrollRef,
  });
```

```
  <ScrollViewport ref="scroller" :height="480">
    <div :style="{ height: `${totalSize}px`, position: 'relative' }">
      <div
        v-for="item in virtualItems"
        :key="item.key"
        :style="{ position: 'absolute', top: 0, left: 0, width: '100%', transform: `translateY(${item.start}px)` }"
      >
        <slot :row="rows[item.index]" />
      </div>
    </div>
  </ScrollViewport>
```

For rows whose height is not known up front, measure each one and feed it back — `measureItem(item.index, h)`
from a `ResizeObserver` or a post-flush watcher. It is a no-op when the size is unchanged, so it is safe per update.
Consumers preferring spacer divs over absolute positioning can render `paddingStart` / `paddingEnd` instead.

NOT HERE, on purpose:
 - `useResizeObserver` — it lives in `foundation/observers` and is not re-exported; one export site per composable.
 - The scroll container itself — that is `foundation/primitives`' `ScrollViewport` (see above).
 - Grid/2D windowing and sticky headers — this is the primitive they would build on.

PAGING: `useLoadMore` is the one mechanism for every long grid, list, table or feed — the first page, a
`Show more` button (`presentation/actions` `LoadMoreButton`) at its end, then every later page loads by itself as
the end nears, sized and timed by the reader's scroll speed (`useAdaptiveWindow`), windowed in automatic mode.
Sources come from `cursorPaging` / `offsetPaging`; live arrivals wait behind `NewItemsButton`.
`useAdaptiveList` is deprecated: it pages from a sentinel with no gate and no windowing.

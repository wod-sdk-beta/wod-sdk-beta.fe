# DataTable

Renders a sortable table from a `columns` descriptor, wrapping the `Table` primitives.

Source: [DataTable.vue](DataTable.vue).

Public import: `import { DataTable } from '@wod-sdk-beta/fe/presentation/display';`.

## Contract

- Each controlled axis has one Vue model name and one update event. Primary values use `modelValue` / `update:modelValue`; disclosure uses `open` / `update:open`. Named axes use their declared `update:*` event. Defaults seed uncontrolled state once; external updates do not emit intent.
- The committed state uses the shared controlled-state helper: supplied controlled state is read from props; user changes report intent. The default seeds uncontrolled state. External prop updates do not themselves emit user changes.
- Undeclared attributes follow Vue fallthrough to the rendered root when the component has a single element root.
- Inside a `DataRegion` first load, or while an empty table has `isLoading`, the body draws `skeletonRows` rows
  within the real columns: one text bar per cell at the cell's line height and alignment, a skeleton checkbox in the
  selection column and the expand control's box. The heading stays as it is. `DataTableColumn.skeletonWidth` sets a
  column's bar width; the default varies per row and column.
- `DataTableColumn.width` and `.skeletonWidth` are a `SizeValue`: a number is pixels, a string any CSS length.
- Focus stays where it was when a sort, a filter or replaced data moves its row (`UseKeptFocus.ts`). With a
  `getKey` it follows the record through a data swap, without one the place in `data`; a removed row takes it along.
- The `expanded` slot may arrive or leave at any render; the toggle column and the detail rows follow it.
- Header and cell text starts at the inline start, so it mirrors in right-to-left; `align` sets another side.

## Props

| Prop | Type | Required | Default | Meaning |
|---|---|---|---|---|
| `columns` | `ReadonlyArray<DataTableColumn<T>>` | yes | — | The columns, in order. |
| `data` | `ReadonlyArray<T>` | yes | — | The rows, in their unsorted order. |
| `getKey` | `(row: T, index: number) => string \| number` | no | `undefined` | A row's stable key; the data index without one. |
| `sortBy` | `DataTableSort \| null` | no | `undefined` | The sort, controlled. The `v-model:sort-by` binding target. |
| `defaultSortBy` | `DataTableSort \| null` | no | `null` | The first sort while uncontrolled. |
| `isStriped` | `boolean` | no | `undefined` | Stripes every second row; `Table` defaults to `false`. |
| `isHoverable` | `boolean` | no | `undefined` | Highlights the hovered row; on by itself when `@row-click` is bound. |
| `density` | `Density` | no | `undefined` | `compact` · `comfortable` · `spacious`; `Table` defaults to `comfortable`. |
| `isBare` | `boolean` | no | `undefined` | Drops the scroll wrapper; `Table` defaults to `false`. |
| `emptyContent` | `string \| number` | no | `'No results.'` | The empty-state text; the `emptyContent` slot overrides it. |
| `selectionMode` | `SelectionMode` | no | `'none'` | `single` or `multiple` adds a checkbox column; `multiple` adds select-all. |
| `selection` | `ReadonlyArray<SelectionKey>` | no | `undefined` | The selected row keys, controlled. The `v-model:selection` binding target. |
| `defaultSelection` | `ReadonlyArray<SelectionKey>` | no | `[]` | The initially selected row keys when uncontrolled. |
| `isRowSelectable` | `(row: T, index: number) => boolean` | no | every row | Whether a row can be selected, given its data index. |
| `expanded` | `ReadonlyArray<SelectionKey>` | no | `undefined` | The expanded row keys, controlled. The `v-model:expanded` binding target. |
| `defaultExpanded` | `ReadonlyArray<SelectionKey>` | no | `[]` | The initially expanded row keys when uncontrolled. |
| `isRowExpandable` | `(row: T, index: number) => boolean` | no | every row | Whether a row can expand when the `expanded` slot is set. |
| `hasStickyHeader` | `boolean` | no | `false` | Pins the header while the body scrolls inside the container. |
| `isLoading` | `boolean` | no | `false` | Marks the table busy; an empty table draws skeleton rows instead of the empty state. |
| `skeletonRows` | `number` | no | `5` | The skeleton rows drawn while an empty table loads or its `DataRegion` first-loads. |
| `containerClass` | `HTMLAttributes['class']` | no | `undefined` | Classes for the scroll container; a height such as `max-h-96` lets the sticky header pin. |
| `phoneLayout` | `TablePhoneLayout` | no | `stack` | Below `stackBreakpoint`: `stack` (a card per row) or `scroll` (the table, scrolling sideways). |
| `stackBreakpoint` | `Breakpoint` | no | `md` | Rows stack into cards below this breakpoint. |

## Column sorting and row interaction

`DataTableColumn<T>.compare?: (left: T, right: T) => number` supplies a typed row comparator and
works without an accessor. Otherwise each accessor runs once per row per sort; ExactNumber and bigint
values compare numerically without conversion to native number. Strings use the active locale.
Rows with a bound `@row-click` are keyboard focusable and activate through Enter/Space. Nested controls retain
their own keyboard behavior. Supply a stable `getKey` for rows that reorder.
Regression: `tests/unit/presentation/display/CalendarAndTable.dom.test.ts`.

## Column renderers

`DataTableColumn<T>.cell?: (row: T, index: number) => unknown` is one column's rich override: a VNode
(`h(InertPill, …)`) or an array of VNodes mounts as markup, and any other value renders as its display string,
like an accessor's. The `cell` scoped slot replaces every column at once.
Regression: `tests/unit/presentation/display/DataTableDepth.dom.test.ts`.

## Selection, expansion and loading

- Row keys come from `getKey(row, dataIndex)`, or the data index without one; sorting never changes a key.
- Selection uses `foundation/selection`: select-all and Shift ranges cover the selectable rows in display order.
- A declined controlled selection or expansion leaves the rendered state unchanged.
- The checkbox and expand cells are row controls: they never trigger `row-click`.
- Selected rows carry `aria-selected` and `data-selected`; expand toggles carry `aria-expanded` and `aria-controls`.
- The sticky header pins inside the table's own scroll container, so give it a height through `containerClass`.
- Loading sets `aria-busy` on the table; rows already present stay visible while it refreshes.
- An empty loading table draws `SkeletonState` cells shaped like its columns: square controls, then text lines of
  varied length aligned as each column aligns. A surrounding `SkeletonStateGroup` sets their animation.
- Control labels are localized: `DataTable.selectAll`, `.selectRow`, `.selectColumn`, `.expandRow`, `.collapseRow`,
  `.expandColumn`.
Regression: `tests/unit/presentation/display/DataTableDepth.dom.test.ts`.

## Rendering

- A row redraws only when its own data or state changes: selecting or expanding one row leaves the others alone.
- A row object changed in place redraws when it is reactive; a plain object redraws once it is replaced.
- A `shallowRef` list assigns a new array holding a new object per changed row; `triggerRef` alone is not enough.
- Regression: `tests/unit/presentation/display/DataTableRender.dom.test.ts`.

## Internal parts

Not exported: `DataTableRow.vue` (a row and its detail row), `DataTableHeaderCell.vue` (a column header and its sort
button), `UseDataTableSelection.ts` (selection, the Shift range, select-all) and `DataTable.variants.ts`.

## Phones

- Below `stackBreakpoint` each row is a card (the `Table` contract): every value sits beside its column's `header`,
  set as the cell's `label`, so a server render already carries it.
- The checkbox and expand cells head their card inline, without a label.
- Sort buttons and select-all form a bar above the cards, pinned by `hasStickyHeader`; `aria-sort` stays on their
  header cells, `aria-selected` on the rows.
- `phoneLayout: 'scroll'` keeps the plain table, scrolling sideways in its container.
Regression: `tests/unit/presentation/display/TableStacking.dom.test.ts`,
`tests/unit/presentation/display/TableStacked.browser.test.ts`.

## Emits

| Event | Signature | Meaning |
|---|---|---|
| `update:sortBy` | `'update:sortBy': [sort: DataTableSort \| null];` | Fires when the reader clicks a sortable header, with the next sort or `null` once cleared. |
| `update:selection` | `'update:selection': [keys: SelectionKey[]];` | Fires when the reader selects or deselects rows, with every selected key. |
| `update:expanded` | `'update:expanded': [keys: SelectionKey[]];` | Fires when the reader expands or collapses a row, with every expanded key. |
| `row-click` | `(row: T, index: number)` | Fires with the clicked row and its index in `data`; a bound `@row-click` makes the rows clickable, focusable and hoverable. |

## Slots

| Slot | Signature | Meaning |
|---|---|---|
| `header` | `header(props: { column: DataTableColumn<T> }): unknown;` | Overrides a column header. Falls back to the column's own `header`. |
| `cell` | `cell(props: { row: T; column: DataTableColumn<T>; index: number }): unknown;` | Overrides a body cell. Falls back to the column's `cell`, then its `accessor`. |
| `emptyContent` | `emptyContent(): unknown;` | Overrides the empty-state content. Falls back to the `emptyContent` prop. |
| `expanded` | `expanded?(props: { row: T; index: number }): unknown;` | The detail row under an expanded row; its presence adds the expand toggle column. |
| `loading` | `loading?(): unknown;` | Replaces the skeleton rows drawn while an empty table loads. |

## Exposed handle

No explicit exposed handle.

## Verification

- Public render fixture: [DisplayExamples.ts](../../../../apps/playground/src/gallery/fixtures/DisplayExamples.ts). This covers render/SSR compatibility, not all interaction behavior.
- Required follow-through for changes: verify the affected state, keyboard, focus, composition and cleanup paths; the existence of this specification is not a passing-test claim.

<script lang="ts">
import type { HTMLAttributes } from 'vue';
import { SelectionMode, SelectionStatus, SortDirection, type SelectionKey } from '../../../foundation/selection';
import { Align, CssExtensions, Size, type Density, type SizeValue } from '../../../foundation/styles';
import type { Breakpoint } from '../../../foundation/device';
import type { TablePhoneLayout } from '../table';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines the column a table is sorted by, and which way. */
export interface DataTableSort {
  /** The `key` of the sorted column. */
  readonly columnKey: string;

  /** The sort direction. */
  readonly direction: SortDirection;
}

/** Defines one column of a `DataTable`. */
export interface DataTableColumn<T> {
  /** The column's identity, which `sortBy` names. */
  readonly key: string;

  /** The header label; the `header` slot is the rich override. */
  readonly header: string | number;

  /** Reads the cell's value from its row; the column sorts by it too. */
  readonly accessor?: (row: T) => unknown;

  /** This column's renderer, returning text, a number or VNodes; the `cell` slot overrides every column. */
  readonly cell?: (row: T, index: number) => unknown;

  /** Whether the header is a sort button. Default `false`. */
  readonly isSortable?: boolean;

  /** Custom row comparison; takes precedence over accessor-based sorting. */
  readonly compare?: (left: T, right: T) => number;

  /** The side its text sits on. Default `start`. */
  readonly align?: Align;

  /** The column's width: pixels or a CSS length. */
  readonly width?: SizeValue;

  /** The skeleton bar's width in this column: pixels or a CSS length; defaults to a varied share of the cell. */
  readonly skeletonWidth?: SizeValue;
}

/** Defines props for a table drawn from column descriptions. */
export interface DataTableProps<T> extends /* @vue-ignore */ NativeElementAttributes {
  /** The columns, in order. */
  readonly columns: ReadonlyArray<DataTableColumn<T>>;

  /** The rows, in their unsorted order. */
  readonly data: ReadonlyArray<T>;

  /** Returns a row's stable key. Default its index in `data`. */
  readonly getKey?: (row: T, index: number) => string | number;

  /** The sort, controlled. The `v-model:sort-by` binding target. */
  readonly sortBy?: DataTableSort | null;

  /** The first sort when uncontrolled. Default none. */
  readonly defaultSortBy?: DataTableSort | null;

  /** Whether every second row is shaded. Default `false`. */
  readonly isStriped?: boolean;

  /** Whether the hovered row lights up. Default while `@row-click` is bound. */
  readonly isHoverable?: boolean;

  /** The row spacing. Default `comfortable`. */
  readonly density?: Density;

  /** Whether the table drops its scroll wrapper and frame. Default `false`. */
  readonly isBare?: boolean;

  /** The empty-state text. Default `No results.`; override richly via the `emptyContent` slot. */
  readonly emptyContent?: string | number;

  /** How many rows the reader may select. Default `none`; `single` and `multiple` add a checkbox column. */
  readonly selectionMode?: SelectionMode;

  /** The selected row keys, controlled. The `v-model:selection` binding target. */
  readonly selection?: ReadonlyArray<SelectionKey>;

  /** The initially selected row keys when uncontrolled. Default none. */
  readonly defaultSelection?: ReadonlyArray<SelectionKey>;

  /** Whether a row can be selected, given its data index. Default every row. */
  readonly isRowSelectable?: (row: T, index: number) => boolean;

  /** The expanded row keys, controlled. The `v-model:expanded` binding target. */
  readonly expanded?: ReadonlyArray<SelectionKey>;

  /** The initially expanded row keys when uncontrolled. Default none. */
  readonly defaultExpanded?: ReadonlyArray<SelectionKey>;

  /** Whether a row can expand when the `expanded` slot is set, given its data index. Default every row. */
  readonly isRowExpandable?: (row: T, index: number) => boolean;

  /** Whether the header row stays pinned while the body scrolls inside `containerClass`'s height. */
  readonly hasStickyHeader?: boolean;

  /** Whether data is loading — marks the table busy and draws skeleton rows while it is empty. */
  readonly isLoading?: boolean;

  /** The skeleton rows drawn while an empty table loads or its `DataRegion` first-loads. Default 5. */
  readonly skeletonRows?: number;

  /** Classes for the scroll container — a height such as `max-h-96` lets a sticky header pin. */
  readonly containerClass?: HTMLAttributes['class'];

  /** The layout below `stackBreakpoint`: `stack`, a card per row, or `scroll`, sideways. Default `stack`. */
  readonly phoneLayout?: TablePhoneLayout;

  /** Rows stack into cards below this breakpoint. Default `md`. */
  readonly stackBreakpoint?: Breakpoint;
}

/** @internal The skeleton rows drawn while an empty table loads, when `skeletonRows` is not set. */
const DefaultSkeletonRows = 5;

/** @internal Bar widths a loading cell cycles through, so placeholder rows read as varied text, not a grid of bars. */
const SkeletonLineWidths = ['min(75%, 12rem)', 'min(50%, 8rem)', 'min(83%, 14rem)', 'min(66%, 10rem)'] as const;
</script>

<script setup lang="ts" generic="T">
import { computed, useTemplateRef } from 'vue';
import { useHasListener } from '../../../foundation/dom';
import { useLocale } from '../../../foundation/i18n';
import { useId } from '../../../foundation/identifiers';
import type { ComponentElement } from '../../../foundation/primitives';
import { compareValues, isNullish } from '../../../foundation/selection';
import { useControlled } from '../../../foundation/state';
import { cn } from '../../../foundation/styles';
import CheckboxInput from '../../forms/checkboxInput/CheckboxInput.vue';
import { useSkeletonState } from '../../feedback/skeletonState/SkeletonStateContext';
import { SkeletonStateLine } from '../../feedback/skeletonState/SkeletonStateLine';
import { skeletonBoxClass } from '../../feedback/skeletonState/SkeletonState.variants';
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from '../table';
import { useKeptFocus } from '../UseKeptFocus';
import DataTableHeaderCell from './DataTableHeaderCell.vue';
import DataTableRow from './DataTableRow.vue';
import { ColumnAlignClass, RowControlCellClass } from './DataTable.variants';
import { useDataTableSelection } from './UseDataTableSelection';

/* `class` and `aria-label` reach the inner `<table>` by fallthrough, so `inheritAttrs` stays on. */
/** Renders a sortable table from `columns`, with row selection, detail rows, a pinned header and a loading state. */
defineOptions({ name: 'DataTable' });

const props = withDefaults(defineProps<DataTableProps<T>>(), {
  getKey: undefined,
  sortBy: undefined,
  defaultSortBy: undefined,
  // Explicit `undefined`, so an absent Boolean prop is not cast to `false` over `Table`'s own default.
  isStriped: undefined,
  isHoverable: undefined,
  density: undefined,
  isBare: undefined,
  selectionMode: SelectionMode.None,
  selection: undefined,
  defaultSelection: undefined,
  isRowSelectable: undefined,
  expanded: undefined,
  defaultExpanded: undefined,
  isRowExpandable: undefined,
  hasStickyHeader: false,
  isLoading: false,
  skeletonRows: undefined,
  containerClass: undefined,
  phoneLayout: undefined,
  stackBreakpoint: undefined,
});

const emit = defineEmits<{
  /** Fires with the clicked row and its index in `data`; a bound `@row-click` makes the rows clickable. */
  'row-click': [row: T, index: number];

  /** Fires when the reader clicks a sortable header, with the next sort or `null` once cleared. */
  'update:sortBy': [sort: DataTableSort | null];

  /** Fires when the reader selects or deselects rows, with every selected row key. */
  'update:selection': [keys: Array<SelectionKey>];

  /** Fires when the reader expands or collapses a row, with every expanded row key. */
  'update:expanded': [keys: Array<SelectionKey>];
}>();

const slots = defineSlots<{
  /** Overrides a column header. Falls back to the column's own `header`. */
  header(props: { column: DataTableColumn<T> }): unknown;
  /** Overrides a body cell. Falls back to the column's `cell`, then its `accessor`. */
  cell(props: { row: T; column: DataTableColumn<T>; index: number }): unknown;
  /** Overrides the empty-state content. Falls back to the `emptyContent` prop. */
  emptyContent(): unknown;
  /** The detail row under an expanded row; its presence adds the expand toggle column. */
  expanded?(props: { row: T; index: number }): unknown;
  /** Replaces the skeleton rows drawn while an empty table loads. */
  loading?(): unknown;
}>();

const locale = useLocale();
const tableId = useId();
const table = useTemplateRef<ComponentElement>('table');

const emptyText = computed(() => props.emptyContent ?? locale.t('DataTable.emptyContent', undefined, 'No results.'));

const { value: sort, setValue: setSort } = useControlled<DataTableSort | null>({
  controlled: () => props.sortBy,
  default: props.defaultSortBy ?? null,
  onChange: (next) => emit('update:sortBy', next),
});

const { value: expandedKeys, setValue: setExpandedKeys } = useControlled<ReadonlyArray<SelectionKey>>({
  controlled: () => props.expanded,
  default: props.defaultExpanded ?? [],
  onChange: (next) => emit('update:expanded', [...next]),
});

const { selectedLookup, headerStatus, toggleRow, toggleAllRows } = useDataTableSelection({
  mode: () => props.selectionMode,
  selection: () => props.selection,
  defaultSelection: props.defaultSelection ?? [],
  selectableKeys: () => selectableKeys.value,
  onChange: (keys) => emit('update:selection', keys),
});

/** Whether `@row-click` is bound: it makes the rows clickable, focusable and hoverable. */
const hasRowClick = useHasListener('rowClick');
const resolvedHoverable = computed(() => props.isHoverable ?? hasRowClick.value);

const hasSelection = computed(() => props.selectionMode !== SelectionMode.None);

const expandedLookup = computed(() => new Set(expandedKeys.value));

/** The rows with their stable keys, which come from the data order so sorting never changes them. */
const keyedRows = computed(() =>
  props.data.map((row, dataIndex) => ({
    row,
    dataIndex,
    key: props.getKey ? props.getKey(row, dataIndex) : dataIndex,
  })),
);

const sortedRows = computed(() => {
  const active = sort.value;
  if (!active) return keyedRows.value;
  const column = props.columns.find((entry) => entry.key === active.columnKey);
  const accessor = column?.accessor;
  if (!accessor && !column?.compare) return keyedRows.value;
  return keyedRows.value
    .map((entry) => ({ entry, value: column?.compare ? undefined : accessor?.(entry.row) }))
    .sort((a, b) => {
      if (column?.compare) {
        const result = column.compare(a.entry.row, b.entry.row);
        return active.direction === SortDirection.Asc ? result : -result;
      }
      /* The shared foundation ordering: absent values land last in both directions, outside the flip. */
      const isLeftAbsent = isNullish(a.value);
      const isRightAbsent = isNullish(b.value);
      if (isLeftAbsent || isRightAbsent) return isLeftAbsent === isRightAbsent ? 0 : isLeftAbsent ? 1 : -1;
      const result = compareValues(a.value, b.value, { locale: locale.locale.value });
      return active.direction === SortDirection.Asc ? result : -result;
    })
    .map(({ entry }) => entry);
});

const rows = computed(() =>
  sortedRows.value.map(({ row, key, dataIndex }) => ({
    key,
    row,
    /* The row's index in `data`, never its position after sorting. */
    index: dataIndex,
    isSelected: selectedLookup.value.has(key),
    isSelectable: hasSelection.value && (props.isRowSelectable?.(row, dataIndex) ?? true),
    isExpandable: props.isRowExpandable?.(row, dataIndex) ?? true,
    isExpanded: expandedLookup.value.has(key),
    detailId: `${tableId}-detail-${dataIndex}`,
  })),
);

/* A re-sort moves rows in the DOM, which would drop the focus held inside one. */
useKeptFocus({ rows, root: () => table.value?.el });

/** The keys of every selectable row, in display order — the scope of select-all and shift ranges. */
const selectableKeys = computed(() => rows.value.filter((entry) => entry.isSelectable).map((entry) => entry.key));

const skeletonRowKeys = computed(() => {
  const count = Math.round(props.skeletonRows ?? DefaultSkeletonRows);
  return Array.from({ length: Math.max(1, count || DefaultSkeletonRows) }, (_, index) => index);
});

/* A `DataRegion` first load draws placeholder rows over any data; alone, the table draws them while empty. */
const regionSkeleton = useSkeletonState();
const isShowingSkeleton = computed(
  () => regionSkeleton.isSkeleton.value || (props.isLoading && rows.value.length === 0),
);

/** Checks for the detail slot; read during render, since slot presence is not reactive. */
function hasExpansion(): boolean {
  return slots.expanded !== undefined;
}

/** Counts every body column, including the selection and expansion control columns. */
function columnCount(): number {
  return props.columns.length + (hasSelection.value ? 1 : 0) + (hasExpansion() ? 1 : 0);
}

function cycleSort(columnKey: string): void {
  const active = sort.value;
  if (!active || active.columnKey !== columnKey) {
    setSort({ columnKey, direction: SortDirection.Asc });
  } else if (active.direction === SortDirection.Asc) {
    setSort({ columnKey, direction: SortDirection.Desc });
  } else {
    setSort(null);
  }
}

function sortDirectionOf(columnKey: string): SortDirection | null {
  return sort.value?.columnKey === columnKey ? sort.value.direction : null;
}

/** A loading cell's bar width: the column's own, else a varied share of the cell. The cell's alignment places it. */
function skeletonLineWidth(column: DataTableColumn<T>, row: number, position: number): string {
  if (column.skeletonWidth !== undefined) return CssExtensions.toCss(column.skeletonWidth);
  return SkeletonLineWidths[(row + position) % SkeletonLineWidths.length]!;
}

/** The expand control's own box, drawn as its placeholder. */
const skeletonControlClass = computed(() =>
  cn('inline-flex size-6 rounded-sm align-middle', skeletonBoxClass(regionSkeleton.animation.value)),
);

/** Expands a collapsed row or collapses an expanded one. */
function toggleExpanded(key: SelectionKey): void {
  const next = new Set(expandedKeys.value);
  if (next.has(key)) next.delete(key);
  else next.add(key);
  setExpandedKeys([...next]);
}
</script>

<template>
  <Table
    ref="table"
    :is-striped="isStriped"
    :is-hoverable="resolvedHoverable"
    :density="density"
    :is-bare="isBare"
    :container-class="containerClass"
    :has-sticky-header="hasStickyHeader"
    :phone-layout="phoneLayout"
    :stack-breakpoint="stackBreakpoint"
    :aria-busy="isLoading || isShowingSkeleton || undefined"
  >
    <!-- The heading stays as it is through a first load; only the body draws placeholder rows. -->
    <TableHead>
      <TableRow>
        <TableHeaderCell v-if="hasExpansion()" class="w-10">
          <span class="sr-only">{{ locale.t('DataTable.expandColumn', undefined, 'Details') }}</span>
        </TableHeaderCell>
        <TableHeaderCell v-if="hasSelection" class="w-10" data-row-control>
          <CheckboxInput
            v-if="selectionMode === SelectionMode.Multiple"
            :size="Size.Sm"
            :model-value="headerStatus === SelectionStatus.All"
            :is-indeterminate="headerStatus === SelectionStatus.Some"
            :is-disabled="selectableKeys.length === 0"
            :is-skeleton="false"
            :aria-label="locale.t('DataTable.selectAll', undefined, 'Select all rows')"
            @update:model-value="toggleAllRows"
          />
          <span v-else class="sr-only">{{ locale.t('DataTable.selectColumn', undefined, 'Select') }}</span>
        </TableHeaderCell>
        <DataTableHeaderCell
          v-for="column in columns"
          :key="column.key"
          :column="column"
          :sort-direction="sortDirectionOf(column.key)"
          @sort="cycleSort(column.key)"
        >
          <slot name="header" :column="column">{{ column.header }}</slot>
        </DataTableHeaderCell>
      </TableRow>
    </TableHead>
    <TableBody>
      <template v-if="isShowingSkeleton">
        <slot name="loading">
          <TableRow v-for="index in skeletonRowKeys" :key="`skeleton-${index}`" data-skeleton-row>
            <TableCell v-if="hasExpansion()" :class="RowControlCellClass" label="" data-row-control>
              <span aria-hidden="true" :class="skeletonControlClass" />
            </TableCell>
            <TableCell v-if="hasSelection" :class="RowControlCellClass" label="" data-row-control>
              <CheckboxInput :size="Size.Sm" is-skeleton />
            </TableCell>
            <TableCell
              v-for="(column, position) in columns"
              :key="column.key"
              :label="String(column.header)"
              :class="ColumnAlignClass[column.align ?? Align.Start]"
            >
              <SkeletonStateLine is-skeleton :width="skeletonLineWidth(column, index, position)" />
            </TableCell>
          </TableRow>
        </slot>
      </template>
      <template v-else-if="rows.length === 0">
        <TableRow>
          <TableCell :colspan="columnCount()" label="" class="py-8 text-center text-muted-foreground">
            <slot name="emptyContent">{{ emptyText }}</slot>
          </TableCell>
        </TableRow>
      </template>
      <template v-else>
        <!-- Props only, no slot children: a child would redraw every row on each update of the table. -->
        <DataTableRow
          v-for="entry in rows"
          :key="entry.key"
          :row="entry.row"
          :index="entry.index"
          :columns="columns"
          :column-count="columnCount()"
          :detail-id="entry.detailId"
          :is-selected="entry.isSelected"
          :is-selectable="entry.isSelectable"
          :is-expandable="hasExpansion() && entry.isExpandable"
          :is-expanded="entry.isExpanded"
          :has-selection="hasSelection"
          :has-expansion="hasExpansion()"
          :is-clickable="hasRowClick"
          :cell-slot="slots.cell"
          :expanded-slot="slots.expanded"
          @activate="emit('row-click', entry.row, entry.index)"
          @toggle-selected="toggleRow(entry.key, $event)"
          @toggle-expanded="toggleExpanded(entry.key)"
        />
      </template>
    </TableBody>
  </Table>
</template>

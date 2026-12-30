<script lang="ts">
import { SortDirection } from '../../../foundation/selection';
import { Align, CssExtensions } from '../../../foundation/styles';
import type { DataTableColumn } from './DataTable.vue';

/** @internal The `aria-sort` values of a column header. */
const AriaSort = { Ascending: 'ascending', Descending: 'descending', None: 'none' } as const;
</script>

<script setup lang="ts" generic="T">
import { computed } from 'vue';
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-vue-next';
import { TableHeaderCell } from '../table';
import { ColumnAlignClass, SortButtonClass } from './DataTable.variants';

/** Renders one column header of a `DataTable`, with its sort button when the column sorts. */
defineOptions({ name: 'DataTableHeaderCell' });

/** The header label. */
defineSlots<{ default(): unknown }>();

const props = defineProps<{
  readonly column: DataTableColumn<T>;
  /** The direction the table is sorted by this column, `null` while it is not. */
  readonly sortDirection: SortDirection | null;
}>();

const emit = defineEmits<{
  /** Fires when the reader presses the sort button. */
  sort: [];
}>();

const ariaSort = computed(() => {
  if (props.sortDirection === SortDirection.Asc) return AriaSort.Ascending;
  if (props.sortDirection === SortDirection.Desc) return AriaSort.Descending;
  return props.column.isSortable ? AriaSort.None : undefined;
});
</script>

<template>
  <TableHeaderCell
    :aria-sort="ariaSort"
    :style="column.width === undefined ? undefined : { width: CssExtensions.toCss(column.width) }"
    :class="ColumnAlignClass[column.align ?? Align.Start]"
  >
    <button v-if="column.isSortable" type="button" :class="SortButtonClass" @click="emit('sort')">
      <span><slot /></span>
      <ArrowUp v-if="sortDirection === SortDirection.Asc" class="h-3.5 w-3.5" />
      <ArrowDown v-else-if="sortDirection === SortDirection.Desc" class="h-3.5 w-3.5" />
      <ArrowUpDown v-else class="h-3.5 w-3.5 opacity-50" />
    </button>
    <slot v-else />
  </TableHeaderCell>
</template>

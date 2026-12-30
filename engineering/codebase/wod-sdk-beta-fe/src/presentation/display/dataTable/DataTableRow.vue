<script lang="ts">
import { isVNode, toDisplayString, type VNodeChild } from 'vue';
import { Align, Size } from '../../../foundation/styles';
import type { PassedSlot } from '../../../foundation/primitives/slot/SlotOutlet';
import type { DataTableColumn } from './DataTable.vue';

/** @internal Matches a cell holding a row control, which never activates its row. */
const RowControlSelector = '[data-row-control]';

/** A cell value as markup: VNodes mount as they are, everything else as its display string. */
function toCellNode(value: unknown): VNodeChild {
  if (isVNode(value)) return value;
  if (Array.isArray(value) && value.length > 0 && value.every((item) => isVNode(item))) return value as VNodeChild;
  return toDisplayString(value);
}
</script>

<script setup lang="ts" generic="T">
import { computed } from 'vue';
import { ChevronRight } from 'lucide-vue-next';
import { dataAttr, KeyExtensions } from '../../../foundation/dom';
import { useLocale } from '../../../foundation/i18n';
import { cn } from '../../../foundation/styles';
import CheckboxInput from '../../forms/checkboxInput/CheckboxInput.vue';
import { SlotOutlet } from '../../../foundation/primitives/slot/SlotOutlet';
import { TableCell, TableRow } from '../table';
import {
  ClickableRowClass,
  ColumnAlignClass,
  ExpandButtonClass,
  ExpandedIconClass,
  ExpandIconClass,
  RowControlCellClass,
  SelectedRowClass,
} from './DataTable.variants';

/** Renders one row of a `DataTable` and its detail row; redrawn only when its own props change. */
defineOptions({ name: 'DataTableRow' });

const props = defineProps<{
  readonly row: T;
  /** The row's index in `data`, not its position after sorting. */
  readonly index: number;
  readonly columns: ReadonlyArray<DataTableColumn<T>>;
  readonly columnCount: number;
  readonly detailId: string;
  readonly isSelected: boolean;
  readonly isSelectable: boolean;
  readonly isExpandable: boolean;
  readonly isExpanded: boolean;
  readonly hasSelection: boolean;
  readonly hasExpansion: boolean;
  readonly isClickable: boolean;
  readonly cellSlot?: PassedSlot;
  readonly expandedSlot?: PassedSlot;
}>();

const emit = defineEmits<{
  /** Fires when the reader clicks the row, or presses Enter or Space on it. */
  activate: [];
  /** Fires when the reader toggles the row checkbox, with whether the press held Shift. */
  'toggle-selected': [isRange: boolean];
  /** Fires when the reader presses the expand toggle. */
  'toggle-expanded': [];
}>();

const locale = useLocale();

/* Whether the press about to toggle the checkbox held Shift. */
let isShiftPress = false;

function rememberPress(event: MouseEvent): void {
  isShiftPress = event.shiftKey;
}

function toggleSelected(): void {
  const isRange = isShiftPress;
  isShiftPress = false;
  emit('toggle-selected', isRange);
}

function onClick(event: MouseEvent): void {
  if (event.defaultPrevented || (event.target as Element | null)?.closest(RowControlSelector)) return;
  emit('activate');
}

function onKeydown(event: KeyboardEvent): void {
  if (event.target !== event.currentTarget || event.defaultPrevented || !KeyExtensions.isActivation(event)) return;
  event.preventDefault();
  emit('activate');
}

const rowAttrs = computed(() => ({
  ...(props.hasSelection ? { 'aria-selected': props.isSelected, 'data-selected': dataAttr(props.isSelected) } : {}),
  ...(props.isClickable ? { tabindex: 0, onClick, onKeydown } : {}),
}));

const rowClass = computed(() => cn(props.isClickable && ClickableRowClass, props.isSelected && SelectedRowClass));

/** The column's own renderer, then its accessor — the fallback under the `cell` slot. */
function renderCell(column: DataTableColumn<T>): unknown {
  if (column.cell) return column.cell(props.row, props.index);
  if (column.accessor) return column.accessor(props.row);
  return null;
}
</script>

<template>
  <TableRow v-bind="rowAttrs" :class="rowClass">
    <TableCell v-if="hasExpansion" :class="RowControlCellClass" label="" data-row-control>
      <button
        v-if="isExpandable"
        type="button"
        :class="ExpandButtonClass"
        :aria-expanded="isExpanded"
        :aria-controls="isExpanded ? detailId : undefined"
        :aria-label="
          isExpanded
            ? locale.t('DataTable.collapseRow', undefined, 'Hide details')
            : locale.t('DataTable.expandRow', undefined, 'Show details')
        "
        @click="emit('toggle-expanded')"
      >
        <ChevronRight :class="cn(ExpandIconClass, isExpanded && ExpandedIconClass)" />
      </button>
    </TableCell>
    <TableCell
      v-if="hasSelection"
      :class="RowControlCellClass"
      label=""
      data-row-control
      @click.capture="rememberPress"
    >
      <CheckboxInput
        :size="Size.Sm"
        :model-value="isSelected"
        :is-disabled="!isSelectable"
        :aria-label="locale.t('DataTable.selectRow', undefined, 'Select row')"
        @update:model-value="toggleSelected"
      />
    </TableCell>
    <TableCell
      v-for="column in columns"
      :key="column.key"
      :label="String(column.header)"
      :class="ColumnAlignClass[column.align ?? Align.Start]"
    >
      <SlotOutlet :outlet="cellSlot" :args="{ row, column, index }" :fallback="() => toCellNode(renderCell(column))" />
    </TableCell>
  </TableRow>
  <TableRow v-if="isExpandable && isExpanded" :id="detailId" data-detail-row>
    <TableCell :colspan="columnCount" label="" class="bg-muted/30">
      <SlotOutlet :outlet="expandedSlot" :args="{ row, index }" />
    </TableCell>
  </TableRow>
</template>

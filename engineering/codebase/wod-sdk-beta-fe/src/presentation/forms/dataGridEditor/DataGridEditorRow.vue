<script lang="ts">
import type { PassedSlot } from '../../../foundation/primitives/slot/SlotOutlet';
import type { DataGridEditorColumn, DataGridEditorMove } from './DataGridEditorTypes';

/** Defines props for one row of an editable grid. */
export interface DataGridEditorRowProps<T> {
  readonly row: T;

  /** The row's place among the rows, from zero. */
  readonly rowIndex: number;

  readonly columns: ReadonlyArray<DataGridEditorColumn<T>>;

  /** The start of every cell id of the grid. */
  readonly gridId: string;

  /** The column of the cursor while it is on this row, else `null`. */
  readonly activeCol: number | null;

  /** The text under edit in the active cell, or `null` while none is. */
  readonly draft: string | null;

  readonly isCompact: boolean;

  readonly isReadOnly: boolean;

  /** The grid's `cell` slot. A prop: a row handed slot children renders again at every move of the cursor. */
  readonly cellSlot?: PassedSlot;
}

/** Builds the id a grid names its active cell by. */
export function gridCellId(gridId: string, rowIndex: number, colIndex: number): string {
  return `${gridId}-cell-${rowIndex}-${colIndex}`;
}
</script>

<script setup lang="ts" generic="T">
import { h, toDisplayString, type VNodeChild } from 'vue';
import { useLocale } from '../../../foundation/i18n';
import { VisuallyHidden } from '../../../foundation/primitives';
import { Align } from '../../../foundation/styles';
import { SlotOutlet } from '../../../foundation/primitives/slot/SlotOutlet';
import CellEditor from './CellEditor.vue';
import { dataGridCellVariants } from './DataGridEditor.variants';
import { DataGridEditorCellType } from './DataGridEditorTypes';

/* The cells take no `tabindex`: a press on one then focuses the grid, which names its active cell. */
/** Renders one row of a `DataGridEditor`; a cursor that moves over other rows does not render it again. */
defineOptions({ name: 'DataGridEditorRow' });

const props = defineProps<DataGridEditorRowProps<T>>();

const emit = defineEmits<{
  /** Fires when the reader presses a cell, with its column. */
  press: [colIndex: number];
  /** Fires when the reader types in the cell under edit. */
  'update:draft': [text: string];
  /** Fires when the edit is done, with where the cursor goes and the fresh text. */
  commit: [move?: DataGridEditorMove, text?: string];
  /** Fires when the reader drops the edit. */
  cancel: [];
}>();

const locale = useLocale();

/** The text of a cell with no renderer of its own; a listed choice shows its label. */
function cellText(column: DataGridEditorColumn<T>): string {
  const value = column.accessor(props.row);
  const choices = column.type === DataGridEditorCellType.Select ? column.options : undefined;
  return String(choices?.find((choice) => choice.value === value)?.label ?? value ?? '');
}

/** What a cell shows with no `cell` slot, and where the slot renders nothing: the column's text, else its value. */
function cellContent(column: DataGridEditorColumn<T>): VNodeChild {
  if (column.cell) return toDisplayString(column.cell(props.row));
  if (column.type !== DataGridEditorCellType.Boolean) return h('span', { class: 'tabular-nums' }, cellText(column));
  const isTrue = Boolean(column.accessor(props.row));
  const word = isTrue
    ? locale.t('CellEditor.true', undefined, 'true')
    : locale.t('CellEditor.false', undefined, 'false');
  return [h('span', { 'aria-hidden': 'true' }, isTrue ? '✓' : '·'), h(VisuallyHidden, () => word)];
}
</script>

<template>
  <tr role="row" :aria-rowindex="props.rowIndex + 2" class="border-b border-border last:border-b-0">
    <td
      v-for="(column, colIndex) in props.columns"
      :id="gridCellId(props.gridId, props.rowIndex, colIndex)"
      :key="column.key"
      role="gridcell"
      :aria-colindex="colIndex + 1"
      :aria-readonly="props.isReadOnly || column.isEditable === false || undefined"
      :aria-selected="colIndex === props.activeCol || undefined"
      :style="{ textAlign: column.align ?? Align.Start }"
      :class="
        dataGridCellVariants({
          isCompact: props.isCompact,
          isActive: colIndex === props.activeCol,
          isEditable: column.isEditable !== false,
        })
      "
      @click="emit('press', colIndex)"
    >
      <CellEditor
        v-if="props.draft !== null && colIndex === props.activeCol"
        :model-value="props.draft"
        :label="String(column.header)"
        :type="column.type"
        :options="column.options"
        @update:model-value="emit('update:draft', $event)"
        @commit="(move, text) => emit('commit', move, text)"
        @cancel="emit('cancel')"
      />
      <SlotOutlet
        v-else
        :outlet="props.cellSlot"
        :args="{ row: props.row, column, index: props.rowIndex, columnIndex: colIndex }"
        :fallback="() => cellContent(column)"
      />
    </td>
  </tr>
</template>

<script lang="ts">
import { DataGridEditorMove, type DataGridEditorColumn } from './DataGridEditorTypes';
import type { NativeElementAttributes } from '../NativeElementAttributes';

/** Defines props for the editable data grid. */
export interface DataGridEditorProps<T> extends /* @vue-ignore */ NativeElementAttributes {
  /** The columns, in display order. */
  readonly columns: ReadonlyArray<DataGridEditorColumn<T>>;

  /** The rows, owned by the caller. */
  readonly rows: ReadonlyArray<T>;

  /** Returns the stable key of a row, which keeps an open edit on its row while the rows move. */
  readonly getKey: (row: T, index: number) => string | number;

  /** Whether the cells take the tight padding. Default `false`. */
  readonly isCompact?: boolean;

  /** Blocks every interaction. Falls back to the surrounding field's `isDisabled`. */
  readonly isDisabled?: boolean;

  /** Keeps the keyboard cursor but blocks edits. Falls back to the surrounding field's `isReadOnly`. */
  readonly isReadOnly?: boolean;

  /** The grid's id. Default the surrounding field's. */
  readonly id?: string;
}
</script>

<script setup lang="ts" generic="T">
import { computed, nextTick, ref, useTemplateRef, watch, type CSSProperties } from 'vue';
import { AriaAttribute, dataAttr, isRightToLeft, Key, KeyExtensions } from '../../../foundation/dom';
import { useId } from '../../../foundation/identifiers';
import { NumberExtensions } from '../../../foundation/numbers/NumberExtensions';
import { Align, CssExtensions, useRootAttrs } from '../../../foundation/styles';
import { useFieldControl } from '../UseFieldControl';
import { DataGridEditorClass, DataGridEditorTableClass, dataGridHeaderVariants } from './DataGridEditor.variants';
import DataGridEditorRow, { gridCellId } from './DataGridEditorRow.vue';
import { useCellEdit, type CellPosition } from './UseCellEdit';

/** Renders a grid whose cells the arrow keys walk; a click, Enter or F2 edits one in place, Escape drops the edit. */
defineOptions({ name: 'DataGridEditor', inheritAttrs: false });

const props = withDefaults(defineProps<DataGridEditorProps<T>>(), {
  /* Required, yet a caller's value can be missing for a moment: the grid then shows its headings alone. */
  columns: () => [],
  rows: () => [],
  getKey: (row: unknown) => String(row),
  isDisabled: undefined,
  isReadOnly: undefined,
});

const emit = defineEmits<{
  /** Fires when an edit commits, with the row, the column's key and the new value. */
  'row-change': [row: T, colKey: string, value: unknown];
}>();

const slots = defineSlots<{
  /** Replaces a heading. Falls back to the column's `header`. */
  header?(props: { column: DataGridEditorColumn<T> }): unknown;
  /** Replaces a cell that is not under edit. Falls back to the column's `cell`, then to its value. */
  cell?(props: { row: T; column: DataGridEditorColumn<T>; index: number; columnIndex: number }): unknown;
}>();

const gridId = useId('data-grid');
const el = useTemplateRef<HTMLDivElement>('el');
const table = useTemplateRef<HTMLTableElement>('table');

/* The grid takes the focus, so it alone is the field's control: id, name, messages and state. */
const control = useFieldControl(props, { owned: [AriaAttribute.Label, AriaAttribute.LabelledBy], isHost: true });
const { classes } = useRootAttrs(() => DataGridEditorClass);

const active = ref<CellPosition>({ row: 0, col: 0 });

/** Whether Tab is about to carry the keyboard out of the grid. */
let isLeaving = false;

const { isEditing, draft, begin, commit, cancel } = useCellEdit<T>({
  rows: () => props.rows,
  columns: () => props.columns,
  getKey: (row, index) => props.getKey(row, index),
  active,
  isInactive: () => control.isInactive,
  onCommit: (row, columnKey, value) => {
    emit('row-change', row, columnKey, value);
  },
});

const hasCells = computed(() => props.rows.length > 0 && props.columns.length > 0);
const isLastColumn = computed(() => active.value.col === props.columns.length - 1);

/* A cell editor that unmounts drops the keyboard to the page, whatever closed it: the grid takes it back. */
watch(
  isEditing,
  (isOpen) => {
    const hadFocus = table.value?.contains(table.value.ownerDocument.activeElement) ?? false;
    if (!isOpen && hadFocus && !isLeaving) void nextTick(() => table.value?.focus());
  },
  { flush: 'sync' },
);

/** Returns a heading's width and text side. */
function headerStyle({ width, align }: DataGridEditorColumn<T>): CSSProperties {
  return { width: width === undefined ? undefined : CssExtensions.toCss(width), textAlign: align ?? Align.Start };
}

function isActiveCell(row: number, col: number): boolean {
  return active.value.row === row && active.value.col === col;
}

/** Moves the cursor by a number of rows and columns, stopping at the edges, and keeps its cell in view. */
function moveBy(rows: number, cols: number): void {
  active.value = {
    row: NumberExtensions.clamp(active.value.row + rows, 0, props.rows.length - 1),
    col: NumberExtensions.clamp(active.value.col + cols, 0, props.columns.length - 1),
  };
  const cell = document.getElementById(gridCellId(gridId, active.value.row, active.value.col));
  cell?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
}

/** Commits the open edit; one that ends by a key moves the cursor on and keeps the keyboard in the grid. */
function commitEdit(move?: DataGridEditorMove, text?: string): void {
  if (!commit(text)) return;
  if (move === DataGridEditorMove.Next) moveBy(0, 1);
  if (move === DataGridEditorMove.Down) moveBy(1, 0);
}

/** Handles the keys of an open edit: Enter and Tab commit, Escape drops it. */
function onEditKeydown(event: KeyboardEvent): void {
  switch (event.key) {
    case Key.Enter:
      event.preventDefault();
      commitEdit(DataGridEditorMove.Down);
      break;
    case Key.Tab:
      // Backwards, or past the last column, Tab leaves the grid as anywhere on the page.
      if (event.shiftKey || isLastColumn.value) {
        isLeaving = true;
        commitEdit();
        isLeaving = false;
        return;
      }
      event.preventDefault();
      commitEdit(DataGridEditorMove.Next);
      break;
    case Key.Escape:
      event.preventDefault();
      cancel();
      break;
  }
}

/** Handles the keys of the cursor, and reports whether the key was one. */
function moveCursor(key: string): boolean {
  const { next, previous } = KeyExtensions.inlineKeys(isRightToLeft(table.value));
  switch (key) {
    case next:
      moveBy(0, 1);
      return true;
    case previous:
      moveBy(0, -1);
      return true;
    case Key.ArrowDown:
      moveBy(1, 0);
      return true;
    case Key.ArrowUp:
      moveBy(-1, 0);
      return true;
    case Key.Home:
      moveBy(0, -props.columns.length);
      return true;
    case Key.End:
      moveBy(0, props.columns.length);
      return true;
    case Key.Enter:
    case Key.F2:
      begin();
      return true;
    default:
      return false;
  }
}

function onKeydown(event: KeyboardEvent): void {
  if (KeyExtensions.isComposing(event) || event.defaultPrevented || control.isDisabled || !hasCells.value) return;
  if (isEditing.value) onEditKeydown(event);
  // A control inside a cell keeps its own keys.
  else if (event.target === table.value && moveCursor(event.key)) event.preventDefault();
}

/** Moves the cursor to a pressed cell and opens it, unless it is open already. */
function onCellClick(row: number, col: number): void {
  if (control.isDisabled || (isEditing.value && isActiveCell(row, col))) return;
  active.value = { row, col };
  begin();
}

/** The rendered root, which scrolls the table. */
defineExpose({ el });
</script>

<template>
  <!-- The grid role sits on the table: a grid may own rows only, never a table. -->
  <div ref="el" v-bind="control.passthroughAttrs" :class="classes">
    <table
      ref="table"
      role="grid"
      :id="control.id"
      :aria-label="control.ariaLabel"
      :aria-labelledby="control.labelledBy"
      :aria-describedby="control.describedBy"
      :data-invalid="dataAttr(control.isInvalid)"
      :aria-rowcount="props.rows.length + 1"
      :aria-colcount="props.columns.length"
      :tabindex="control.isDisabled ? -1 : 0"
      :aria-disabled="control.isDisabled || undefined"
      :aria-readonly="control.isReadOnly || undefined"
      :aria-activedescendant="hasCells ? gridCellId(gridId, active.row, active.col) : undefined"
      :class="DataGridEditorTableClass"
      @keydown="onKeydown"
    >
      <thead role="rowgroup">
        <tr role="row" :aria-rowindex="1" class="bg-muted/40">
          <th
            v-for="(column, colIndex) in props.columns"
            :key="column.key"
            role="columnheader"
            :aria-colindex="colIndex + 1"
            scope="col"
            :style="headerStyle(column)"
            :class="dataGridHeaderVariants({ isCompact: props.isCompact })"
          >
            <slot name="header" :column="column">{{ column.header }}</slot>
          </th>
        </tr>
      </thead>
      <tbody role="rowgroup">
        <DataGridEditorRow
          v-for="(row, rowIndex) in props.rows"
          :key="props.getKey(row, rowIndex)"
          :row="row"
          :row-index="rowIndex"
          :columns="props.columns"
          :grid-id="gridId"
          :active-col="active.row === rowIndex ? active.col : null"
          :draft="isEditing && active.row === rowIndex ? draft : null"
          :is-compact="props.isCompact"
          :is-read-only="control.isReadOnly"
          :cell-slot="slots.cell"
          @press="onCellClick(rowIndex, $event)"
          @update:draft="draft = $event"
          @commit="commitEdit"
          @cancel="cancel"
        />
      </tbody>
    </table>
  </div>
</template>

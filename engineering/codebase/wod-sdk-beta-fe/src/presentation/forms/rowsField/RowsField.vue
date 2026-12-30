<script lang="ts">
import type { NativeFieldsetAttributes } from '../NativeElementAttributes';

/** Defines one column of the rows: the record key its cells edit and the heading over them. */
export interface RowsFieldColumn {
  /** The record key the column's cells edit; it keys the cell slot. */
  readonly key: string;

  /** The heading over the column, and the label over each cell on phones. */
  readonly header: string;
}

/** Defines one row, as `useFieldArray` lists it. */
export interface RowsFieldRow {
  /** The row's identity, kept while it moves. */
  readonly key: string;

  /** The row's current position in the list. */
  readonly index: number;
}

/** Defines props for the field that edits a list of records, a row of cells each. */
export interface RowsFieldProps extends /* @vue-ignore */ NativeFieldsetAttributes {
  /** The list's legend. */
  readonly label: string;

  /** The columns, left to right. */
  readonly columns: ReadonlyArray<RowsFieldColumn>;

  /** The rows, such as `useFieldArray(form, path).rows`. */
  readonly rows: ReadonlyArray<RowsFieldRow>;

  /** The add control's text. Default `"Add row"`, localized. */
  readonly addLabel?: string;

  /** The remove control's name; `{row}` marks the row's 1-based number. Default `"Remove row {row}"`, localized. */
  readonly removeLabel?: string;

  /** The errors of the list itself, such as too few rows, shown under them. */
  readonly errors?: ReadonlyArray<string>;

  /** Disables the add and remove controls. Falls back to the surrounding field's `isDisabled`. */
  readonly isDisabled?: boolean;

  /** Keeps the rows as they are: none is added or removed. Falls back to the surrounding field's `isReadOnly`. */
  readonly isReadOnly?: boolean;
}
</script>

<script setup lang="ts">
import { computed, nextTick, useTemplateRef, watch, type CSSProperties } from 'vue';
import { Plus, X } from 'lucide-vue-next';
import { useLocaleDefaults } from '../../../foundation/i18n';
import { Icon } from '../../../foundation/icons';
import { Shape, Size, Tone, useRootAttrs } from '../../../foundation/styles';
import Button from '../../actions/button/Button.vue';
import { ButtonVariant } from '../../actions/button/Button.variants';
import { useFieldLocks } from '../UseFieldWiring';

/** Renders a list of records as rows of cells to add and remove; on phones each record stacks in its own box. */
defineOptions({ name: 'RowsField', inheritAttrs: false });

const componentProps = withDefaults(defineProps<RowsFieldProps>(), {
  addLabel: undefined,
  removeLabel: undefined,
  errors: () => [],
  isDisabled: undefined,
  isReadOnly: undefined,
});
const props = useLocaleDefaults(componentProps, 'RowsField', {
  addLabel: 'Add row',
  removeLabel: 'Remove row {row}',
});

const emit = defineEmits<{
  /** Fires when the reader asks for a new row; append a blank record. */
  add: [];

  /** Fires when the reader removes a row, with its index. */
  remove: [index: number];
}>();

defineSlots<{
  /** One cell's input; `label` is its accessible name, the column heading plus the row number. */
  cell(props: { row: RowsFieldRow; column: RowsFieldColumn; label: string }): unknown;
}>();

const locks = useFieldLocks(props);
const root = useTemplateRef<HTMLFieldSetElement>('root');
const addButton = useTemplateRef<{ readonly el: HTMLElement | null }>('addButton');
const { classes, rest } = useRootAttrs(() => 'flex min-w-0 flex-col gap-2');

const isLocked = computed(() => locks.isDisabled || locks.isReadOnly);

/** The columns from `sm` up, then the remove control's; below it each row stacks. */
const gridStyle = computed<CSSProperties>(() => ({
  '--rows-columns': `repeat(${props.columns.length}, minmax(0, 1fr)) auto`,
}));

/* A removed row would take the keyboard with it: the row in its place takes it over, else the add control. */
watch(
  () => props.rows.map((row) => row.key),
  async (keys, previous) => {
    const active = root.value?.ownerDocument.activeElement;
    const index = active ? rowElements().findIndex((row) => row.contains(active)) : -1;
    if (index < 0 || keys.includes(previous[index]!)) return;
    await nextTick();
    const heir = (rowElements()[index]?.lastElementChild as HTMLElement | null | undefined) ?? addButton.value?.el;
    heir?.focus();
  },
);

/** Returns the rendered rows, without those of a list inside a cell. */
function rowElements(): ReadonlyArray<Element> {
  return [...(root.value?.children ?? [])].filter((child) => child.hasAttribute('data-rows-row'));
}

/** Returns the name of a row's remove control. */
function removeName(row: RowsFieldRow): string {
  return props.removeLabel.replace('{row}', String(row.index + 1));
}
</script>

<template>
  <fieldset ref="root" v-bind="rest" :class="classes">
    <legend class="mb-1 text-sm font-medium text-foreground">{{ props.label }}</legend>
    <div
      v-if="props.rows.length"
      data-rows-headings
      class="hidden gap-2 text-xs text-muted-foreground sm:grid sm:[grid-template-columns:var(--rows-columns)]"
      :style="gridStyle"
      aria-hidden="true"
    >
      <span v-for="column in props.columns" :key="column.key">{{ column.header }}</span>
      <span class="w-10" />
    </div>
    <div
      v-for="row in props.rows"
      :key="row.key"
      data-rows-row
      class="flex min-w-0 flex-col gap-2 rounded-md border border-border p-3 sm:grid sm:items-start sm:rounded-none sm:border-0 sm:p-0 sm:[grid-template-columns:var(--rows-columns)]"
      :style="gridStyle"
    >
      <div v-for="column in props.columns" :key="column.key" data-rows-cell class="flex min-w-0 flex-col gap-1">
        <span class="text-xs text-muted-foreground sm:hidden" aria-hidden="true">{{ column.header }}</span>
        <slot name="cell" :row="row" :column="column" :label="`${column.header} ${row.index + 1}`" />
      </div>
      <Button
        :variant="ButtonVariant.Ghost"
        :tone="Tone.Neutral"
        :size="Size.Md"
        :shape="Shape.Square"
        class="self-end sm:self-auto"
        :aria-label="removeName(row)"
        :is-disabled="isLocked"
        @click="emit('remove', row.index)"
      >
        <Icon :icon="X" :size="14" />
      </Button>
    </div>
    <p
      v-for="(message, index) in props.errors"
      :key="index"
      role="alert"
      class="text-sm text-destructive-soft-foreground"
    >
      {{ message }}
    </p>
    <Button
      ref="addButton"
      :variant="ButtonVariant.Outline"
      :tone="Tone.Neutral"
      :size="Size.Sm"
      class="self-start"
      :is-disabled="isLocked"
      @click="emit('add')"
    >
      <template #leading><Icon :icon="Plus" :size="14" /></template>
      {{ props.addLabel }}
    </Button>
  </fieldset>
</template>

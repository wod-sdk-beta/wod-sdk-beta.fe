<script lang="ts">
import { TableRole, TableSection } from './TableContext';
import type { NativeTableHeaderCellAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for a header cell. */
export interface TableHeaderCellProps extends /* @vue-ignore */ NativeTableHeaderCellAttributes {
  /** A row header's stacked label; omit it for the column's header text, `''` for none. Ignored in the head. */
  readonly label?: string;
}

/** @internal The `scope` value that makes a header cell a row header. */
const RowScope = 'row';
</script>

<script setup lang="ts">
import { computed, useAttrs, useTemplateRef } from 'vue';
import { dataAttr } from '../../../foundation/dom';
import { useRootAttrs } from '../../../foundation/styles';
import { stackAttribute, stackRole, useTableContext, useTableSection } from './TableContext';
import { DensityCell, HeaderCellClass, StackedCellClass, StackedColumnHeaderClass } from './Table.variants';

/** Renders a `th` column header in a `Table`, padded to the root density. */
defineOptions({ name: 'TableHeaderCell', inheritAttrs: false });

/** The header cell content. */
defineSlots<{ default(): unknown }>();

const props = withDefaults(defineProps<TableHeaderCellProps>(), { label: undefined });

const attrs = useAttrs();
const el = useTemplateRef<HTMLTableCellElement>('el');
const table = useTableContext();
const isInHead = useTableSection() === TableSection.Head;

/* A stacked row header lays out like any body cell. */
const { classes, rest } = useRootAttrs(() => [
  DensityCell[table.density],
  HeaderCellClass,
  isInHead ? StackedColumnHeaderClass : StackedCellClass,
]);

/* The restated role follows the scope a caller may set. */
const role = computed(() => stackRole(table, attrs.scope === RowScope ? TableRole.RowHeader : TableRole.ColumnHeader));

const label = computed(() => (isInHead ? undefined : props.label || undefined));
const isLabelFixed = computed(() => !isInHead && props.label !== undefined);

defineExpose({ el });
</script>

<template>
  <th
    ref="el"
    scope="col"
    :role="role"
    :data-stack="stackAttribute(table)"
    :data-label="label"
    :data-fixed-label="dataAttr(isLabelFixed)"
    v-bind="rest"
    :class="classes"
  >
    <slot />
  </th>
</template>

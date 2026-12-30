<script lang="ts">
import { TableRole } from './TableContext';
import type { NativeTableCellAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for a body or footer cell. */
export interface TableCellProps extends /* @vue-ignore */ NativeTableCellAttributes {
  /** The stacked label; omit it for the column's header text, `''` for none. Set it to render on the server. */
  readonly label?: string;
}
</script>

<script setup lang="ts">
import { useTemplateRef } from 'vue';
import { dataAttr } from '../../../foundation/dom';
import { useRootAttrs } from '../../../foundation/styles';
import { useSkeletonState } from '../../feedback/skeletonState/SkeletonStateContext';
import { SkeletonStateLine } from '../../feedback/skeletonState/SkeletonStateLine';
import { stackAttribute, stackRole, useTableContext } from './TableContext';
import { DensityCell, StackedCellClass } from './Table.variants';

/** Renders a `td` in a `Table`, padded to the root density. */
defineOptions({ name: 'TableCell', inheritAttrs: false });

/** The cell content. */
defineSlots<{ default(): unknown }>();

const props = withDefaults(defineProps<TableCellProps>(), { label: undefined });

const el = useTemplateRef<HTMLTableCellElement>('el');
const table = useTableContext();

/* In a `DataRegion` first load, plain text turns into a bar, an empty cell draws one, components draw their own. */
const skeleton = useSkeletonState();

const { classes, rest } = useRootAttrs(() => [DensityCell[table.density], 'align-middle', StackedCellClass]);

/* In the template `data-fixed-label` keeps the table from replacing a caller's label with the header text. */
defineExpose({ el });
</script>

<template>
  <td
    ref="el"
    :role="stackRole(table, TableRole.Cell)"
    :data-stack="stackAttribute(table)"
    :data-label="props.label || undefined"
    :data-fixed-label="dataAttr(props.label !== undefined)"
    v-bind="rest"
    :class="classes"
  >
    <SkeletonStateLine v-if="skeleton.isSkeleton.value" is-skeleton :is-text="false"><slot /></SkeletonStateLine>
    <slot v-else />
  </td>
</template>

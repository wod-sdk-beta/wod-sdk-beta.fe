<script lang="ts">
import { TableRole, TableSection } from './TableContext';
import { TableHeadVariant } from './Table.variants';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for the header section. */
export interface TableHeadProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The typography treatment for the header row. Default `uppercase`. */
  readonly headVariant?: TableHeadVariant;
}
</script>

<script setup lang="ts">
import { provide, useTemplateRef } from 'vue';
import { useRootAttrs } from '../../../foundation/styles';
import { TableSectionKey, stackAttribute, stackRole, useTableContext } from './TableContext';
import {
  HeadClass,
  HeadVariantClass,
  StackedHeadClass,
  StackedPassiveHeaderClass,
  StickyHeadClass,
} from './Table.variants';

/** Renders the `thead` section of a `Table`, holding its header row. */
defineOptions({ name: 'TableHead', inheritAttrs: false });

/** The header rows. */
defineSlots<{ default(): unknown }>();

const props = withDefaults(defineProps<TableHeadProps>(), {
  headVariant: TableHeadVariant.Uppercase,
});

const el = useTemplateRef<HTMLTableSectionElement>('el');

const table = useTableContext();
provide(TableSectionKey, TableSection.Head);

const { classes, rest } = useRootAttrs(() => [
  HeadClass,
  table.hasStickyHeader && StickyHeadClass,
  StackedHeadClass,
  StackedPassiveHeaderClass,
  HeadVariantClass[props.headVariant],
]);

defineExpose({ el });
</script>

<template>
  <thead
    ref="el"
    :role="stackRole(table, TableRole.RowGroup)"
    :data-stack="stackAttribute(table)"
    v-bind="rest"
    :class="classes"
  >
    <slot />
  </thead>
</template>

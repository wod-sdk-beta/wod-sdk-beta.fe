<script lang="ts">
import { TableRole, TableSection } from './TableContext';
</script>

<script setup lang="ts">
import { provide, useTemplateRef } from 'vue';
import { useRootAttrs } from '../../../foundation/styles';
import { TableSectionKey, stackAttribute, stackRole, useTableContext } from './TableContext';
import { FooterClass } from './Table.variants';

/** Renders the `tfoot` section of a `Table`, for summary rows under the body. */
defineOptions({ name: 'TableFooter', inheritAttrs: false });

/** The footer rows. */
defineSlots<{ default(): unknown }>();

const el = useTemplateRef<HTMLTableSectionElement>('el');
const table = useTableContext();
provide(TableSectionKey, TableSection.Foot);

const { classes, rest } = useRootAttrs(() => FooterClass);

defineExpose({ el });
</script>

<template>
  <tfoot
    ref="el"
    :role="stackRole(table, TableRole.RowGroup)"
    :data-stack="stackAttribute(table)"
    v-bind="rest"
    :class="classes"
  >
    <slot />
  </tfoot>
</template>

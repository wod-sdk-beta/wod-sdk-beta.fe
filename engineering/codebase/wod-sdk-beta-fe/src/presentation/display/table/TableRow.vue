<script lang="ts">
import { TableRole } from './TableContext';
</script>

<script setup lang="ts">
import { useTemplateRef } from 'vue';
import { useRootAttrs } from '../../../foundation/styles';
import { stackAttribute, stackRole, useTableContext, useTableSection } from './TableContext';
import { RowClass, StackedRowClass } from './Table.variants';

/** Renders a `tr` in a `Table`; `data-selected` tints it with the selection fill. */
defineOptions({ name: 'TableRow', inheritAttrs: false });

/** The row cells. */
defineSlots<{ default(): unknown }>();

const el = useTemplateRef<HTMLTableRowElement>('el');
const table = useTableContext();
const section = useTableSection();

const { classes, rest } = useRootAttrs(() => [RowClass, StackedRowClass[section]]);

defineExpose({ el });
</script>

<template>
  <tr
    ref="el"
    :role="stackRole(table, TableRole.Row)"
    :data-stack="stackAttribute(table)"
    v-bind="rest"
    :class="classes"
  >
    <slot />
  </tr>
</template>

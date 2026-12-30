<script lang="ts">
import { TableRole, TableSection } from './TableContext';
</script>

<script setup lang="ts">
import { provide, useTemplateRef } from 'vue';
import { useRootAttrs } from '../../../foundation/styles';
import { TableSectionKey, stackAttribute, stackRole, useTableContext } from './TableContext';
import { BodyClass, HoverableBodyClass, StripedBodyClass } from './Table.variants';

/** Renders the `tbody` of a `Table`, picking up striping and hover from the root. */
defineOptions({ name: 'TableBody', inheritAttrs: false });

/** The body rows. */
defineSlots<{ default(): unknown }>();

const el = useTemplateRef<HTMLTableSectionElement>('el');
const table = useTableContext();
provide(TableSectionKey, TableSection.Body);

const { classes, rest } = useRootAttrs(() => [
  BodyClass,
  table.isStriped && StripedBodyClass,
  table.isHoverable && HoverableBodyClass,
]);

defineExpose({ el });
</script>

<template>
  <tbody
    ref="el"
    :role="stackRole(table, TableRole.RowGroup)"
    :data-stack="stackAttribute(table)"
    v-bind="rest"
    :class="classes"
  >
    <slot />
  </tbody>
</template>

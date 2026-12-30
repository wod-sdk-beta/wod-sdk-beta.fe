<script lang="ts">
/** Defines props for the menu heading; it declares none. */
export type MenuLabelProps = Record<string, never>;
</script>

<script setup lang="ts">
import { useTemplateRef } from 'vue';
import { useRootAttrs } from '../../../foundation/styles';
import { menuLabelVariants } from './Menu.variants';

/** Renders a standalone heading row inside a menu — no `role`, purely visual. */
defineOptions({ name: 'MenuLabel', inheritAttrs: false });

/** The heading text. */
defineSlots<{ default(): unknown }>();

const el = useTemplateRef<HTMLDivElement>('el');
const { classes, rest } = useRootAttrs(() => menuLabelVariants());

defineExpose({ el });
</script>

<template>
  <div ref="el" v-bind="rest" :class="classes"><slot /></div>
</template>

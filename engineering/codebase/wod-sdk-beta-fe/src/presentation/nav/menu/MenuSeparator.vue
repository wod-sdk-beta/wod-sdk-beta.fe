<script lang="ts">
/** Defines props for the menu rule; it declares none. */
export type MenuSeparatorProps = Record<string, never>;
</script>

<script setup lang="ts">
import { useTemplateRef } from 'vue';
import { useRootAttrs } from '../../../foundation/styles';
import { menuSeparatorVariants } from './Menu.variants';

/** Renders the hairline rule between menu sections. */
defineOptions({ name: 'MenuSeparator', inheritAttrs: false });

const el = useTemplateRef<HTMLDivElement>('el');
const { classes, rest } = useRootAttrs(() => menuSeparatorVariants());

defineExpose({ el });
</script>

<template>
  <div ref="el" role="separator" v-bind="rest" :class="classes" />
</template>

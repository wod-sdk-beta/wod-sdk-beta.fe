<script lang="ts">
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for the menu rule; it declares none. */
// eslint-disable-next-line @typescript-eslint/no-empty-object-type -- the public name of the attributes it takes.
export interface MenuSeparatorProps extends /* @vue-ignore */ NativeElementAttributes {}
</script>

<script setup lang="ts">
import { useTemplateRef } from 'vue';
import { useRootAttrs } from '../../../foundation/styles';
import { menuSeparatorVariants } from './Menu.variants';

/** Renders the hairline rule between menu sections. */
defineOptions({ name: 'MenuSeparator', inheritAttrs: false });

defineProps<MenuSeparatorProps>();

const el = useTemplateRef<HTMLDivElement>('el');
const { classes, rest } = useRootAttrs(() => menuSeparatorVariants());

defineExpose({ el });
</script>

<template>
  <div ref="el" role="separator" v-bind="rest" :class="classes" />
</template>

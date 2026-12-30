<script lang="ts">
/* No props of its own: every attribute falls through. */
</script>

<script setup lang="ts">
import { useTemplateRef } from 'vue';
import { useRootAttrs } from '../../../foundation/styles';
import { CaptionClass } from './Table.variants';

/** Renders the `caption` of a `Table`, placed below the grid. */
defineOptions({ name: 'TableCaption', inheritAttrs: false });

/** The caption copy. */
defineSlots<{ default(): unknown }>();

const el = useTemplateRef<HTMLTableCaptionElement>('el');

const { classes, rest } = useRootAttrs(() => CaptionClass);

defineExpose({ el });
</script>

<template>
  <caption ref="el" v-bind="rest" :class="classes">
    <slot />
  </caption>
</template>

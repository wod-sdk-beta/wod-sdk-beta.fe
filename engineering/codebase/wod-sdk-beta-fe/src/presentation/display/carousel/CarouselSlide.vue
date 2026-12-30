<script lang="ts">
/* eslint-disable-next-line @typescript-eslint/no-empty-object-type -- exported name; every attribute falls through */
export interface CarouselSlideProps {}
</script>

<script setup lang="ts">
import { useTemplateRef } from 'vue';
import { useRootAttrs } from '../../../foundation/styles';

/** Renders one slide's content box. */
defineOptions({ name: 'CarouselSlide', inheritAttrs: false });

/** The slide content. */
defineSlots<{ default(): unknown }>();

const el = useTemplateRef<HTMLDivElement>('el');
const { classes, rest } = useRootAttrs(() => 'h-full w-full');

defineExpose({ el });
</script>

<template>
  <div ref="el" v-bind="rest" :class="classes"><slot /></div>
</template>

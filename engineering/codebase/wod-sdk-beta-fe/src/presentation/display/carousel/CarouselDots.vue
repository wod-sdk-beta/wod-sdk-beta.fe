<script lang="ts">
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/* eslint-disable-next-line @typescript-eslint/no-empty-object-type -- exported name; every attribute falls through */
export interface CarouselDotsProps extends /* @vue-ignore */ NativeElementAttributes {}
</script>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';
import { useRootAttrs } from '../../../foundation/styles';
import { useCarouselContext } from './CarouselContext';
import CarouselDot from './CarouselDot.vue';

/** Renders the pagination dot row, one dot per slide. */
defineOptions({ name: 'CarouselDots', inheritAttrs: false });

defineProps<CarouselDotsProps>();

const el = useTemplateRef<HTMLDivElement>('el');
const carousel = useCarouselContext();

const slideIndexes = computed(() => Array.from({ length: carousel.count }, (_unused, index) => index));

const { classes, rest } = useRootAttrs(() => 'mt-3 flex items-center justify-center gap-1.5');

defineExpose({ el });
</script>

<template>
  <div ref="el" v-bind="rest" :class="classes">
    <CarouselDot v-for="slideIndex in slideIndexes" :key="slideIndex" :slide-index="slideIndex" />
  </div>
</template>

<script lang="ts">
import { CarouselNavDirection } from './Carousel.variants';
</script>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';
import CarouselNavButton from './CarouselNavButton.vue';
import type { CarouselNavButtonProps } from './CarouselContext';

/** Renders the step-forward arrow. */
defineOptions({ name: 'CarouselNext', inheritAttrs: false });

/** Overrides the chevron. */
defineSlots<{ default(): unknown }>();

const props = defineProps<CarouselNavButtonProps>();

const button = useTemplateRef<InstanceType<typeof CarouselNavButton>>('button');
const el = computed(() => button.value?.el ?? null);

defineExpose({ el });
</script>

<template>
  <CarouselNavButton ref="button" v-bind="$attrs" :variant="props.variant" :direction="CarouselNavDirection.Next">
    <template v-if="$slots.default" #default><slot /></template>
  </CarouselNavButton>
</template>

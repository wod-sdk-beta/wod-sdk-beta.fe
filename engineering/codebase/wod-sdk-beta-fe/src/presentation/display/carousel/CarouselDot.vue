<script lang="ts">
import type { NativeButtonAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for one pagination dot. */
export interface CarouselDotProps extends /* @vue-ignore */ NativeButtonAttributes {
  /** The slide this dot jumps to. */
  readonly slideIndex: number;
}
</script>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';
import { useLocale } from '../../../foundation/i18n';
import { useRootAttrs } from '../../../foundation/styles';
import { useCarouselContext } from './CarouselContext';
import { CarouselDotClass } from './Carousel.variants';

/** Renders one pagination dot that jumps to its slide. */
defineOptions({ name: 'CarouselDot', inheritAttrs: false });

const props = defineProps<CarouselDotProps>();

const locale = useLocale();
const el = useTemplateRef<HTMLButtonElement>('el');
const carousel = useCarouselContext();

const isActive = computed(() => carousel.index === props.slideIndex);

/** Runs after the caller's `click`, which `rest` binds first; a prevented default holds the slide. */
function onClick(event: MouseEvent): void {
  if (event.defaultPrevented) return;
  carousel.setIndex(props.slideIndex);
}

const { classes, rest } = useRootAttrs(() => [
  CarouselDotClass.Root,
  isActive.value ? CarouselDotClass.Active : CarouselDotClass.Idle,
]);

defineExpose({ el });
</script>

<template>
  <button
    ref="el"
    type="button"
    :aria-label="locale.t('CarouselDot.goToSlide', { index: slideIndex + 1 }, 'Go to slide {index}')"
    :aria-current="isActive || undefined"
    v-bind="rest"
    :class="classes"
    @click="onClick"
  />
</template>

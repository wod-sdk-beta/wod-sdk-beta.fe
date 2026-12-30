<script lang="ts">
import type { CarouselNavButtonProps } from './CarouselContext';
import { CarouselNavDirection, CarouselNavVariant } from './Carousel.variants';

/** Defines props for one carousel arrow. */
export interface CarouselNavArrowProps extends CarouselNavButtonProps {
  /** Which way the arrow steps. */
  readonly direction: CarouselNavDirection;
}
</script>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';
import { ChevronLeft, ChevronRight } from 'lucide-vue-next';
import { useLocale } from '../../../foundation/i18n';
import { Icon } from '../../../foundation/icons';
import { useRootAttrs } from '../../../foundation/styles';
import { useCarouselContext } from './CarouselContext';
import { carouselNavVariants } from './Carousel.variants';

/** Renders a step arrow of the carousel, behind `CarouselPrev` and `CarouselNext`. */
defineOptions({ name: 'CarouselNavButton', inheritAttrs: false });

/** Overrides the chevron. */
defineSlots<{ default(): unknown }>();

const props = withDefaults(defineProps<CarouselNavArrowProps>(), { variant: CarouselNavVariant.Surface });

const locale = useLocale();
const el = useTemplateRef<HTMLButtonElement>('el');
const carousel = useCarouselContext();

const isPrev = computed(() => props.direction === CarouselNavDirection.Prev);
/** One slide, or none yet, has nowhere to go, looping or not; past an edge only an unlooped carousel stops. */
const isSingle = computed(() => carousel.count <= 1);
const isDisabled = computed(
  () => isSingle.value || (!carousel.canLoop && carousel.index === (isPrev.value ? 0 : carousel.count - 1)),
);

/** Runs after the caller's `click`, which `rest` binds first; a prevented default holds the slide. */
function onClick(event: MouseEvent): void {
  if (event.defaultPrevented) return;
  if (isPrev.value) carousel.prev();
  else carousel.next();
}

const { classes, rest } = useRootAttrs(() =>
  carouselNavVariants({
    variant: props.variant,
    controls: carousel.controls,
    isDisabled: isDisabled.value,
    direction: props.direction,
  }),
);

defineExpose({ el });
</script>

<template>
  <button
    ref="el"
    type="button"
    :aria-label="
      locale.t(
        isPrev ? 'CarouselPrev.previousSlide' : 'CarouselNext.nextSlide',
        undefined,
        isPrev ? 'Previous slide' : 'Next slide',
      )
    "
    :disabled="isDisabled"
    :inert="isSingle || undefined"
    v-bind="rest"
    :class="classes"
    @click="onClick"
  >
    <slot><Icon :icon="isPrev ? ChevronLeft : ChevronRight" :size="16" class="rtl:-scale-x-100" /></slot>
  </button>
</template>

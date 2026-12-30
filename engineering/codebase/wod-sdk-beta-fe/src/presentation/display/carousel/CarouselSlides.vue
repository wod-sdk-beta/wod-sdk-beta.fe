<script lang="ts">
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/* eslint-disable-next-line @typescript-eslint/no-empty-object-type -- an exported name; the slides come in the slot */
export interface CarouselSlidesProps extends /* @vue-ignore */ NativeElementAttributes {}
</script>

<script setup lang="ts">
import { computed, onMounted, onUpdated, useSlots, useTemplateRef, type VNode } from 'vue';
import { useLocale } from '../../../foundation/i18n';
import { renderableChildren } from '../../../foundation/primitives';
import { useRootAttrs } from '../../../foundation/styles';
import { CarouselTrackClass } from './Carousel.variants';
import { useCarouselContext } from './CarouselContext';

/** Renders the sliding track, wrapping each child in its own `role="group"` slide frame. */
defineOptions({ name: 'CarouselSlides', inheritAttrs: false });

defineProps<CarouselSlidesProps>();

/** The slides. */
defineSlots<{ default(): unknown }>();

const locale = useLocale();
const slots = useSlots();
const el = useTemplateRef<HTMLDivElement>('el');
const carousel = useCarouselContext();

/** The child count of the latest render. A plain `let`: it is written while rendering, so it must not be reactive. */
let renderedCount = 0;

/** A function, not a `computed`: each render calls the slot again, so `v-for` gets fresh vnodes. */
function slideChildren(): Array<VNode> {
  const children = renderableChildren(slots.default?.());
  renderedCount = children.length;
  return children;
}

/** Publishes the rendered count after each render, the only time the slot may have changed. */
function syncCount(): void {
  carousel.setCount(renderedCount);
}

onMounted(syncCount);
onUpdated(syncCount);

const { classes, rest } = useRootAttrs(() => CarouselTrackClass);

const trackStyle = computed(() => ({ '--carousel-index': carousel.index }));

defineExpose({ el });
</script>

<template>
  <div ref="el" :aria-live="carousel.isRotating ? 'off' : 'polite'" v-bind="rest" :class="classes" :style="trackStyle">
    <!-- The one-item `v-for` calls the slot once per render and keeps `length` as the live child count. -->
    <template v-for="(children, hoist) in [slideChildren()]" :key="hoist">
      <div
        v-for="(child, slideIndex) in children"
        :key="child.key ?? slideIndex"
        role="group"
        :aria-roledescription="locale.t('CarouselSlides.slide', undefined, 'slide')"
        :aria-label="
          locale.t(
            'CarouselSlides.position',
            { index: slideIndex + 1, total: carousel.count || children.length },
            '{index} of {total}',
          )
        "
        :aria-hidden="slideIndex !== carousel.index || undefined"
        :inert="slideIndex !== carousel.index || undefined"
        class="w-full shrink-0"
      >
        <component :is="child" />
      </div>
    </template>
  </div>
</template>

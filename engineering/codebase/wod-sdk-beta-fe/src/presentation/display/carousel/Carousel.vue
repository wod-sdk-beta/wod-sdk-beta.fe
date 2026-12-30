<script lang="ts">
import { CarouselControls } from './Carousel.variants';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for the carousel. */
export interface CarouselProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The controlled active slide index. */
  readonly index?: number;

  /** The uncontrolled initial slide index. Default `0`. */
  readonly defaultIndex?: number;

  /** The wrap-around state. Default `false`. */
  readonly canLoop?: boolean;

  /** The auto-advance interval in ms. Omit to disable. */
  readonly autoPlayMs?: number;

  /** The localized name of the pause button. It stays the same while paused; `aria-pressed` carries the state. */
  readonly pauseLabel?: string;

  /** The slide count, which outranks the number of rendered slides. */
  readonly slideCount?: number;

  /** When `CarouselPrev` / `CarouselNext` show: always, or on hover and focus within. Default `always`. */
  readonly controls?: CarouselControls;
}
</script>

<script setup lang="ts">
import { computed, onMounted, provide, ref, useTemplateRef, watch, watchEffect } from 'vue';
import { useReducedMotion } from '../../../foundation/device';
import { useIsDocumentVisible } from '../../../foundation/dom';
import { useLocaleDefaults } from '../../../foundation/i18n';
import { NumberExtensions } from '../../../foundation/numbers/NumberExtensions';
import { useControlled } from '../../../foundation/state';
import { useRootAttrs } from '../../../foundation/styles';
import MotionPauseButton from '../MotionPauseButton.vue';
import { CarouselKey, type CarouselContextValue } from './CarouselContext';

/** Renders the carousel root, which owns the index, the slide count and the auto-play pause. */
defineOptions({ name: 'Carousel', inheritAttrs: false });

/** The viewport, nav buttons and dots. */
defineSlots<{ default(): unknown }>();

const componentProps = withDefaults(defineProps<CarouselProps>(), {
  index: undefined,
  defaultIndex: 0,
  canLoop: false,
  autoPlayMs: undefined,
  slideCount: undefined,
  controls: CarouselControls.Always,
});
const props = useLocaleDefaults(componentProps, 'Carousel', {
  pauseLabel: 'Pause slides',
});

const emit = defineEmits<{
  /** Fires when another slide comes on screen: the reader, auto-play or a removed slide moved it. */
  'update:index': [index: number];
}>();

const el = useTemplateRef<HTMLDivElement>('el');

const controlledIndex = useControlled<number>({
  controlled: () => props.index,
  default: props.defaultIndex,
  onChange: (next) => emit('update:index', next),
});
const { value: activeIndex, setValue: setIndexState } = controlledIndex;

/** The number of slides `CarouselSlides` rendered. */
const renderedCount = ref(0);
const count = computed(() => props.slideCount ?? renderedCount.value);

/** The slide on screen: the index, or the nearest slide while it points past the ones there are. */
const shownIndex = computed(() =>
  count.value > 0 ? NumberExtensions.clamp(activeIndex.value, 0, count.value - 1) : activeIndex.value,
);
const isPaused = ref(false);
const isPointerPaused = ref(false);
const isFocusPaused = ref(false);
const isMounted = ref(false);
const reducedMotion = useReducedMotion();
const isDocumentVisible = useIsDocumentVisible();
onMounted(() => {
  isMounted.value = true;
});

/** Whether anything holds the auto-play. */
const isHeld = computed(() => isPaused.value || isPointerPaused.value || isFocusPaused.value);

/** Whether a step forward reaches another slide. */
const canAdvance = computed(() => count.value > 1 && (props.canLoop || shownIndex.value < count.value - 1));

/** Whether auto-play moves the slides now. */
const isRotating = computed(
  () =>
    (props.autoPlayMs ?? 0) > 0 && !reducedMotion.value && isDocumentVisible.value && !isHeld.value && canAdvance.value,
);

// The last count above zero, so slides cleared and refilled shorter still count as removed.
let slidesBefore = count.value;

/* A removed slide takes an uncontrolled carousel to the last one left; the owner moves a controlled one. */
watch(count, (total) => {
  if (total === 0) return;
  // An index no slide has reached yet was not removed; it stays and waits for its slide.
  const isRemoved = activeIndex.value >= total && activeIndex.value < slidesBefore;
  slidesBefore = total;
  if (isRemoved && !controlledIndex.isControlled) setIndexState(total - 1);
});

function setCount(next: number): void {
  renderedCount.value = next;
}

function setIndex(target: number): void {
  const total = count.value;
  if (total === 0) return;
  const slide = props.canLoop ? ((target % total) + total) % total : NumberExtensions.clamp(target, 0, total - 1);
  // A choice of the slide on screen leaves an index that points past the slides as it is.
  if (slide !== shownIndex.value) setIndexState(slide);
}

function prev(): void {
  setIndex(shownIndex.value - 1);
}

function next(): void {
  setIndex(shownIndex.value + 1);
}

function setPaused(value: boolean): void {
  isPaused.value = value;
}

/* The index is read up front, so a step by the reader gives the next slide its whole time. */
watchEffect((onCleanup) => {
  void shownIndex.value;
  if (!isMounted.value || !isRotating.value) return;
  const handle = window.setInterval(next, props.autoPlayMs);
  onCleanup(() => window.clearInterval(handle));
});

/* Live getters, so index, count and pause reach every mounted part. */
provide<CarouselContextValue>(CarouselKey, {
  get index() {
    return shownIndex.value;
  },
  setIndex,
  get count() {
    return count.value;
  },
  setCount,
  get canLoop() {
    return props.canLoop;
  },
  prev,
  next,
  get isPaused() {
    return isHeld.value;
  },
  setPaused,
  get autoPlayMs() {
    return props.autoPlayMs;
  },
  get isRotating() {
    return isRotating.value;
  },
  get controls() {
    return props.controls;
  },
});

/* `group/carousel` is what a hover-revealed arrow listens to; a caller's own `group` stays theirs. */
const { classes, rest } = useRootAttrs(() => 'group/carousel relative');

defineExpose({ el });
</script>

<template>
  <div
    ref="el"
    v-bind="rest"
    :class="classes"
    @mouseenter="isPointerPaused = true"
    @mouseleave="isPointerPaused = false"
    @focusin="isFocusPaused = true"
    @focusout="isFocusPaused = el?.contains($event.relatedTarget as Node) ?? false"
  >
    <MotionPauseButton
      v-if="props.autoPlayMs && !reducedMotion"
      :model-value="isPaused"
      :label="props.pauseLabel"
      class="mb-2"
      @update:model-value="setPaused"
    />
    <slot />
  </div>
</template>

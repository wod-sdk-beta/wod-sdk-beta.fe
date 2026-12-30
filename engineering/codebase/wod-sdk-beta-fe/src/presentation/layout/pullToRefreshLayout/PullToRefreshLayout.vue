<script lang="ts">
import { Size } from '../../../foundation/styles';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for a pull-to-refresh wrapper. */
export interface PullToRefreshLayoutProps extends /* @vue-ignore */ NativeElementAttributes {
  /** Refreshes the content; the indicator stays until the returned promise settles. */
  readonly onRefresh: () => Promise<void> | void;

  /** The pull distance that triggers a refresh, in px. Default 60. */
  readonly threshold?: number;

  /** The furthest the content follows the pointer, in px. Default 120. */
  readonly maxPull?: number;

  /** Whether the gesture is off. Default `false`. */
  readonly isDisabled?: boolean;
}

/** @internal The button of a primary press: the left mouse button, a finger or a pen tip. */
const PrimaryButton = 0;
</script>

<script setup lang="ts">
import {
  callWithAsyncErrorHandling,
  computed,
  ErrorCodes,
  getCurrentInstance,
  onBeforeUnmount,
  onMounted,
  ref,
  useTemplateRef,
  watch,
} from 'vue';
import { NumberExtensions } from '../../../foundation/numbers/NumberExtensions';
import { useLocale } from '../../../foundation/i18n';
import { cn, useRootAttrs } from '../../../foundation/styles';
import { Announce, Politeness } from '../../../foundation/primitives';
import Spinner from '../../feedback/spinner/Spinner.vue';
import { SpinnerTone } from '../../feedback/spinner/Spinner.variants';

/** Renders a scroll area that refreshes when pulled down from its top past `threshold`. */
defineOptions({ name: 'PullToRefreshLayout', inheritAttrs: false });

defineSlots<{
  /** The scrollable content. */
  default(): unknown;
}>();

const props = withDefaults(defineProps<PullToRefreshLayoutProps>(), {
  threshold: 60,
  maxPull: 120,
  isDisabled: false,
});

const { classes, rest } = useRootAttrs(() => 'relative h-full overflow-y-auto');
const el = useTemplateRef<HTMLDivElement>('el');
const instance = getCurrentInstance();
const locale = useLocale();

const startY = ref<number | null>(null);
const pull = ref(0);
const isRefreshing = ref(false);

const hasReached = computed(() => pull.value >= props.threshold);

function onPointerDown(e: PointerEvent): void {
  if (props.isDisabled || isRefreshing.value || e.button !== PrimaryButton) return;
  const node = el.value;
  if (!node || node.scrollTop > 0) return;
  startY.value = e.clientY;
}

function onPointerMove(e: PointerEvent): void {
  if (startY.value == null) return;
  // A release outside the container that nothing reported abandons the gesture.
  if (e.buttons === 0) {
    startY.value = null;
    pull.value = 0;
    return;
  }
  const dy = e.clientY - startY.value;
  if (dy < 0) {
    pull.value = 0;
    return;
  }
  // The content resists past the threshold.
  const eased = dy < props.threshold ? dy : props.threshold + (dy - props.threshold) * 0.4;
  pull.value = Math.min(props.maxPull, eased);
}

async function onPointerUp(): Promise<void> {
  if (startY.value == null) return;
  const didReach = !props.isDisabled && hasReached.value;
  startY.value = null;
  if (didReach) {
    isRefreshing.value = true;
    pull.value = props.threshold;
    try {
      await props.onRefresh();
    } finally {
      isRefreshing.value = false;
      pull.value = 0;
    }
  } else {
    pull.value = 0;
  }
}

/* A native vertical pan cancels the pointer, so a pull from the top claims its `touchmove`. */
function onTouchMove(e: TouchEvent): void {
  const node = el.value;
  if (!node || startY.value == null || !e.cancelable) return;
  if (node.scrollTop > 0) return;
  const touch = e.touches[0];
  if (!touch) return;
  if (touch.clientY - startY.value > 0) e.preventDefault();
}

onMounted(() => {
  el.value?.addEventListener('touchmove', onTouchMove, { passive: false });
});

onBeforeUnmount(() => {
  el.value?.removeEventListener('touchmove', onTouchMove);
});

/** Finishes the gesture on a release outside the container, while anything is pulled. */
watch(pull, (value, _previous, onCleanup) => {
  if (value === 0) return;
  // Run as the template's own handlers are, so a failed `onRefresh` reaches the app's error handler from here too.
  const finish = (): void => {
    callWithAsyncErrorHandling(onPointerUp, instance, ErrorCodes.NATIVE_EVENT_HANDLER);
  };
  window.addEventListener('pointerup', finish);
  window.addEventListener('pointercancel', finish);
  onCleanup(() => {
    window.removeEventListener('pointerup', finish);
    window.removeEventListener('pointercancel', finish);
  });
});

const indicatorStyle = computed(() => ({
  height: `${pull.value}px`,
  transition: startY.value == null ? 'height 200ms ease-out' : 'none',
}));

const contentStyle = computed(() => ({
  transform: `translateY(${pull.value}px)`,
  transition: startY.value == null ? 'transform 200ms ease-out' : 'none',
}));

const spinnerScaleStyle = computed(() => ({
  transform: `scale(${NumberExtensions.clampFraction(pull.value / props.threshold)})`,
}));

const spinnerWrapClasses = computed(() =>
  cn('transition-opacity', isRefreshing.value || hasReached.value ? 'opacity-100' : 'opacity-60'),
);

defineExpose({ el });
</script>

<template>
  <div
    ref="el"
    v-bind="rest"
    :class="classes"
    @pointerdown="onPointerDown"
    @pointermove="onPointerMove"
    @pointerup="onPointerUp"
    @pointercancel="onPointerUp"
  >
    <div
      aria-hidden="true"
      class="pointer-events-none absolute inset-x-0 top-0 z-raised flex items-center justify-center"
      :style="indicatorStyle"
    >
      <div v-if="pull > 8" :class="spinnerWrapClasses" :style="spinnerScaleStyle">
        <Spinner :size="Size.Md" :tone="hasReached ? SpinnerTone.Primary : SpinnerTone.Default" />
      </div>
    </div>

    <div :style="contentStyle"><slot /></div>

    <Announce :politeness="Politeness.Polite">{{
      isRefreshing ? locale.t('PullToRefreshLayout.refreshing', undefined, 'Refreshing') : ''
    }}</Announce>
  </div>
</template>

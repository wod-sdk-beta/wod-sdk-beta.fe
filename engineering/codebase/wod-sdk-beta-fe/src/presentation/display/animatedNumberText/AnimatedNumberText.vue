<script lang="ts">
import { HtmlElement } from '../../../foundation/dom';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for the animated number. */
export interface AnimatedNumberTextProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The target value; every change tweens the display from where it currently sits. */
  readonly value: number;

  /** The value the first run counts from; without it the first value shows at once. */
  readonly from?: number;

  /** The tween length, in ms, read when a run starts. Default `500`. */
  readonly durationMs?: number;

  /** The easing applied to the tween's normalized time. Default `easeOutCubic`. */
  readonly easing?: (t: number) => number;

  /** The value formatter; rich content goes in the `value` slot. */
  readonly format?: (value: number) => string;

  /** Holds `from` until the number first comes into view, then counts; needs `from`. */
  readonly canTriggerOnView?: boolean;

  /** The rendered tag. Default `span`. */
  readonly as?: HtmlElement;
}

/* Module scope: `withDefaults` hoists its defaults out of `setup()`. */
const defaultFormat = (value: number): string => value.toFixed(0).replace(/^-0$/, '0');
</script>

<script setup lang="ts">
import { computed, onBeforeUnmount, useTemplateRef, watch } from 'vue';
import { easeOutCubic, useNumberTween } from '../../../foundation/animation';
import { useReducedMotion } from '../../../foundation/device';
import { observeIntersection, supportsIntersectionObserver, type Disposer } from '../../../foundation/observers';
import { useRootAttrs } from '../../../foundation/styles';

/** Renders a number that tweens to `value`, announced once as its final value; reduced motion skips the tween. */
defineOptions({ name: 'AnimatedNumberText', inheritAttrs: false });

defineSlots<{
  /** The rich override for the formatted number, given the live tween value. */
  value?(props: { value: number; display: string }): unknown;
}>();

const props = withDefaults(defineProps<AnimatedNumberTextProps>(), {
  from: undefined,
  durationMs: 500,
  easing: easeOutCubic,
  format: defaultFormat,
  canTriggerOnView: false,
  as: HtmlElement.Span,
});

const el = useTemplateRef<HTMLElement>('el');
const reducedMotion = useReducedMotion();
const tween = useNumberTween(props.from ?? props.value);
const current = tween.value;

let hasStarted = false;
let stopWaiting: Disposer | undefined;

function stopWatching(): void {
  stopWaiting?.();
  stopWaiting = undefined;
}

/** Counts to the current value: from `from` on the first run, from the number on screen after it. */
function start(): void {
  stopWatching();
  const from = hasStarted ? undefined : props.from;
  hasStarted = true;
  tween.tweenTo(props.value, { from, durationMs: props.durationMs, easing: props.easing });
}

/** Settles under reduced motion, waits for the first view when asked to, and otherwise counts. */
function run(): void {
  stopWatching();
  if (reducedMotion.value) {
    hasStarted = true;
    tween.settle(props.value);
    return;
  }

  const node = el.value;
  if (!hasStarted && props.canTriggerOnView && props.from !== undefined && node && supportsIntersectionObserver()) {
    tween.settle(props.from);
    stopWaiting = observeIntersection(node, (entry) => entry.isIntersecting && start(), { threshold: 0.2 });
    return;
  }
  start();
}

/* The length and the easing are read by the next run: a new inline function must not restart this one. */
watch([el, reducedMotion, () => props.value, () => props.from, () => props.canTriggerOnView], run, { flush: 'post' });

onBeforeUnmount(stopWatching);

const display = computed(() => props.format(current.value));

/** The value the tween ends on, which a reader gets once, whatever frame the eye sees. */
const finalDisplay = computed(() => props.format(props.value));

const { classes, rest } = useRootAttrs(() => 'tabular-nums');

defineExpose({ el });
</script>

<template>
  <component :is="props.as" ref="el" v-bind="rest" :class="classes">
    <span class="sr-only">{{ finalDisplay }}</span>
    <span aria-hidden="true"
      ><slot name="value" :value="current" :display="display">{{ display }}</slot></span
    >
  </component>
</template>

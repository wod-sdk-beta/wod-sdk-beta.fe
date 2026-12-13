<script lang="ts">
import type { ElementTag } from '../../../foundation/dom';

export interface AnimatedNumberTextProps {
  /** The target value — every change tweens the display from where it currently sits. */
  readonly value: number;

  /** The tween length in ms. Default `500`. */
  readonly duration?: number;

  /** The easing applied to the tween's normalized time. Default `easeOutCubic`. */
  readonly easing?: (t: number) => number;

  /** The value formatter. Rich content → the `value` slot. */
  readonly format?: (value: number) => string;

  /** The rendered tag. Default `span`. */
  readonly as?: ElementTag;
}

/* Module scope, not `<script setup>`: `withDefaults` defaults are hoisted into the
   component options object outside `setup()`, so they cannot reference a setup local. */
const defaultFormat = (v: number): string => v.toFixed(0);
</script>

<script setup lang="ts">
import { computed, useAttrs, useTemplateRef, watch } from 'vue';
import { easeOutCubic, useNumberTween } from '../../../foundation/animation';
import { cn } from '../../../foundation/styles';
import { useReducedMotion } from '../../../foundation/device';

/**
 * Renders a number that tweens from its previous value to `value` on every change.
 *
 * rAF tween; respects `prefers-reduced-motion`. Assistive technology reads the final value once from a `sr-only` span;
 * the animated frame is `aria-hidden`.
 */
defineOptions({ name: 'AnimatedNumberText', inheritAttrs: false });

defineSlots<{
  /** The rich override for the formatted number — receives the live tween value. */
  value?(props: { value: number; display: string }): unknown;
}>();

const props = withDefaults(defineProps<AnimatedNumberTextProps>(), {
  duration: 500,
  easing: easeOutCubic,
  format: defaultFormat,
  as: 'span',
});

const attrs = useAttrs();
const el = useTemplateRef<HTMLElement>('el');
const reducedMotion = useReducedMotion();

const tween = useNumberTween(props.value);
/** The live tween value driving the render. */
const current = tween.value;

/** Retargets from the displayed value and settles immediately when motion is disabled. */
watch(
  [reducedMotion, () => props.value, () => props.duration, () => props.easing],
  () => {
    if (reducedMotion.value) {
      tween.settle(props.value);
      return;
    }
    // A new target starts from the value on screen, so an interrupted tween continues from where the display is.
    tween.tweenTo(props.value, { duration: props.duration, easing: props.easing });
  },
  { immediate: true },
);

const display = computed(() => props.format(current.value));

/** The value the tween ends on, which a reader gets once, whatever frame the eye sees. */
const finalDisplay = computed(() => props.format(props.value));

const classes = computed(() => cn('tabular-nums', attrs.class as string | undefined));

/** Everything but `class`, which is re-applied through `cn` above. */
const rest = computed(() => {
  const { class: _class, ...others } = attrs;
  return others;
});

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

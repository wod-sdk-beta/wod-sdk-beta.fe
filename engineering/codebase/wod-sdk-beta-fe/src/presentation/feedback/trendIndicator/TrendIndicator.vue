<script lang="ts">
import { Minus, TrendingDown, TrendingUp } from 'lucide-vue-next';

import type { IconAdapter } from '../../../foundation/icons';
import { Size, useRootAttrs, type CompactSize } from '../../../foundation/styles';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines which way a delta points. */
const TrendDirection = {
  /** Refers to an increase. */
  Up: 'up',
  /** Refers to a decrease. */
  Down: 'down',
  /** Refers to no change. */
  Flat: 'flat',
} as const;

type TrendDirection = (typeof TrendDirection)[keyof typeof TrendDirection];

/** The arrow each direction draws. */
const DirectionIcon: Readonly<Record<TrendDirection, IconAdapter>> = {
  [TrendDirection.Up]: TrendingUp,
  [TrendDirection.Down]: TrendingDown,
  [TrendDirection.Flat]: Minus,
};

/** The arrow's size in px at each step. */
const SizeIcon: Readonly<Record<CompactSize, number>> = {
  [Size.Xs]: 12,
  [Size.Sm]: 14,
  [Size.Md]: 16,
};

/** Defines props for the delta indicator. */
export interface TrendIndicatorProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The numeric delta; its sign drives the direction. */
  readonly value: number;

  /** The value formatter (default `${sign}${value}%`). Rich content → the `value` slot. */
  readonly format?: (value: number) => string;

  /** The switch for metrics where an increase reads as bad, e.g. error rate or churn. */
  readonly isLowerBetter?: boolean;

  /** The small trailing label, e.g. "vs last week". Rich content → the `label` slot. */
  readonly label?: string;

  /** The text and icon scale. Default `sm`. */
  readonly size?: CompactSize;
}
</script>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';

import { Icon } from '../../../foundation/icons';
import { TrendSizeClass } from './TrendIndicator.variants';

/** Renders an up, down or flat arrow beside a delta and an optional label, for stat cards and dashboard tiles. */
defineOptions({ name: 'TrendIndicator', inheritAttrs: false });

const props = withDefaults(defineProps<TrendIndicatorProps>(), { size: Size.Sm });

defineSlots<{
  /** The formatted delta — receives the raw `value` and its `display` string. */
  value?(props: { value: number; display: string }): unknown;
  /** The trailing label. Falls back to the `label` prop. */
  label?(): unknown;
}>();

const el = useTemplateRef<HTMLSpanElement>('el');

/** The way the delta points; flat for zero and for a delta that is no number. */
const direction = computed<TrendDirection>(() => {
  if (props.value > 0) return TrendDirection.Up;
  return props.value < 0 ? TrendDirection.Down : TrendDirection.Flat;
});

/* `-soft-foreground` are the tones' text tokens: the solid fills fall under AA as text in many themes. */
const tone = computed(() => {
  if (direction.value === TrendDirection.Flat) return 'text-muted-foreground';
  const isGood = (direction.value === TrendDirection.Up) !== Boolean(props.isLowerBetter);
  return isGood ? 'text-success-soft-foreground' : 'text-destructive-soft-foreground';
});

const display = computed(() =>
  props.format ? props.format(props.value) : `${props.value > 0 ? '+' : ''}${props.value}%`,
);

const { classes, rest } = useRootAttrs(() => [
  'inline-flex items-center gap-1 font-medium',
  TrendSizeClass[props.size],
  tone.value,
]);

defineExpose({ el });
</script>

<template>
  <span ref="el" v-bind="rest" :class="classes">
    <Icon :icon="DirectionIcon[direction]" :size="SizeIcon[props.size]" />
    <slot name="value" :value="props.value" :display="display">{{ display }}</slot>
    <span v-if="$slots.label || props.label" class="text-muted-foreground">
      <slot name="label">{{ props.label }}</slot>
    </span>
  </span>
</template>

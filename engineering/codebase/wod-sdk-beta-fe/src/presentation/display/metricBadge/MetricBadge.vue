<script lang="ts">
import type { IconAdapter } from '../../../foundation/icons';
import { Severity, Size, type CompactSize } from '../../../foundation/styles';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for a `MetricBadge`. */
export interface MetricBadgeProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The uppercase mini-label after the icon; the `label` slot is the rich override. */
  readonly label: string | number;

  /** The value after the label, in tabular figures; the `value` slot is the rich override. */
  readonly value: string | number;

  /** The leading glyph; the `icon` slot wins. */
  readonly icon?: IconAdapter;

  /** The tone tinting the icon and the value. Default `neutral`. */
  readonly tone?: Severity;

  /** The visual size, driving the gap and type size. Default `sm`. */
  readonly size?: CompactSize;
}
</script>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';
import { Icon } from '../../../foundation/icons';
import { cn, useRootAttrs } from '../../../foundation/styles';
import { MetricBadgeIconSize, MetricBadgeSizeClass, MetricBadgeToneClass } from './MetricBadge.variants';

/** Renders an inline label-value pill with a tone-tinted leading icon, for stat strips. */
defineOptions({ name: 'MetricBadge', inheritAttrs: false });

defineSlots<{
  /** The leading icon, tinted by `tone`. */
  icon?(): unknown;
  /** The rich override of the `label` prop. */
  label?(): unknown;
  /** The rich override of the `value` prop. */
  value?(): unknown;
}>();

const props = withDefaults(defineProps<MetricBadgeProps>(), {
  icon: undefined,
  tone: Severity.Neutral,
  size: Size.Sm,
});

const { classes, rest } = useRootAttrs(() => ['inline-flex items-center', size.value.wrapper]);
const el = useTemplateRef<HTMLSpanElement>('el');

const size = computed(() => MetricBadgeSizeClass[props.size]);
const tone = computed(() => MetricBadgeToneClass[props.tone]);

const iconClasses = computed(() => cn('inline-flex shrink-0 items-center', tone.value.icon));
const labelClasses = computed(() => cn('font-medium uppercase tracking-wide text-muted-foreground', size.value.label));
const valueClasses = computed(() => cn('tabular-nums', tone.value.value, size.value.value));

defineExpose({ el });
</script>

<template>
  <span ref="el" v-bind="rest" :class="classes">
    <span v-if="$slots.icon || props.icon" :class="iconClasses"
      ><slot name="icon"><Icon v-if="props.icon" :icon="props.icon" :size="MetricBadgeIconSize[props.size]" /></slot
    ></span>
    <span :class="labelClasses"
      ><slot name="label">{{ props.label }}</slot></span
    >
    <span :class="valueClasses"
      ><slot name="value">{{ props.value }}</slot></span
    >
  </span>
</template>

<script lang="ts">
import { InertPillVariant } from '../inertPill/InertPill.variants';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for a `CountBadge`. */
export interface CountBadgeProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The count. */
  readonly value: number;

  /** The cap: a higher count shows as `{max}+`. Default 99. */
  readonly max?: number;

  /** Shows the badge while the count is zero. Default false. */
  readonly showZero?: boolean;

  /** The color treatment. Default `danger`. */
  readonly variant?: InertPillVariant;
}
</script>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';
import { Size, useRootAttrs } from '../../../foundation/styles';
import InertPill from '../inertPill/InertPill.vue';

/** Renders a numeric count, capped at `{max}+` and hidden at zero by default. */
defineOptions({ name: 'CountBadge', inheritAttrs: false });

// The required `value` defaults to 0, so a missing one never draws the word `undefined`.
const props = withDefaults(defineProps<CountBadgeProps>(), {
  value: 0,
  max: 99,
  showZero: false,
  variant: InertPillVariant.Danger,
});

const { classes, rest } = useRootAttrs(() => 'min-w-5 justify-center px-1.5');
const inner = useTemplateRef<InstanceType<typeof InertPill>>('inner');

/** The inner `InertPill`'s root element. */
const el = computed(() => inner.value?.el ?? null);

const isVisible = computed(() => props.value !== 0 || props.showZero);

const display = computed(() => (props.value > props.max ? `${props.max}+` : `${props.value}`));

defineExpose({ el });
</script>

<template>
  <InertPill v-if="isVisible" ref="inner" :variant="props.variant" :size="Size.Sm" v-bind="rest" :class="classes">{{
    display
  }}</InertPill>
</template>

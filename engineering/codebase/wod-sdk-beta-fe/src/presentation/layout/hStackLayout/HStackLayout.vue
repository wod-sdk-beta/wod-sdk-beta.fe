<script lang="ts">
import type { StackLayoutProps } from '../stackLayout/StackLayout.vue';
import { StackLayoutDirection } from '../stackLayout/StackLayout.variants';

/** Defines props for an `HStackLayout`: a `StackLayout`'s, without its direction. */
export type HStackLayoutProps = Omit<StackLayoutProps, 'direction'>;
</script>

<script setup lang="ts">
import StackLayout from '../stackLayout/StackLayout.vue';
import { usePresetElement } from '../UsePresetElement';

/** Renders a `StackLayout` laid out as a row. */
defineOptions({ name: 'HStackLayout', inheritAttrs: false });

defineSlots<{
  /** The children laid out left to right. */
  default?(): unknown;
}>();

const el = usePresetElement();

defineExpose({ el });
</script>

<template>
  <StackLayout ref="inner" :direction="StackLayoutDirection.Row" v-bind="$attrs"><slot /></StackLayout>
</template>

<script lang="ts">
import type { StackLayoutProps } from '../stackLayout/StackLayout.vue';
import { StackLayoutDirection } from '../stackLayout/StackLayout.variants';

/** Defines props for a `VStackLayout`: a `StackLayout`'s, without its direction. */
// eslint-disable-next-line @typescript-eslint/no-empty-object-type -- the public name of the attributes it takes.
export interface VStackLayoutProps extends /* @vue-ignore */ Omit<StackLayoutProps, 'direction'> {}
</script>

<script setup lang="ts">
import StackLayout from '../stackLayout/StackLayout.vue';
import { usePresetElement } from '../UsePresetElement';

/** Renders a `StackLayout` laid out as a column. */
defineOptions({ name: 'VStackLayout', inheritAttrs: false });

defineProps<VStackLayoutProps>();

defineSlots<{
  /** The children laid out top to bottom. */
  default?(): unknown;
}>();

const el = usePresetElement();

defineExpose({ el });
</script>

<template>
  <StackLayout ref="inner" :direction="StackLayoutDirection.Column" v-bind="$attrs"><slot /></StackLayout>
</template>

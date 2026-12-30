<script lang="ts">
import type { HTMLAttributes } from 'vue';

/** Defines props for a `CenterLayout`: native attributes only. */
export type CenterLayoutProps = HTMLAttributes;
</script>

<script setup lang="ts">
import { useRootAttrs } from '../../../foundation/styles';
import FlexLayout from '../flexLayout/FlexLayout.vue';
import { usePresetElement } from '../UsePresetElement';

/** Renders a `FlexLayout` that centers its children on both axes. */
defineOptions({ name: 'CenterLayout', inheritAttrs: false });

defineSlots<{
  /** The content centered on both axes. */
  default?(): unknown;
}>();

const { classes, rest } = useRootAttrs(() => 'items-center justify-center');
const el = usePresetElement();

defineExpose({ el });
</script>

<template>
  <FlexLayout ref="inner" v-bind="rest" :class="classes"><slot /></FlexLayout>
</template>

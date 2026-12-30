<script lang="ts">
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for a `CenterLayout`: native attributes only. */
// eslint-disable-next-line @typescript-eslint/no-empty-object-type -- the public name of the attributes it takes.
export interface CenterLayoutProps extends /* @vue-ignore */ NativeElementAttributes {}
</script>

<script setup lang="ts">
import { useRootAttrs } from '../../../foundation/styles';
import FlexLayout from '../flexLayout/FlexLayout.vue';
import { usePresetElement } from '../UsePresetElement';

/** Renders a `FlexLayout` that centers its children on both axes. */
defineOptions({ name: 'CenterLayout', inheritAttrs: false });

defineProps<CenterLayoutProps>();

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

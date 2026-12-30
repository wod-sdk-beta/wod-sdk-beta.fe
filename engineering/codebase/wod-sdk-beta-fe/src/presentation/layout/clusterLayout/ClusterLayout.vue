<script lang="ts">
import { Align, Gap } from '../../../foundation/styles';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for a `ClusterLayout`. */
export interface ClusterLayoutProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The gap between children. Default `Gap.Step4`. */
  readonly gap?: Gap;

  /** The distribution of each line. Default `center`. */
  readonly justify?: Align;
}
</script>

<script setup lang="ts">
import InlineLayout from '../inlineLayout/InlineLayout.vue';
import { usePresetElement } from '../UsePresetElement';

/** Renders an `InlineLayout` centered on its lines, for auth actions, hero calls and footer links. */
defineOptions({ name: 'ClusterLayout', inheritAttrs: false });

const props = withDefaults(defineProps<ClusterLayoutProps>(), { gap: Gap.Step4, justify: Align.Center });

defineSlots<{
  /** The items laid out in the centered wrapping row. */
  default?(): unknown;
}>();

const el = usePresetElement();

defineExpose({ el });
</script>

<template>
  <InlineLayout ref="inner" :gap="props.gap" :justify="props.justify" v-bind="$attrs"><slot /></InlineLayout>
</template>

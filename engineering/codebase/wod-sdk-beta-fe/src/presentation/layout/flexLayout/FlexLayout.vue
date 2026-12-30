<script lang="ts">
import type { ElementType } from '../../../foundation/dom';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for a `FlexLayout`. */
export interface FlexLayoutProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The element or component to render. Default `div`. */
  readonly as?: ElementType;
}
</script>

<script setup lang="ts">
import { useRootAttrs } from '../../../foundation/styles';
import BoxLayout from '../boxLayout/BoxLayout.vue';
import { usePresetElement } from '../UsePresetElement';

/** Renders a bare flex container, with no direction, gap or alignment of its own. */
defineOptions({ name: 'FlexLayout', inheritAttrs: false });

const props = defineProps<FlexLayoutProps>();

defineSlots<{
  /** The flex items. */
  default?(): unknown;
}>();

const { classes, rest } = useRootAttrs(() => 'flex');
const el = usePresetElement();

defineExpose({ el });
</script>

<template>
  <BoxLayout ref="inner" :as="props.as" v-bind="rest" :class="classes"><slot /></BoxLayout>
</template>

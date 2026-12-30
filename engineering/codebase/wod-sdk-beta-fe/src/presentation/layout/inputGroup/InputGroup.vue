<script lang="ts">
import { Orientation } from '../../../foundation/styles';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for an `InputGroup`. */
export interface InputGroupProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The layout axis. Default `horizontal`. */
  readonly orientation?: Orientation;
}
</script>

<script setup lang="ts">
import { useTemplateRef } from 'vue';
import { useRootAttrs } from '../../../foundation/styles';
import { JoinedControlClass, JoinedControlWeldClass } from '../JoinedControlStyles';

/** Renders a row or column of inputs as one connected control, with the radii collapsed where they meet. */
defineOptions({ name: 'InputGroup', inheritAttrs: false });

const props = withDefaults(defineProps<InputGroupProps>(), { orientation: Orientation.Horizontal });

defineSlots<{
  /** The joined controls. */
  default(): unknown;
}>();

const { classes, rest } = useRootAttrs(() => [JoinedControlClass, JoinedControlWeldClass[props.orientation]]);
const el = useTemplateRef<HTMLDivElement>('el');

defineExpose({ el });
</script>

<template>
  <div ref="el" v-bind="rest" :class="classes">
    <slot />
  </div>
</template>

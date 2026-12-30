<script lang="ts">
import type { HTMLAttributes } from 'vue';
import { Orientation } from '../../../foundation/styles';

/** Defines props for the button group. */
export interface ButtonGroupProps extends /* @vue-ignore */ HTMLAttributes {
  /** The visual orientation. Default `horizontal`. */
  readonly orientation?: Orientation;

  /** The attached state — groups children with collapsed inner radii (connected look). Default `true`. */
  readonly isAttached?: boolean;
}
</script>

<script setup lang="ts">
import { useTemplateRef } from 'vue';
import { useRootAttrs } from '../../../foundation/styles';
import { buttonGroupVariants } from './ButtonGroup.variants';

/** Renders a row or column of related buttons, collapsing their inner radii into one connected control. */
defineOptions({ name: 'ButtonGroup', inheritAttrs: false });

const props = withDefaults(defineProps<ButtonGroupProps>(), {
  orientation: Orientation.Horizontal,
  isAttached: true,
});

defineSlots<{
  /** The buttons the group lays out and joins into one connected control. */
  default(): unknown;
}>();

const { classes: rootClass, rest: passthroughAttrs } = useRootAttrs(() =>
  buttonGroupVariants({ orientation: props.orientation, isAttached: props.isAttached }),
);

const root = useTemplateRef<HTMLDivElement>('root');

defineExpose({ el: root });
</script>

<template>
  <div ref="root" role="group" :data-orientation="orientation" :class="rootClass" v-bind="passthroughAttrs">
    <slot />
  </div>
</template>

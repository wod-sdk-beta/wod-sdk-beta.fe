<script lang="ts">
import { Padding, Radius } from '../../../foundation/styles';
import { FrameLayoutSurface } from './FrameLayout.variants';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for a `FrameLayout`. */
export interface FrameLayoutProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The inner spacing step. Default `lg`. */
  readonly padding?: Exclude<Padding, typeof Padding.Xs>;

  /** The border radius. Default `md`. */
  readonly radius?: Radius;

  /** The fill: a raised card, a recessed muted one, or none. Default `card`. */
  readonly surface?: FrameLayoutSurface;

  /** Whether the shell has a border. Default `true`. */
  readonly hasBorder?: boolean;
}
</script>

<script setup lang="ts">
import { useRootAttrs } from '../../../foundation/styles';
import BoxLayout from '../boxLayout/BoxLayout.vue';
import { usePresetElement } from '../UsePresetElement';
import { frameLayoutVariants } from './FrameLayout.variants';

/** Renders a bordered shell with padding and radius: a card's look without its header, body and footer parts. */
defineOptions({ name: 'FrameLayout', inheritAttrs: false });

const props = withDefaults(defineProps<FrameLayoutProps>(), {
  padding: Padding.Lg,
  radius: Radius.Md,
  surface: FrameLayoutSurface.Card,
  hasBorder: true,
});

defineSlots<{
  /** The content inside the shell. */
  default?(): unknown;
}>();

const { classes, rest } = useRootAttrs(() =>
  frameLayoutVariants({
    surface: props.surface,
    padding: props.padding,
    radius: props.radius,
    hasBorder: props.hasBorder,
  }),
);
const el = usePresetElement();

defineExpose({ el });
</script>

<template>
  <BoxLayout ref="inner" v-bind="rest" :class="classes"><slot /></BoxLayout>
</template>

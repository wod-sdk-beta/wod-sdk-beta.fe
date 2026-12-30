<script lang="ts">
import { HtmlElement, type ElementType } from '../../../foundation/dom';
import type { Gap } from '../../../foundation/styles';
import type {
  StackLayoutDirection,
  StackLayoutAlign,
  StackLayoutJustify,
  StackLayoutWrap,
} from './StackLayout.variants';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for a `StackLayout`. */
export interface StackLayoutProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The element or component to render. Default `div`. */
  readonly as?: ElementType;

  /** The flex main-axis direction. Default `column`. */
  readonly direction?: StackLayoutDirection;

  /** The cross-axis alignment of children. */
  readonly align?: StackLayoutAlign;

  /** The main-axis distribution of children. */
  readonly justify?: StackLayoutJustify;

  /** The wrapping of children onto more lines. */
  readonly wrap?: StackLayoutWrap;

  /** The gap between children. Default `Gap.Step4`. */
  readonly gap?: Gap;
}
</script>

<script setup lang="ts">
import { useTemplateRef } from 'vue';
import { useRootAttrs } from '../../../foundation/styles';
import { stackVariants } from './StackLayout.variants';

/** Renders a flex column, or a row, with gap and alignment variants. */
defineOptions({ name: 'StackLayout', inheritAttrs: false });

const props = withDefaults(defineProps<StackLayoutProps>(), { as: HtmlElement.Div });

defineSlots<{
  /** The children laid out along the stack axis. */
  default?(): unknown;
}>();

const { classes, rest } = useRootAttrs(() =>
  stackVariants({
    direction: props.direction,
    align: props.align,
    justify: props.justify,
    gap: props.gap,
    wrap: props.wrap,
  }),
);
const el = useTemplateRef<HTMLElement>('el');

defineExpose({ el });
</script>

<template>
  <component :is="props.as" ref="el" v-bind="rest" :class="classes"><slot /></component>
</template>

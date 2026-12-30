<script lang="ts">
import { HtmlElement, type ElementType } from '../../../foundation/dom';
import type { ContainerLayoutSize } from './ContainerLayout.variants';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for a `ContainerLayout`. */
export interface ContainerLayoutProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The element or component to render. Default `div`. */
  readonly as?: ElementType;

  /** The max-width preset. Default `lg`. */
  readonly size?: ContainerLayoutSize;
}
</script>

<script setup lang="ts">
import { useTemplateRef } from 'vue';
import { useRootAttrs } from '../../../foundation/styles';
import { containerVariants } from './ContainerLayout.variants';

/** Renders a centered max-width wrapper with horizontal padding, for page-level content. */
defineOptions({ name: 'ContainerLayout', inheritAttrs: false });

const props = withDefaults(defineProps<ContainerLayoutProps>(), { as: HtmlElement.Div });

defineSlots<{
  /** The page content held to the max width. */
  default?(): unknown;
}>();

const { classes, rest } = useRootAttrs(() => containerVariants({ size: props.size }));
const el = useTemplateRef<HTMLElement>('el');

defineExpose({ el });
</script>

<template>
  <component :is="props.as" ref="el" v-bind="rest" :class="classes"><slot /></component>
</template>

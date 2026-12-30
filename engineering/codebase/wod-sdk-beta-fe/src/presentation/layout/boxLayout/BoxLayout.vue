<script lang="ts">
import { HtmlElement, type ElementType } from '../../../foundation/dom';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for a `BoxLayout`. */
export interface BoxLayoutProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The element or component to render. Default `div`. */
  readonly as?: ElementType;
}
</script>

<script setup lang="ts">
import { useTemplateRef } from 'vue';
import { useRootAttrs } from '../../../foundation/styles';

/** Renders any element with the caller's classes merged: the shell the preset layouts are built on. */
defineOptions({ name: 'BoxLayout', inheritAttrs: false });

const props = withDefaults(defineProps<BoxLayoutProps>(), { as: HtmlElement.Div });

defineSlots<{
  /** The content the box wraps. */
  default?(): unknown;
}>();

const { classes, rest } = useRootAttrs();
const el = useTemplateRef<HTMLElement>('el');

defineExpose({ el });
</script>

<template>
  <component :is="props.as" ref="el" v-bind="rest" :class="classes"><slot /></component>
</template>

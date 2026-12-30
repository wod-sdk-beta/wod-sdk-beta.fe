<script lang="ts">
import { CssExtensions, Padding, useRootAttrs, type SizeValue } from '../../../foundation/styles';
import type { ContainerLayoutSize } from '../containerLayout/ContainerLayout.variants';
import { ContentWidthClass, GutterClass } from './AppShell.variants';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for the content of the shell's main region. */
export interface AppShellContentProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The padding around the content. Default `lg`. */
  readonly gutter?: Extract<Padding, typeof Padding.None | typeof Padding.Sm | typeof Padding.Md | typeof Padding.Lg>;

  /** Caps and centers the content: a `ContainerLayoutSize` step or any CSS length (number = px). Default none. */
  readonly maxWidth?: ContainerLayoutSize | SizeValue;
}
</script>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';

/** Renders the page's padded content inside `AppShellMain`, which owns the scrolling. */
defineOptions({ name: 'AppShellContent', inheritAttrs: false });

defineSlots<{
  /** The page's content. */
  default?(): unknown;
}>();

const props = withDefaults(defineProps<AppShellContentProps>(), { gutter: Padding.Lg, maxWidth: undefined });

const el = useTemplateRef<HTMLDivElement>('el');

const { classes, rest } = useRootAttrs(() => ['flex-1', GutterClass[props.gutter]]);

/** The class of a container step; none for a CSS length. */
const stepClass = computed(() =>
  typeof props.maxWidth === 'string' && props.maxWidth in ContentWidthClass
    ? ContentWidthClass[props.maxWidth as ContainerLayoutSize]
    : undefined,
);

const containerStyle = computed(() =>
  props.maxWidth === undefined || stepClass.value ? undefined : { maxWidth: CssExtensions.toCss(props.maxWidth) },
);

defineExpose({ el });
</script>

<template>
  <div ref="el" v-bind="rest" :class="classes">
    <div
      v-if="props.maxWidth !== undefined"
      :class="['mx-auto w-full', stepClass]"
      :style="containerStyle"
      data-content-container
    >
      <slot />
    </div>
    <slot v-else />
  </div>
</template>

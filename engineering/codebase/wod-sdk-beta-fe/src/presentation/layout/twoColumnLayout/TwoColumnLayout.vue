<script lang="ts">
import { Breakpoint } from '../../../foundation/device';
import { HtmlElement } from '../../../foundation/dom';
import { Align, Gap, type InlineSide, type SizeValue } from '../../../foundation/styles';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for a `TwoColumnLayout`. */
export interface TwoColumnLayoutProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The aside width from `breakpoint` up, a CSS length or a pixel number. Default `16rem`. */
  readonly asideWidth?: SizeValue;

  /** The side the aside sits on, mirrored in right-to-left. Default `start`. */
  readonly asideSide?: InlineSide;

  /** The gap between the aside and the main pane. Default `Gap.Step6`. */
  readonly gap?: Gap;

  /** The width from which the panes sit side by side; below it they stack, aside first. Default `md`. */
  readonly breakpoint?: Breakpoint;

  /** The aside's element: a neutral `div`, or the `aside` landmark. Default `div`. */
  readonly asideAs?: Extract<HtmlElement, 'div' | 'aside'>;

  /** The main pane's element: a neutral `div`, or the page's one `main` landmark. Default `div`. */
  readonly mainAs?: Extract<HtmlElement, 'div' | 'main'>;

  /** The accessible name of the aside landmark; applied only when `asideAs` is `aside`. */
  readonly asideLabel?: string;
}
</script>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';
import { CssExtensions, GapClass, useRootAttrs } from '../../../foundation/styles';
import { AsideClass, AsideWidthVariable, RowClass, StackedWidthClass } from './TwoColumnLayout.variants';

/** Renders a fixed-width aside beside a flexible main pane, stacked below `breakpoint`. */
defineOptions({ name: 'TwoColumnLayout', inheritAttrs: false });

defineSlots<{
  /** The sidebar content. */
  aside(): unknown;
  /** The main content. */
  default(): unknown;
}>();

const props = withDefaults(defineProps<TwoColumnLayoutProps>(), {
  asideWidth: '16rem',
  asideSide: Align.Start,
  gap: Gap.Step6,
  breakpoint: Breakpoint.Md,
  asideAs: HtmlElement.Div,
  mainAs: HtmlElement.Div,
  asideLabel: undefined,
});

const { classes, rest } = useRootAttrs(() => [
  'flex w-full flex-col',
  RowClass[props.asideSide][props.breakpoint],
  GapClass[props.gap],
]);
const el = useTemplateRef<HTMLDivElement>('el');

/** The aside width, as the custom property its class reads. */
const asideStyle = computed(() => ({ [AsideWidthVariable]: CssExtensions.toCss(props.asideWidth) }));

defineExpose({ el });
</script>

<template>
  <div ref="el" v-bind="rest" :class="classes">
    <component
      :is="asideAs"
      :class="[AsideClass, StackedWidthClass[props.breakpoint]]"
      :style="asideStyle"
      :aria-label="asideAs === HtmlElement.Aside ? asideLabel : undefined"
    >
      <slot name="aside" />
    </component>
    <component :is="mainAs" class="min-w-0 flex-auto"><slot /></component>
  </div>
</template>

<script lang="ts">
import { HtmlElement, type ElementType } from '../../../foundation/dom';
import { Gap, type SizeValue } from '../../../foundation/styles';
import { GridColumns, type GridResponsive } from './Grid.variants';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for a `Grid`. */
export interface GridProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The element or component to render. Default `div`. */
  readonly as?: ElementType;

  /** The equal columns, one count or one per breakpoint. Default `GridColumns.Two`. */
  readonly columns?: GridColumns | GridResponsive<GridColumns>;

  /** The narrowest a column may get, a CSS length or a pixel number; the grid then ignores `columns`. */
  readonly minColumnWidth?: SizeValue;

  /** The gap between tracks, one step or one per breakpoint. Default `Gap.Step4`. */
  readonly gap?: Gap | GridResponsive<Gap>;
}
</script>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';
import { CssExtensions, useRootAttrs } from '../../../foundation/styles';
import { GridAutoFillColumns, GridMinColumnVariable, resolveGridColumns, resolveGridGap } from './Grid.variants';

/** Renders a CSS grid of equal columns, counted per breakpoint or filled by a minimum width. */
defineOptions({ name: 'Grid', inheritAttrs: false });

const props = withDefaults(defineProps<GridProps>(), {
  as: HtmlElement.Div,
  columns: GridColumns.Two,
  gap: Gap.Step4,
});

defineSlots<{
  /** The grid items. */
  default?(): unknown;
}>();

const { classes, rest } = useRootAttrs(() => [
  'grid',
  props.minColumnWidth ? GridAutoFillColumns : resolveGridColumns(props.columns),
  resolveGridGap(props.gap),
]);
const el = useTemplateRef<HTMLElement>('el');

/** The minimum column width, as the custom property the auto-fill track list reads. */
const autoFillStyle = computed(() =>
  props.minColumnWidth ? { [GridMinColumnVariable]: CssExtensions.toCss(props.minColumnWidth) } : undefined,
);

defineExpose({ el });
</script>

<template>
  <component :is="props.as" ref="el" v-bind="rest" :class="classes" :style="autoFillStyle"><slot /></component>
</template>

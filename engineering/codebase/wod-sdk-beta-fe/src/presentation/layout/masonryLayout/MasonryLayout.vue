<script lang="ts">
import { Gap, type SizeValue } from '../../../foundation/styles';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for the column-balanced masonry arrangement. */
export interface MasonryLayoutProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The column count, or the most columns when `minColumnWidth` is set. Default 3; rounded, at least 1. */
  readonly columns?: number;

  /** The narrowest a column may get, a CSS length or a pixel number; narrower containers drop columns. */
  readonly minColumnWidth?: SizeValue;

  /** The gap between columns and between stacked items. Default `Gap.Step4`. */
  readonly gap?: Gap;
}

/** @internal The column count used when `columns` is not a finite number. */
const DefaultColumns = 3;
</script>

<script setup lang="ts">
import { computed } from 'vue';
import { CssExtensions, useRootAttrs } from '../../../foundation/styles';

/** Renders items of uneven height down balanced columns, in source order down each column and then across. */
defineOptions({ name: 'MasonryLayout', inheritAttrs: false });

defineSlots<{
  /** The items; each child is kept whole within one column. */
  default(): unknown;
}>();

const props = withDefaults(defineProps<MasonryLayoutProps>(), {
  columns: DefaultColumns,
  minColumnWidth: undefined,
  gap: Gap.Step4,
});

const { classes, rest } = useRootAttrs(() => '*:mb-(--masonry-gap) *:break-inside-avoid *:last:mb-0');

const columnCount = computed(() =>
  Math.max(1, Math.round(Number.isFinite(props.columns) ? props.columns : DefaultColumns)),
);

/** The multi-column layout, and the gap every child repeats below itself. */
const layoutStyle = computed(() => {
  // Columns take a length, not a gap class: the step times Tailwind's spacing unit.
  const gap = `calc(var(--spacing, 0.25rem) * ${props.gap})`;
  return {
    columns: props.minColumnWidth
      ? `${CssExtensions.toCss(props.minColumnWidth)} ${columnCount.value}`
      : String(columnCount.value),
    columnGap: gap,
    '--masonry-gap': gap,
  };
});
</script>

<template>
  <div v-bind="rest" :class="classes" :style="layoutStyle" :data-columns="columnCount">
    <slot />
  </div>
</template>

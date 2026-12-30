<script lang="ts">
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for a `DotsIndicator`. */
export interface DotsIndicatorProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The total number of items the dots stand for. */
  readonly count: number;

  /** The current item, zero-based; clamped into range. */
  readonly index: number;

  /** The most dots shown; every item when there are fewer. Default 5. */
  readonly maxVisible?: number;
}
</script>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';
import { dataAttr } from '../../../foundation/dom';
import { useLocale } from '../../../foundation/i18n';
import { cn, useRootAttrs } from '../../../foundation/styles';
import { DotsIndicatorDotClass } from './DotsIndicator.variants';
import { dotsIndicatorWindowOf, type DotsIndicatorDot } from './DotsIndicatorWindow';

/** Renders the dots of a position in a longer series, windowed around the current item. */
defineOptions({ name: 'DotsIndicator', inheritAttrs: false });

const props = withDefaults(defineProps<DotsIndicatorProps>(), { maxVisible: 5 });

const locale = useLocale();
const { classes, rest } = useRootAttrs(() => 'inline-flex items-center gap-1');
const el = useTemplateRef<HTMLDivElement>('el');

const dots = computed(() => dotsIndicatorWindowOf(props.count, props.index, props.maxVisible));
const current = computed(() => dots.value.find((dot) => dot.isActive)?.position ?? 0);
const label = computed(() =>
  locale.t(
    'DotsIndicator.position',
    { index: current.value + 1, total: Math.max(0, props.count) },
    '{index} of {total}',
  ),
);

/** Returns one dot's classes: the current one solid, a window edge with more beyond it small and faint. */
function dotClasses(dot: DotsIndicatorDot): string {
  return cn(
    DotsIndicatorDotClass,
    dot.edge ? 'size-1 opacity-35' : 'size-1.5',
    dot.isActive ? 'opacity-100' : dot.edge ? '' : 'opacity-50',
  );
}

defineExpose({ el });
</script>

<template>
  <div v-if="dots.length" ref="el" role="img" :aria-label="label" v-bind="rest" :class="classes">
    <span
      v-for="(dot, slot) in dots"
      :key="slot"
      :class="dotClasses(dot)"
      aria-hidden="true"
      data-dot
      :data-active="dataAttr(dot.isActive)"
      :data-edge="dot.edge"
    ></span>
  </div>
</template>

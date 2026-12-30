<script lang="ts">
import type { NativeSvgAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for a `RadiusGlyph`. */
export interface RadiusGlyphProps extends /* @vue-ignore */ NativeSvgAttributes {
  /** The filled inner disc's radius as a fraction of the outer track (`0..1`). */
  readonly extent: number;

  /** The glyph's pixel size. */
  readonly size?: number;

  /** The stroke and fill color. */
  readonly color?: string;

  /** The outer track's opacity. */
  readonly trackOpacity?: number;
}
</script>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';

/** Renders a concentric-circle glyph whose filled inner disc scales with `extent` (`0..1`). */
defineOptions({ name: 'RadiusGlyph' });

// The required `extent` defaults to 0, so a missing one never draws `r="NaN"`.
const props = withDefaults(defineProps<RadiusGlyphProps>(), {
  extent: 0,
  size: 16,
  color: 'currentColor',
  trackOpacity: 0.4,
});

const el = useTemplateRef<SVGSVGElement>('el');

const discRadius = computed(() => Math.max(2, 10 * props.extent));

defineExpose({ el });
</script>

<template>
  <svg ref="el" viewBox="0 0 24 24" :width="props.size" :height="props.size" aria-hidden="true" data-icon>
    <circle cx="12" cy="12" r="10" fill="none" :stroke="props.color" :opacity="props.trackOpacity" />
    <circle cx="12" cy="12" :r="discRadius" :fill="props.color" />
  </svg>
</template>

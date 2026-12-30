<script lang="ts">
import type { NativeSvgAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for a `FrameGlyph`. */
export interface FrameGlyphProps extends /* @vue-ignore */ NativeSvgAttributes {
  /** The outer frame's corner radius (`0` = square). */
  readonly frameRx: number;

  /** The pupil's roundness as a fraction of its size (`0` = square, `0.5` = circle). */
  readonly pupilRoundness: number;

  /** Draws the enlarged inner pupil alone, without the frame. */
  readonly isDot?: boolean;

  /** The glyph's pixel size. */
  readonly size?: number;
}
</script>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';

/** Renders a nested-frame glyph, an outer frame plus inner pupil, or the enlarged pupil alone. */
defineOptions({ name: 'FrameGlyph' });

// The required `frameRx` and `pupilRoundness` default to square, so a missing one never draws `rx="NaN"`.
const props = withDefaults(defineProps<FrameGlyphProps>(), {
  frameRx: 0,
  pupilRoundness: 0,
  isDot: undefined,
  size: 20,
});

const el = useTemplateRef<SVGSVGElement>('el');

const pupilSize = computed(() => (props.isDot ? 12 : 8));
const pupilOffset = computed(() => (props.isDot ? 6 : 8));

defineExpose({ el });
</script>

<template>
  <svg ref="el" viewBox="0 0 24 24" :width="props.size" :height="props.size" aria-hidden="true" data-icon>
    <rect
      v-if="!props.isDot"
      :x="2"
      :y="2"
      :width="20"
      :height="20"
      :rx="props.frameRx"
      fill="none"
      stroke="currentColor"
    />
    <rect
      :x="pupilOffset"
      :y="pupilOffset"
      :width="pupilSize"
      :height="pupilSize"
      :rx="pupilSize * props.pupilRoundness"
      fill="currentColor"
    />
  </svg>
</template>

<script lang="ts">
import { cn, useRootAttrs, type ColorTone, type Size } from '../../../foundation/styles';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for the linear progress bar. */
export interface ProgressBarProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The track thickness. Default `md`. */
  readonly size?: Exclude<Size, typeof Size.Xl>;
  /** The fill tone. Default `primary`. */
  readonly tone?: ColorTone;
  /** The current value, from 0 to `max`. Omit for indeterminate. */
  readonly value?: number;
  /** The top of the scale. Default 100. */
  readonly max?: number;
  /** The accessible label for the progress. */
  readonly label?: string;
}
</script>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';

import { placeOnScale } from '../PlaceOnScale';
import { progressFillVariants, progressTrackVariants } from './ProgressBar.variants';

/** Renders a linear progress bar; a `value` from 0 to `max` is determinate, none is indeterminate. */
defineOptions({ name: 'ProgressBar', inheritAttrs: false });

const props = withDefaults(defineProps<ProgressBarProps>(), { max: 100 });

const el = useTemplateRef<HTMLDivElement>('el');

/** The value's place on the scale, `null` while indeterminate. */
const place = computed(() => placeOnScale(props.value, props.max));

const { classes, rest } = useRootAttrs(() => progressTrackVariants({ size: props.size }));

const fillClasses = computed(() =>
  cn(
    progressFillVariants({ tone: props.tone }),
    !place.value && 'w-1/3 animate-[indeterminate_1.4s_ease-in-out_infinite]',
  ),
);

defineExpose({ el });
</script>

<template>
  <div
    ref="el"
    role="progressbar"
    :aria-label="props.label"
    :aria-valuemin="0"
    :aria-valuemax="props.max"
    :aria-valuenow="place?.now"
    v-bind="rest"
    :class="classes"
  >
    <div :class="fillClasses" :style="place ? { width: `${place.percent}%` } : undefined" />
  </div>
</template>

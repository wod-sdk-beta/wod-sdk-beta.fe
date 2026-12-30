<script lang="ts">
import { Tone, useRootAttrs, type ColorTone } from '../../../foundation/styles';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** The share of the ring an indeterminate indicator draws, in percent. */
const IndeterminatePercent = 25;

/** Defines props for the progress ring. */
export interface ProgressCircleIndicatorProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The current value, from 0 to `max`. Omit for indeterminate. */
  readonly value?: number;
  /** The top of the scale. Default 100. */
  readonly max?: number;

  /** The ring's diameter in px. Default 40. */
  readonly size?: number;

  /** The ring's stroke width in px. Default 4. */
  readonly thickness?: number;

  /** The ring tone. Default `primary`. */
  readonly tone?: ColorTone;

  /** The accessible label for the progress. */
  readonly label?: string;
}
</script>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';

import { placeOnScale } from '../PlaceOnScale';
import { ProgressCircleToneClass } from './ProgressCircleIndicator.variants';

/** Renders a circular progress ring; a `value` is determinate, none makes it rotate. */
defineOptions({ name: 'ProgressCircleIndicator', inheritAttrs: false });

const props = withDefaults(defineProps<ProgressCircleIndicatorProps>(), {
  max: 100,
  size: 40,
  thickness: 4,
  tone: Tone.Primary,
});

const el = useTemplateRef<HTMLDivElement>('el');

/** The value's place on the scale, `null` while indeterminate. */
const place = computed(() => placeOnScale(props.value, props.max));
const radius = computed(() => (props.size - props.thickness) / 2);
const circumference = computed(() => 2 * Math.PI * radius.value);
const offset = computed(() => circumference.value * (1 - (place.value?.percent ?? IndeterminatePercent) / 100));

const { classes, rest } = useRootAttrs(() => [
  'inline-block',
  !place.value && 'animate-spin',
  ProgressCircleToneClass[props.tone],
]);

/** Vue does not auto-suffix numeric style values with `px`, so the unit is spelled out. */
const boxStyle = computed(() => ({ width: `${props.size}px`, height: `${props.size}px` }));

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
    :style="boxStyle"
    v-bind="rest"
    :class="classes"
  >
    <svg :width="props.size" :height="props.size" :viewBox="`0 0 ${props.size} ${props.size}`">
      <circle
        :cx="props.size / 2"
        :cy="props.size / 2"
        :r="radius"
        stroke="currentColor"
        :stroke-width="props.thickness"
        fill="none"
        :opacity="0.2"
      />
      <circle
        :cx="props.size / 2"
        :cy="props.size / 2"
        :r="radius"
        stroke="currentColor"
        :stroke-width="props.thickness"
        stroke-linecap="round"
        fill="none"
        :stroke-dasharray="circumference"
        :stroke-dashoffset="offset"
        :transform="`rotate(-90 ${props.size / 2} ${props.size / 2})`"
        :style="{ transition: 'stroke-dashoffset 300ms ease' }"
      />
    </svg>
  </div>
</template>

<script lang="ts">
import { Severity, useRootAttrs } from '../../../foundation/styles';
import { useToastCountdown, type ToastCountdownProps } from './UseToastCountdown';

/** Defines props for the countdown ring. */
export interface ToastRingProps extends ToastCountdownProps {
  /** The close-button variant, drawing a thin ring around it with a dim arc for the elapsed time. */
  readonly isAroundClose?: boolean;
}

/** The ring's radius in the 16×16 view box. */
const RingRadius = 6;

/** The ring's circumference, which is the dash the countdown drains. */
const RingCircumference = 2 * Math.PI * RingRadius;
</script>

<script setup lang="ts">
import { useTemplateRef } from 'vue';

import { ToastRingStrokeClass } from './ToastRing.variants';

/** Renders the countdown ring — an arc draining clockwise from twelve o'clock. */
defineOptions({ name: 'ToastRing', inheritAttrs: false });

const props = withDefaults(defineProps<ToastRingProps>(), {
  elapsedMs: 0,
  isPaused: false,
  severity: Severity.Neutral,
  isAroundClose: false,
});

const { classes, rest } = useRootAttrs(() => [
  '-rotate-90 motion-reduce:hidden',
  props.isAroundClose ? 'size-full' : 'size-4',
]);

const arc = useTemplateRef<SVGCircleElement>('arc');
useToastCountdown(() => arc.value, [{ strokeDashoffset: '0' }, { strokeDashoffset: `${RingCircumference}` }], props);
</script>

<template>
  <svg aria-hidden="true" viewBox="0 0 16 16" :class="classes" v-bind="rest">
    <circle
      cx="8"
      cy="8"
      :r="RingRadius"
      fill="none"
      :stroke-width="props.isAroundClose ? 1 : 2"
      :stroke-opacity="props.isAroundClose ? 0.22 : 1"
      :class="props.isAroundClose ? 'stroke-muted-foreground' : 'stroke-border'"
    />
    <circle
      ref="arc"
      cx="8"
      cy="8"
      :r="RingRadius"
      fill="none"
      :stroke-width="props.isAroundClose ? 1 : 2"
      :stroke-opacity="props.isAroundClose ? 0.85 : 1"
      stroke-linecap="round"
      :stroke-dasharray="RingCircumference"
      :class="props.isAroundClose ? 'stroke-muted-foreground' : ToastRingStrokeClass[props.severity]"
    />
  </svg>
</template>

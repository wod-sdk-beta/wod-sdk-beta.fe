<script lang="ts">
import { cn, Severity, useRootAttrs } from '../../../foundation/styles';
import { useToastCountdown, type ToastCountdownProps } from './UseToastCountdown';

/** Defines props for the countdown bar. */
// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export interface ToastProgressProps extends ToastCountdownProps {}
</script>

<script setup lang="ts">
import { useTemplateRef } from 'vue';

import { SeverityFillClass } from '../toast/SeverityFillClass';

/** Renders the countdown bar — a scale transform draining along the toast's bottom edge. */
defineOptions({ name: 'ToastProgress', inheritAttrs: false });

const props = withDefaults(defineProps<ToastProgressProps>(), {
  elapsedMs: 0,
  isPaused: false,
  severity: Severity.Neutral,
});

const { classes, rest } = useRootAttrs(() => 'absolute inset-x-0 bottom-0 h-1 motion-reduce:hidden');

const fill = useTemplateRef<HTMLDivElement>('fill');
useToastCountdown(() => fill.value, [{ transform: 'scaleX(1)' }, { transform: 'scaleX(0)' }], props);
</script>

<template>
  <div aria-hidden="true" data-toast-progress :class="classes" v-bind="rest">
    <div
      ref="fill"
      :class="cn('h-full w-full origin-left opacity-80 rtl:origin-right', SeverityFillClass[props.severity])"
    />
  </div>
</template>

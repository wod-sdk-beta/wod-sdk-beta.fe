<script lang="ts">
import { cn, Severity, useRootAttrs } from '../../../foundation/styles';

/** Defines props for the dot of a status. */
export interface StatusDotProps {
  /** The semantic tone of the fill. */
  readonly tone: Severity;

  /** The diameter classes of the dot. */
  readonly dotClass: string;

  /** Draws a pulsing ring around the dot. */
  readonly hasPulse?: boolean;
}
</script>

<script setup lang="ts">
import { computed } from 'vue';

import { StatusToneClass } from './StatusToneClass';

/** Renders the dot `Status` and `StatusIndicator` share, with its optional pulsing ring. */
defineOptions({ name: 'StatusDot', inheritAttrs: false });

const props = withDefaults(defineProps<StatusDotProps>(), { hasPulse: undefined });

const { classes, rest } = useRootAttrs(() => 'relative inline-flex');

const dotClasses = computed(() => cn('inline-block rounded-full', props.dotClass, StatusToneClass[props.tone]));
const pulseClasses = computed(() =>
  cn('absolute inset-0 inline-block rounded-full opacity-75 animate-ping', StatusToneClass[props.tone]),
);
</script>

<template>
  <span v-bind="rest" :class="classes">
    <span :class="dotClasses" />
    <span v-if="props.hasPulse" :class="pulseClasses" />
  </span>
</template>

<script lang="ts">
import { Size, Tone, type CompactSize } from '../../../foundation/styles';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for a `NotificationIndicator`. */
export interface NotificationIndicatorProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The color tone. Default `danger`. */
  readonly tone?: Tone;

  /** The size step. Default `sm`. */
  readonly size?: CompactSize;

  /** Draws a pulsing ring around the dot. */
  readonly hasPulse?: boolean;
}
</script>

<script setup lang="ts">
import { useTemplateRef } from 'vue';
import { useRootAttrs } from '../../../foundation/styles';
import {
  NotificationIndicatorDotClass,
  NotificationIndicatorPulseClass,
  NotificationIndicatorPulseToneClass,
  NotificationIndicatorSizeClass,
  NotificationIndicatorToneClass,
} from './NotificationIndicator.variants';

/** Renders a tiny coloured unread dot; `BadgeOverlay` places it at a corner. */
defineOptions({ name: 'NotificationIndicator', inheritAttrs: false });

const props = withDefaults(defineProps<NotificationIndicatorProps>(), {
  tone: Tone.Danger,
  size: Size.Sm,
  hasPulse: undefined,
});

const { classes, rest } = useRootAttrs(() => [
  NotificationIndicatorDotClass,
  NotificationIndicatorToneClass[props.tone],
  NotificationIndicatorSizeClass[props.size],
  props.hasPulse && [NotificationIndicatorPulseClass, NotificationIndicatorPulseToneClass[props.tone]],
]);
const el = useTemplateRef<HTMLSpanElement>('el');

defineExpose({ el });
</script>

<template>
  <span ref="el" aria-hidden="true" v-bind="rest" :class="classes" />
</template>

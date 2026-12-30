<script lang="ts">
/** Defines props for the pause toggle of a moving component. */
export interface MotionPauseButtonProps {
  /** Whether the motion is paused. */
  readonly modelValue: boolean;

  /** The button's name, kept while paused; `aria-pressed` carries the state. */
  readonly label: string;
}
</script>

<script setup lang="ts">
import { Size, Tone } from '../../foundation/styles';
import { Button, ButtonVariant } from '../actions/button';

/** Renders the one pause toggle of the moving components. */
defineOptions({ name: 'MotionPauseButton' });

const props = defineProps<MotionPauseButtonProps>();

const emit = defineEmits<{
  /** Fires with the next paused state. */
  'update:modelValue': [isPaused: boolean];
}>();
</script>

<template>
  <Button
    :size="Size.Xs"
    :variant="ButtonVariant.Outline"
    :tone="Tone.Neutral"
    :aria-pressed="props.modelValue"
    @click="emit('update:modelValue', !props.modelValue)"
  >
    {{ props.label }}
  </Button>
</template>

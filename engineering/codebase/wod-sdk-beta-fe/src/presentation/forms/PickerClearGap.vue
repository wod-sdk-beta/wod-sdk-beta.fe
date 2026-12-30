<script lang="ts">
import type { InputSize } from './InputStyles';

/** Defines props for the room a trigger keeps free under its clear button. */
export interface PickerClearGapProps {
  /** The size of the trigger. Default `md`. */
  readonly size?: InputSize;
}

/** Contains the room per size: the button's box, and the 44px a finger's hit area takes outside the dense step. */
const GapClass: Record<InputSize, string> = {
  xs: 'size-4',
  sm: 'size-5 pointer-coarse:w-11',
  md: 'size-5 pointer-coarse:w-11',
  lg: 'size-6 pointer-coarse:w-11',
};

const DividerClass: Record<InputSize, string> = { xs: 'h-3', sm: 'h-3.5', md: 'h-4', lg: 'h-5' };
</script>

<script setup lang="ts">
import { Size, cn } from '../../foundation/styles';

/** Renders the empty room of a `PickerClearButton` and the line between it and the trigger's icon. */
defineOptions({ name: 'PickerClearGap' });

const props = withDefaults(defineProps<PickerClearGapProps>(), { size: Size.Md });
</script>

<template>
  <span aria-hidden="true" :class="cn('shrink-0', GapClass[props.size])" />
  <!-- `foreground/20` shows on every trigger surface. -->
  <span aria-hidden="true" :class="cn('w-px shrink-0 bg-foreground/20', DividerClass[props.size])" />
</template>

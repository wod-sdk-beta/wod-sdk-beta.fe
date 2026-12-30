<script lang="ts">
import { CoarseHitArea, FocusRing } from '../../foundation/styles';
import type { InputSize } from './InputStyles';

/** Defines props for the button that empties a picker. */
export interface PickerClearButtonProps {
  /** The accessible name, such as `Clear selection`. */
  readonly label: string;

  /** The size of the trigger it lies on. Default `md`. */
  readonly size?: InputSize;
}

const IconClass: Record<InputSize, string> = { xs: 'size-3', sm: 'size-3.5', md: 'size-4', lg: 'size-5' };

/** Contains the glyph's box per size; the target itself is never under 24px (WCAG 2.2 SC 2.5.8). */
const BoxClass: Record<InputSize, string> = { xs: 'size-4', sm: 'size-5', md: 'size-5', lg: 'size-6' };

/** Contains the 44px hit area of a finger; `xs` is the dense step and keeps its own. */
const TouchClass: Record<InputSize, string> = {
  xs: '',
  sm: CoarseHitArea.After,
  md: CoarseHitArea.After,
  lg: CoarseHitArea.After,
};
</script>

<script setup lang="ts">
import { X } from 'lucide-vue-next';
import { computed } from 'vue';
import { ButtonType } from '../../foundation/dom';
import { Size, useRootAttrs } from '../../foundation/styles';

/** Renders the × button that lies over a picker's trigger, beside its icon; the caller places it with `end-*`. */
defineOptions({ name: 'PickerClearButton', inheritAttrs: false });

const props = withDefaults(defineProps<PickerClearButtonProps>(), { size: Size.Md });

const iconClass = computed(() => IconClass[props.size]);

const { classes, rest } = useRootAttrs(() => [
  'absolute top-1/2 grid min-h-6 min-w-6 -translate-y-1/2 place-items-center rounded-full text-subtle-foreground',
  'transition-colors hover:bg-muted hover:text-foreground active:bg-muted active:text-foreground',
  FocusRing.Ring,
  BoxClass[props.size],
  TouchClass[props.size],
]);
</script>

<template>
  <button :type="ButtonType.Button" :aria-label="props.label" :class="classes" v-bind="rest">
    <X :class="iconClass" />
  </button>
</template>

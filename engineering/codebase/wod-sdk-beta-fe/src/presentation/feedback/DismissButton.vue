<script lang="ts">
import { X } from 'lucide-vue-next';

import { CoarseHitArea, useRootAttrs } from '../../foundation/styles';

/** Defines props for the close button of a notice. */
export interface DismissButtonProps {
  /** The button's accessible name. */
  readonly label: string;

  /** The size of the cross, in px. */
  readonly iconSize: number;
}
</script>

<script setup lang="ts">
import { Icon } from '../../foundation/icons';

/** Renders the close button `Alert` and `Banner` share; the caller's class gives it its box and dimming. */
defineOptions({ name: 'DismissButton', inheritAttrs: false });

const props = defineProps<DismissButtonProps>();

const emit = defineEmits<{
  /** Fires when the button is activated. */
  click: [];
}>();

const { classes, rest } = useRootAttrs(() => [
  'relative grid shrink-0 place-items-center rounded text-current transition-opacity',
  'hover:opacity-100 active:opacity-100',
  'focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-current',
  CoarseHitArea.After,
]);
</script>

<template>
  <button type="button" v-bind="rest" :aria-label="props.label" :class="classes" @click="emit('click')">
    <Icon :icon="X" :size="props.iconSize" />
  </button>
</template>

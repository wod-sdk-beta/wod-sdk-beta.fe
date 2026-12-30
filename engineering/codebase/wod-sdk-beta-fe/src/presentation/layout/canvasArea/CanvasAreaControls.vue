<script lang="ts">
import type { CanvasControls } from './CanvasModels';

/** @internal Defines props for the corner group of a `CanvasArea`. */
export interface CanvasAreaControlsProps {
  /** The state and actions the buttons read. */
  readonly controls: CanvasControls;

  /** The accessible names of the group and its buttons. */
  readonly labels: Readonly<Record<'controls' | 'zoomIn' | 'zoomOut' | 'reset' | 'fit', string>>;
}
</script>

<script setup lang="ts">
import { Maximize, Minus, Plus } from 'lucide-vue-next';
import { Icon } from '../../../foundation/icons';
import { CanvasControlClass, CanvasControlGroupClass, CanvasResetClass } from './CanvasArea.variants';

/** @internal Renders the zoom buttons of a `CanvasArea`, or what its `controls` slot puts there. */
defineOptions({ name: 'CanvasAreaControls' });

defineSlots<{
  /** Replaces the buttons. */
  default?(props: CanvasControls): unknown;
}>();

defineProps<CanvasAreaControlsProps>();
</script>

<template>
  <div role="group" :aria-label="labels.controls" :class="CanvasControlGroupClass" @pointerdown.stop>
    <slot v-bind="controls">
      <button
        type="button"
        :class="CanvasControlClass"
        :aria-label="labels.zoomOut"
        :disabled="!controls.canZoomOut"
        @click="controls.zoomOut"
      >
        <Icon :icon="Minus" :size="14" />
      </button>
      <button
        type="button"
        :class="CanvasResetClass"
        :aria-label="`${controls.percent}%, ${labels.reset}`"
        @click="controls.reset"
      >
        {{ controls.percent }}%
      </button>
      <button
        type="button"
        :class="CanvasControlClass"
        :aria-label="labels.zoomIn"
        :disabled="!controls.canZoomIn"
        @click="controls.zoomIn"
      >
        <Icon :icon="Plus" :size="14" />
      </button>
      <button type="button" :class="CanvasControlClass" :aria-label="labels.fit" @click="controls.fit">
        <Icon :icon="Maximize" :size="13" />
      </button>
    </slot>
  </div>
</template>

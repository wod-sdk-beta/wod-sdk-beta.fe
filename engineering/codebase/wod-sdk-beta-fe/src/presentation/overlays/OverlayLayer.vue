<script lang="ts">
import type { OverlayRoot } from './UseOverlayRoot';

/** Defines props for a modal panel. */
export interface OverlayLayerProps {
  /** The state of the overlay's root. */
  readonly context: OverlayRoot;

  /** Runs before focus enters the panel; `preventDefault()` leaves the move to the handler. */
  readonly onMountAutoFocus?: (event: CustomEvent) => void;

  /** Runs on a press outside the panel that no overlay above it took. */
  readonly onOutsidePress?: (event: PointerEvent) => void;
}
</script>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';
import { DismissableLayer, FocusScope } from '../../foundation/primitives';

/** Renders the panel that traps focus, closes on Escape and hands focus back to the trigger. */
defineOptions({ name: 'OverlayLayer', inheritAttrs: false });

/** The panel content. */
defineSlots<{ default(): unknown }>();

const props = defineProps<OverlayLayerProps>();

const layer = useTemplateRef<InstanceType<typeof DismissableLayer>>('layer');
const el = computed(() => layer.value?.el ?? null);

defineExpose({ el });
</script>

<template>
  <FocusScope
    as-child
    is-trapped
    can-loop
    is-modal
    :return-focus="() => props.context.triggerEl.value"
    :on-mount-auto-focus="props.onMountAutoFocus"
  >
    <DismissableLayer
      ref="layer"
      :can-dismiss-on-escape="props.context.dismissOnEscape.value"
      :on-escape="() => props.context.setOpen(false)"
      :on-outside-pointer-down="props.onOutsidePress"
      v-bind="$attrs"
    >
      <slot />
    </DismissableLayer>
  </FocusScope>
</template>

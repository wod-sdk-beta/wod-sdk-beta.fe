<script lang="ts">
import type { OverlayContext } from './UseOverlayRoot';

/** Defines props for the control that opens an overlay. */
export interface OverlayTriggerProps {
  /** The open state and the trigger element of the enclosing overlay. */
  readonly context: OverlayContext;

  /** Toggles the overlay on click instead of only opening it. Default `false`. */
  readonly canToggle?: boolean;

  /** Merges onto the single slot child instead of rendering a `<button>`. Default `false`. */
  readonly asChild?: boolean;
}
</script>

<script setup lang="ts">
import { computed, useTemplateRef, type ComponentPublicInstance } from 'vue';
import { ButtonType, openState } from '../../foundation/dom';
import { Primitive } from '../../foundation/primitives';
import { useOverlayTrigger } from './UseOverlayTrigger';

/** Renders the control that opens or toggles the enclosing overlay. */
defineOptions({ name: 'OverlayTrigger', inheritAttrs: false });

/** The trigger content. */
defineSlots<{ default(): unknown }>();

const props = withDefaults(defineProps<OverlayTriggerProps>(), { canToggle: false, asChild: false });

const inner = useTemplateRef<ComponentPublicInstance>('inner');
const el = useOverlayTrigger(props.context, inner);

const isOpen = computed(() => props.context.open.value);

/** Opens or toggles the overlay unless the caller's own handler prevented the click. */
function handleClick(event: MouseEvent): void {
  if (event.defaultPrevented) return;
  props.context.setOpen(props.canToggle ? !isOpen.value : true);
}

defineExpose({ el });
</script>

<template>
  <Primitive
    ref="inner"
    as="button"
    :as-child="props.asChild"
    :type="ButtonType.Button"
    aria-haspopup="dialog"
    :aria-expanded="isOpen"
    :data-state="openState(isOpen)"
    v-bind="$attrs"
    @click="handleClick"
  >
    <slot />
  </Primitive>
</template>

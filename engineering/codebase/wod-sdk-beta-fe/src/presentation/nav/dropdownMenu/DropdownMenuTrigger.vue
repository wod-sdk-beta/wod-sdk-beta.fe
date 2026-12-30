<script lang="ts">
import type { NativeButtonAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for the control that toggles a `DropdownMenu`. */
export interface DropdownMenuTriggerProps extends /* @vue-ignore */ NativeButtonAttributes {
  /** Merge onto the single slot child (e.g. a `<Button>`) instead of rendering a `<button>`. Default `false`. */
  readonly asChild?: boolean;
}
</script>

<script setup lang="ts">
import { computed, useAttrs, useTemplateRef } from 'vue';
import { Key, KeyExtensions } from '../../../foundation/dom';
import OverlayTrigger from '../../overlays/OverlayTrigger.vue';
import { MenuEdge } from '../menu/MenuEdge';
import { useDropdownMenuContext } from './DropdownMenuContext';

/** Renders the control that toggles the enclosing `DropdownMenu` and anchors its menu. */
defineOptions({ name: 'DropdownMenuTrigger', inheritAttrs: false });

/** The trigger content. */
defineSlots<{ default(): unknown }>();

const props = withDefaults(defineProps<DropdownMenuTriggerProps>(), { asChild: false });

const attrs = useAttrs();
const context = useDropdownMenuContext();
const trigger = useTemplateRef<InstanceType<typeof OverlayTrigger>>('trigger');

const el = computed(() => trigger.value?.el ?? null);

function handleClick(): void {
  context.openFocus.value = MenuEdge.First;
}

/** Opens at the first row, or at the last on ArrowUp. */
function handleKeydown(event: KeyboardEvent): void {
  if (event.defaultPrevented) return;
  const isUp = event.key === Key.ArrowUp;
  if (!isUp && event.key !== Key.ArrowDown && !KeyExtensions.isActivation(event)) return;
  event.preventDefault();
  context.openFocus.value = isUp ? MenuEdge.Last : MenuEdge.First;
  context.setOpen(true);
}

defineExpose({ el });
</script>

<template>
  <OverlayTrigger
    ref="trigger"
    :context="context"
    can-toggle
    :as-child="props.asChild"
    aria-haspopup="menu"
    v-bind="attrs"
    @click="handleClick"
    @keydown="handleKeydown"
  >
    <slot />
  </OverlayTrigger>
</template>

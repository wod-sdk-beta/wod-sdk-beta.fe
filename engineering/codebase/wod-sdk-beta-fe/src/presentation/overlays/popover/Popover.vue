<script lang="ts">
import { computed, inject, provide, type ComputedRef, type InjectionKey } from 'vue';
import { Placement } from '../../../foundation/primitives';
import { useOverlayRoot, type OverlayRoot, type OverlayRootProps } from '../UseOverlayRoot';

/** Defines what a `Popover` shares with its trigger and its panel. */
export interface PopoverContextValue extends OverlayRoot {
  readonly placement: ComputedRef<Placement>;
  readonly offset: ComputedRef<number>;
  readonly isModal: ComputedRef<boolean>;
}

export const popoverContextKey: InjectionKey<PopoverContextValue> = Symbol('wod.popover');

/** Returns the context of the enclosing `Popover`. */
export function usePopoverContext(): PopoverContextValue {
  const context = inject(popoverContextKey, null);
  if (!context) throw new Error('Popover.* must be used inside <Popover>');
  return context;
}

/** Defines props for the popover's root. */
export interface PopoverProps extends OverlayRootProps {
  /** Where the panel sits against its trigger. Default `bottom`. */
  readonly placement?: Placement;

  /** The distance between the trigger and the panel (px). Default 8. */
  readonly offset?: number;

  /** Traps focus in the panel and makes the page behind it inert. Default `false`. */
  readonly isModal?: boolean;
}
</script>

<script setup lang="ts">
/** Renders its slot and owns the open state of the popover in it. */
defineOptions({ name: 'Popover', inheritAttrs: false });

/** The `PopoverTrigger` and the `PopoverContent`. */
defineSlots<{ default(): unknown }>();

const props = withDefaults(defineProps<PopoverProps>(), {
  open: undefined,
  defaultOpen: false,
  canDismissOnOutsideClick: true,
  canDismissOnEscape: true,
  placement: Placement.Bottom,
  offset: 8,
  isModal: false,
});

const emit = defineEmits<{
  /** Fires when the popover opens or closes, for `v-model:open`. */
  'update:open': [open: boolean];
}>();

provide(popoverContextKey, {
  ...useOverlayRoot(props, emit),
  placement: computed(() => props.placement),
  offset: computed(() => props.offset),
  isModal: computed(() => props.isModal),
});
</script>

<template>
  <slot />
</template>

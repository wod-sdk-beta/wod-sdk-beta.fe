<script lang="ts">
import { computed, inject, provide, type ComputedRef, type InjectionKey } from 'vue';
import { Align } from '../../../foundation/styles';
import { useOverlayRoot, type OverlayRootProps, type OverlayRootWithIds } from '../UseOverlayRoot';
import type { DrawerSide } from './DrawerSide';

/** Defines what a `Drawer` shares with its trigger and its panel. */
export interface DrawerContextValue extends OverlayRootWithIds {
  /** The edge the panel slides in from. */
  readonly side: ComputedRef<DrawerSide>;
}

export const drawerContextKey: InjectionKey<DrawerContextValue> = Symbol('wod.drawer');

/** Returns the context of the enclosing `Drawer`. */
export function useDrawerContext(): DrawerContextValue {
  const context = inject(drawerContextKey, null);
  if (!context) throw new Error('Drawer.* must be used inside <Drawer>');
  return context;
}

/** Defines props for the drawer's root. */
export interface DrawerProps extends OverlayRootProps {
  /** The edge the panel slides in from; start and end mirror in right-to-left. Default `end`. */
  readonly side?: DrawerSide;
}
</script>

<script setup lang="ts">
/** Renders its slot and owns the open state of the drawer in it. */
defineOptions({ name: 'Drawer', inheritAttrs: false });

/** The `DrawerTrigger` and the `DrawerContent`. */
defineSlots<{ default(): unknown }>();

const props = withDefaults(defineProps<DrawerProps>(), {
  open: undefined,
  defaultOpen: false,
  canDismissOnOutsideClick: true,
  canDismissOnEscape: true,
  side: Align.End,
});

const emit = defineEmits<{
  /** Fires when the drawer opens or closes, for `v-model:open`. */
  'update:open': [open: boolean];
}>();

provide(drawerContextKey, {
  ...useOverlayRoot(props, emit, { idPrefix: 'drawer' }),
  side: computed(() => props.side),
});
</script>

<template>
  <slot />
</template>

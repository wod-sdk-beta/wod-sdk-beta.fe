<script lang="ts">
import { inject, type ComputedRef, type InjectionKey } from 'vue';
import type { Placement } from '@floating-ui/vue';
import type { OverlayRoot } from '../UseOverlayRoot';

/**
 * The value shared with `PopoverTrigger` / `PopoverContent`.
 *
 * React carried the trigger twice — a ref for imperative focus and a state copy
 * so an initially-open popover re-rendered anchored. A `shallowRef` is already
 * reactive, so one field covers both here.
 */
export interface PopoverContextValue extends OverlayRoot {
  placement: ComputedRef<Placement>;
  offset: ComputedRef<number>;
  isModal: ComputedRef<boolean>;
}

export const popoverContextKey: InjectionKey<PopoverContextValue> = Symbol('wod.popover');

export function usePopoverContext(): PopoverContextValue {
  const context = inject(popoverContextKey, null);
  if (!context) throw new Error('Popover.* must be used inside <Popover>');
  return context;
}

/** Controlled axes use their canonical Vue model names; each update event requests caller state. */
export interface PopoverProps {
  /** The open state, controlled. The `v-model:open` binding target. */
  readonly open?: boolean;

  /** The initial open state when uncontrolled. Default `false`. */
  readonly defaultOpen?: boolean;

  /** The Floating UI placement. Default `bottom`. */
  readonly placement?: Placement;

  /** The distance between anchor and panel in px. Default 8. */
  readonly offset?: number;

  /** Whether the panel is modal and traps focus. Default false. */
  readonly isModal?: boolean;

  /** The outside-click dismissal toggle. Default `true`. */
  readonly canDismissOnOutsideClick?: boolean;
  /** @deprecated Use `canDismissOnOutsideClick`; this alias is removed next release. */
  readonly dismissOnOutsideClick?: boolean;

  /** The Escape dismissal toggle. Default `true`. */
  readonly canDismissOnEscape?: boolean;
  /** @deprecated Use `canDismissOnEscape`; this alias is removed next release. */
  readonly dismissOnEscape?: boolean;
}
</script>

<script setup lang="ts">
import { computed, provide } from 'vue';
import { useOverlayRoot } from '../UseOverlayRoot';

/**
 * Renders only its slot, owning the open state and placement of the Popover tree below it.
 * React returned a bare context Provider, which has no element of its own.
 */
defineOptions({ name: 'Popover', inheritAttrs: false });

/** The Popover tree — `PopoverTrigger` and `PopoverContent`. React's `children`. */
defineSlots<{ default(): unknown }>();

/** `open` default to `undefined` so an absent prop cannot read as an explicit `false`. */
const props = withDefaults(defineProps<PopoverProps>(), {
  open: undefined,
  defaultOpen: false,
  placement: 'bottom',
  offset: 8,
  isModal: false,
  canDismissOnOutsideClick: undefined,
  dismissOnOutsideClick: undefined,
  canDismissOnEscape: undefined,
  dismissOnEscape: undefined,
});

const emit = defineEmits<{
  /** Fires when the popover opens or closes — the `v-model:open` half. */
  'update:open': [open: boolean];
}>();

const root = useOverlayRoot(props, emit);

provide(popoverContextKey, {
  ...root,
  placement: computed(() => props.placement),
  offset: computed(() => props.offset),
  isModal: computed(() => props.isModal),
});
</script>

<template>
  <slot />
</template>

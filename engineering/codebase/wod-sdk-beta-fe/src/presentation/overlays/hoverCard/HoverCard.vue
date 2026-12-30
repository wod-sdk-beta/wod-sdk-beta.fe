<script lang="ts">
import { inject, type ComputedRef, type InjectionKey } from 'vue';
import { Placement } from '../../../foundation/primitives';
import type { OpenStateProps } from '../../../foundation/state';
import { HoverChannel } from '../UseHoverIntent';
import type { OverlayContext } from '../UseOverlayRoot';

/** Defines what a `HoverCard` shares with its trigger and its panel. */
export interface HoverCardContextValue extends OverlayContext {
  /** Records one hover channel: any of them holds the card open, and it closes once none does. */
  readonly setHover: (channel: HoverChannel, isActive: boolean) => void;
  readonly placement: ComputedRef<Placement>;
  readonly offset: ComputedRef<number>;
}

export const hoverCardContextKey: InjectionKey<HoverCardContextValue> = Symbol('wod.hoverCard');

/** Returns the context of the enclosing `HoverCard`. */
export function useHoverCardContext(): HoverCardContextValue {
  const context = inject(hoverCardContextKey, null);
  if (!context) throw new Error('HoverCard.* must be used inside <HoverCard>');
  return context;
}

/** Defines props for the hover card's root. */
export interface HoverCardProps extends OpenStateProps {
  /** The dwell before opening on hover or focus (ms). Default 700. */
  readonly openDelayMs?: number;

  /** The grace before closing once the pointer and focus have left (ms). Default 300. */
  readonly closeDelayMs?: number;

  /** Where the card sits against its trigger. Default `bottom`. */
  readonly placement?: Placement;

  /** The distance between the trigger and the card (px). Default 8. */
  readonly offset?: number;
}
</script>

<script setup lang="ts">
import { computed, provide, watch } from 'vue';
import { useDismissableLayer } from '../../../foundation/primitives';
import { useHoverIntent } from '../UseHoverIntent';
import { useOverlayRoot } from '../UseOverlayRoot';

/** Renders its slot and owns the open state and the hover timing of the card in it. */
defineOptions({ name: 'HoverCard', inheritAttrs: false });

/** The `HoverCardTrigger` and the `HoverCardContent`. */
defineSlots<{ default(): unknown }>();

const props = withDefaults(defineProps<HoverCardProps>(), {
  open: undefined,
  defaultOpen: false,
  openDelayMs: 700,
  closeDelayMs: 300,
  placement: Placement.Bottom,
  offset: 8,
});

const emit = defineEmits<{
  /** Fires when the card opens or closes, for `v-model:open`. */
  'update:open': [open: boolean];
}>();

const { open, setOpen, triggerEl } = useOverlayRoot(props, emit);

const intent = useHoverIntent({
  openDelayMs: () => props.openDelayMs,
  closeDelayMs: () => props.closeDelayMs,
  onOpen: () => setOpen(true),
  onClose: () => setOpen(false),
});

function setHover(channel: HoverChannel, isActive: boolean): void {
  // The panel only holds a card that is open: entering one that is leaving must not bring it back.
  if (channel === HoverChannel.Panel && isActive && !open.value) return;
  if (intent.set(channel, isActive)) {
    intent.cancelClose();
    // Only the trigger opens: the panel and a channel letting go just keep an open card up.
    if (isActive && channel !== HoverChannel.Panel) intent.scheduleOpen();
    return;
  }
  intent.cancelOpen();
  intent.scheduleClose();
}

/* A card that closes under the pointer sends no `pointerleave`. */
watch(open, (isOpen) => {
  if (!isOpen) intent.set(HoverChannel.Panel, false);
});

/* WCAG 1.4.13: Escape hides the card without moving the pointer; an outside press passes through. */
useDismissableLayer({
  node: triggerEl,
  isEnabled: () => open.value && !intent.isClosing.value,
  isPassthrough: true,
  onEscape: () => {
    intent.reset();
    setOpen(false);
  },
});

provide(hoverCardContextKey, {
  open,
  setOpen,
  triggerEl,
  setHover,
  placement: computed(() => props.placement),
  offset: computed(() => props.offset),
});
</script>

<template>
  <slot />
</template>

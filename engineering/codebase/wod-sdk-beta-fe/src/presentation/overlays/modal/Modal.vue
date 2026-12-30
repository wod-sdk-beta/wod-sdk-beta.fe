<script lang="ts">
import { computed, inject, provide, type ComputedRef, type InjectionKey } from 'vue';
import { useOverlayRoot, type OverlayRootProps, type OverlayRootWithIds } from '../UseOverlayRoot';
import { ModalRole } from './ModalRole';

/** Defines what a `Modal` shares with its trigger and its panel. */
export interface ModalContextValue extends OverlayRootWithIds {
  /** The ARIA role of the panel. */
  readonly role: ComputedRef<ModalRole>;
}

export const modalContextKey: InjectionKey<ModalContextValue> = Symbol('wod.modal');

/** Returns the context of the enclosing `Modal`. */
export function useModalContext(): ModalContextValue {
  const context = inject(modalContextKey, null);
  if (!context) throw new Error('Modal.* must be used inside <Modal>');
  return context;
}

/** Defines props for the modal dialog's root. */
export interface ModalProps extends OverlayRootProps {
  /** The ARIA role of the panel; `AlertModal` sets it. Default `dialog`. */
  readonly role?: ModalRole;
}
</script>

<script setup lang="ts">
/** Renders its slot and owns the open state of the dialog in it. */
defineOptions({ name: 'Modal', inheritAttrs: false });

/** The `ModalTrigger` and the `ModalContent`. */
defineSlots<{ default(): unknown }>();

const props = withDefaults(defineProps<ModalProps>(), {
  open: undefined,
  defaultOpen: false,
  canDismissOnOutsideClick: true,
  canDismissOnEscape: true,
  role: ModalRole.Dialog,
});

const emit = defineEmits<{
  /** Fires when the dialog opens or closes, for `v-model:open`. */
  'update:open': [open: boolean];
}>();

provide(modalContextKey, {
  ...useOverlayRoot(props, emit, { idPrefix: 'modal' }),
  role: computed(() => props.role),
});
</script>

<template>
  <slot />
</template>

<script lang="ts">
import type { ModalProps } from '../modal';

/** Defines props for the alert dialog's root: `Modal`'s without the role and the outside-click dismissal it fixes. */
export type AlertModalProps = Omit<ModalProps, 'role' | 'canDismissOnOutsideClick'>;
</script>

<script setup lang="ts">
import { Modal, ModalRole } from '../modal';

/** Renders a `Modal` that asks for a decision: an `alertdialog` a click outside does not dismiss. */
defineOptions({ name: 'AlertModal', inheritAttrs: false });

/** The `ModalTrigger` and the `AlertModalContent`. */
defineSlots<{ default(): unknown }>();

const props = withDefaults(defineProps<AlertModalProps>(), {
  open: undefined,
  defaultOpen: false,
  canDismissOnEscape: true,
});

const emit = defineEmits<{
  /** Fires when the dialog opens or closes, for `v-model:open`. */
  'update:open': [open: boolean];
}>();
</script>

<template>
  <Modal
    v-bind="props"
    :role="ModalRole.AlertDialog"
    :can-dismiss-on-outside-click="false"
    @update:open="emit('update:open', $event)"
  >
    <slot />
  </Modal>
</template>

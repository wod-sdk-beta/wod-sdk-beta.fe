<script lang="ts">
import type { OpenStateProps } from '../../../foundation/state';
import { Tone, type ColorTone } from '../../../foundation/styles';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for the dialog that confirms a dangerous action, by its target's typed ID when `expected` is set. */
export interface TypedConfirmModalProps extends OpenStateProps, /* @vue-ignore */ NativeElementAttributes {
  /** The question the dialog asks; it names the dialog. */
  readonly title: string;

  /** The consequence under the title. The `description` slot is the rich override. */
  readonly description?: string;

  /** The exact text to type, such as the target's ID; without it the dialog has no field. */
  readonly expected?: string;

  /** Whether the action may run, beside the typed match; `false` while a slotted input is empty. Default `true`. */
  readonly canConfirm?: boolean;

  /** The field's label template; `{expected}` marks the expected text. Default `TypedConfirmField`'s. */
  readonly label?: string;

  /** The helper under the field. */
  readonly helper?: string;

  /** The refusal shown under the field, such as the API's reason for the last failed confirm. */
  readonly error?: string;

  /** The confirm button text. Default `"Confirm"`, localized. */
  readonly confirmLabel?: string;

  /** The cancel button text. Default `"Cancel"`, localized. */
  readonly cancelLabel?: string;

  /** The confirm button tone. Default `danger`. */
  readonly tone?: ColorTone;

  /** Runs with the typed text on confirm; a prop, since the dialog awaits what it returns. `@confirm` binds it too. */
  readonly onConfirm?: (typed: string) => unknown;
}
</script>

<script setup lang="ts">
import { computed, shallowRef, watch } from 'vue';
import { ButtonType, useHasListener, useHasSlot } from '../../../foundation/dom';
import { useLocaleDefaults } from '../../../foundation/i18n';
import { useOpenState } from '../../../foundation/state';
import { Severity } from '../../../foundation/styles';
import { Button, ButtonVariant } from '../../actions/button';
import Alert from '../../feedback/alert/Alert.vue';
import TypedConfirmField from '../../forms/typedConfirmField/TypedConfirmField.vue';
import { AlertModal, AlertModalContent } from '../alertModal';
import { ModalBody, ModalDescription, ModalFooter, ModalHeader, ModalTitle } from '../modal';
import { useConfirmAction } from '../UseConfirmAction';

/** Renders an alert dialog whose confirm button waits for the exact text and for the action it runs. */
defineOptions({ name: 'TypedConfirmModal', inheritAttrs: false });

defineSlots<{
  /** What the reader weighs before confirming, above the typed field. */
  default?(): unknown;

  /** The rich override for the `description` prop. */
  description?(): unknown;

  /** The confirm button's leading icon. */
  confirmIcon?(): unknown;
}>();

const componentProps = withDefaults(defineProps<TypedConfirmModalProps>(), {
  open: undefined,
  defaultOpen: false,
  canConfirm: true,
  tone: Tone.Danger,
});
const props = useLocaleDefaults(componentProps, 'TypedConfirmModal', {
  confirmLabel: 'Confirm',
  cancelLabel: 'Cancel',
});

const emit = defineEmits<{
  /** Fires when the dialog opens or closes, for `v-model:open`. */
  'update:open': [open: boolean];

  /** Fires when the reader dismisses without confirming: Cancel or Escape. */
  cancel: [];

  /** Fires on a throw, a rejection or a failed `Result`; unheard, the app gets the first two, dev warns the last. */
  error: [error: unknown];
}>();

const { open: isOpen, setOpen } = useOpenState(props, emit);
const typed = shallowRef('');
const hasErrorListener = useHasListener('error');
const { isPending, confirm } = useConfirmAction({
  isOpen: () => isOpen.value,
  run: () => props.onConfirm?.(typed.value),
  onDone: () => setOpen(false),
  onError: (error) => emit('error', error),
  isErrorListened: () => hasErrorListener.value,
});

/** Whether the typed text and the caller both allow the action. */
const isReady = computed(() => {
  if (!props.canConfirm) return false;
  return props.expected === undefined || (props.expected !== '' && typed.value === props.expected);
});
const hasDescriptionSlot = useHasSlot('description');
const hasDescription = computed(() => Boolean(props.description) || hasDescriptionSlot.value);

/** Clears the typed text for each opening and for each target. */
watch([isOpen, () => props.expected], ([open, expected], [wasOpen, previous]) => {
  if ((open && !wasOpen) || expected !== previous) typed.value = '';
});

/** Opens the dialog, or dismisses it and reports the cancel; a running confirm holds it open. */
function requestOpen(next: boolean): void {
  if (!next && isPending.value) return;
  const wasOpen = isOpen.value;
  setOpen(next);
  if (wasOpen && !next) emit('cancel');
}

/** Runs the action once it is allowed. */
function submit(): void {
  if (isReady.value) void confirm();
}
</script>

<template>
  <AlertModal :open="isOpen" :can-dismiss-on-escape="!isPending" @update:open="requestOpen">
    <AlertModalContent v-bind="$attrs" :aria-busy="isPending || undefined">
      <form class="flex min-h-0 flex-1 flex-col" novalidate @submit.prevent="submit">
        <ModalHeader>
          <ModalTitle>{{ props.title }}</ModalTitle>
          <ModalDescription v-if="hasDescription">
            <slot name="description">{{ props.description }}</slot>
          </ModalDescription>
        </ModalHeader>
        <ModalBody class="flex flex-col gap-4">
          <slot />
          <TypedConfirmField
            v-if="props.expected !== undefined"
            v-model="typed"
            :expected="props.expected"
            :label="props.label"
            :helper="props.helper"
            :is-read-only="isPending"
          />
          <Alert v-if="props.error" role="alert" :severity="Severity.Danger" :description="props.error" />
        </ModalBody>
        <ModalFooter>
          <Button
            :type="ButtonType.Button"
            :variant="ButtonVariant.Outline"
            :tone="Tone.Neutral"
            :is-disabled="isPending"
            @click="requestOpen(false)"
          >
            {{ props.cancelLabel }}
          </Button>
          <Button
            :type="ButtonType.Submit"
            :variant="ButtonVariant.Solid"
            :tone="props.tone"
            :is-disabled="!isReady"
            :is-loading="isPending"
          >
            <template v-if="$slots.confirmIcon" #leading><slot name="confirmIcon" /></template>
            {{ props.confirmLabel }}
          </Button>
        </ModalFooter>
      </form>
    </AlertModalContent>
  </AlertModal>
</template>

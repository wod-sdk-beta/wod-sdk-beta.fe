<script lang="ts">
import { Placement } from '../../../foundation/primitives';
import { Tone, type ColorTone } from '../../../foundation/styles';
import type { OpenStateProps } from '../../../foundation/state';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for the popover that confirms one action beside its trigger. */
export interface ConfirmPopoverProps extends OpenStateProps, /* @vue-ignore */ NativeElementAttributes {
  /** The question the popover asks; it names the panel. */
  readonly title: string;

  /** The consequence under the title. The `description` slot is the rich override. */
  readonly description?: string;

  /** The confirm button text. Default `"Confirm"`, localized. */
  readonly confirmLabel?: string;

  /** The cancel button text. Default `"Cancel"`, localized. */
  readonly cancelLabel?: string;

  /** The confirm button tone; `danger` marks a destructive action. Default `primary`. */
  readonly tone?: ColorTone;

  /** Where the panel sits against its trigger. Default `top`. */
  readonly placement?: Placement;

  /** The distance between the trigger and the panel (px). Default 8. */
  readonly offset?: number;

  /** Keeps the trigger from opening the popover. Default `false`. */
  readonly isDisabled?: boolean;

  /** Runs on confirm; a prop, since the popover awaits what it returns. `@confirm` binds it too. */
  readonly onConfirm?: () => unknown;
}
</script>

<script setup lang="ts">
import { computed } from 'vue';
import { useHasListener, useHasSlot } from '../../../foundation/dom';
import { useLocaleDefaults } from '../../../foundation/i18n';
import { useId } from '../../../foundation/identifiers';
import { useOpenState } from '../../../foundation/state';
import { Size } from '../../../foundation/styles';
import { Button, ButtonVariant } from '../../actions/button';
import { Popover, PopoverContent, PopoverTrigger } from '../popover';
import { useConfirmAction } from '../UseConfirmAction';

/** Renders its trigger and an anchored panel that asks to confirm or cancel one action. */
defineOptions({ name: 'ConfirmPopover', inheritAttrs: false });

defineSlots<{
  /** The trigger, one element. */
  default(): unknown;

  /** The rich override for the `description` prop. */
  description?(): unknown;
}>();

const componentProps = withDefaults(defineProps<ConfirmPopoverProps>(), {
  open: undefined,
  defaultOpen: false,
  tone: Tone.Primary,
  placement: Placement.Top,
  offset: 8,
  isDisabled: false,
});
const props = useLocaleDefaults(componentProps, 'ConfirmPopover', { confirmLabel: 'Confirm', cancelLabel: 'Cancel' });

const emit = defineEmits<{
  /** Fires when the popover opens or closes, for `v-model:open`. */
  'update:open': [open: boolean];

  /** Fires when the reader dismisses without confirming: Cancel, Escape or an outside press. */
  cancel: [];

  /** Fires on a throw, a rejection or a failed `Result`; unheard, the app gets the first two, dev warns the last. */
  error: [error: unknown];
}>();

const titleId = useId();
const descriptionId = useId();
const hasErrorListener = useHasListener('error');
const { open: isOpen, setOpen } = useOpenState(props, emit);
const { isPending, confirm } = useConfirmAction({
  isOpen: () => isOpen.value,
  run: () => props.onConfirm?.(),
  onDone: () => setOpen(false),
  onError: (error) => emit('error', error),
  isErrorListened: () => hasErrorListener.value,
});

const hasDescriptionSlot = useHasSlot('description');
const hasDescription = computed(() => Boolean(props.description) || hasDescriptionSlot.value);

/** Opens the popover, or dismisses it and reports the cancel; a running confirm holds it open. */
function requestOpen(next: boolean): void {
  if (next ? props.isDisabled : isPending.value) return;
  const wasOpen = isOpen.value;
  setOpen(next);
  if (wasOpen && !next) emit('cancel');
}
</script>

<template>
  <Popover
    :open="isOpen"
    :placement="props.placement"
    :offset="props.offset"
    :can-dismiss-on-escape="!isPending"
    :can-dismiss-on-outside-click="!isPending"
    @update:open="requestOpen"
  >
    <PopoverTrigger as-child :aria-disabled="props.isDisabled || undefined"><slot /></PopoverTrigger>
    <PopoverContent
      :aria-labelledby="titleId"
      :aria-describedby="hasDescription ? descriptionId : undefined"
      :aria-busy="isPending || undefined"
      v-bind="$attrs"
    >
      <div class="space-y-3">
        <div class="space-y-1">
          <p :id="titleId" class="text-sm font-medium text-foreground">{{ props.title }}</p>
          <p v-if="hasDescription" :id="descriptionId" class="text-sm text-muted-foreground">
            <slot name="description">{{ props.description }}</slot>
          </p>
        </div>
        <div class="flex justify-end gap-2">
          <Button :variant="ButtonVariant.Ghost" :size="Size.Sm" :is-disabled="isPending" @click="requestOpen(false)">
            {{ props.cancelLabel }}
          </Button>
          <Button
            :variant="ButtonVariant.Solid"
            :size="Size.Sm"
            :tone="props.tone"
            :is-loading="isPending"
            @click="confirm"
          >
            {{ props.confirmLabel }}
          </Button>
        </div>
      </div>
    </PopoverContent>
  </Popover>
</template>

<script lang="ts">
import type { ReportReceipt, ReportSend } from '../../../reporting';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines where a one-click report stands. */
export const ReportState = {
  /** Refers to a report not yet sent. */
  Idle: 'idle',
  /** Refers to a report on its way. */
  Sending: 'sending',
  /** Refers to a delivered report — its reference shows. */
  Sent: 'sent',
  /** Refers to a failed delivery — the button offers a retry. */
  Failed: 'failed',
} as const;

export type ReportState = (typeof ReportState)[keyof typeof ReportState];

/** Defines props for the one-click report button. */
export interface ReportButtonProps extends /* @vue-ignore */ NativeElementAttributes {
  /** Sends the report — a captured incident's `send`. A different function resets the button to idle. */
  readonly send: ReportSend;

  /** The label before sending. Default `"Report"`. */
  readonly label?: string;

  /** The label while sending. Default `"Sending…"`. */
  readonly sendingLabel?: string;

  /** The label once delivered. Default `"Reported"`. */
  readonly sentLabel?: string;

  /** The label after a failed delivery. Default `"Retry"`. */
  readonly retryLabel?: string;

  /** The status after a failed delivery. Default `"Couldn't send"`. */
  readonly failedLabel?: string;

  /** The word before the delivered report's reference. Default `"Ref"`. */
  readonly referenceLabel?: string;

  /** The announcement preceding the reference for assistive technology. Default `"Report sent."`. */
  readonly sentAnnouncement?: string;
}

/** @internal A GUID receipt id, shortened to its random tail: a UUID v7's head is its timestamp. */
const GuidRegex = /^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/iu;

/** Shortens a receipt id for display — a GUID's last eight hex digits, upper-cased; any other id as given. */
export function toReference(id: string): string {
  return GuidRegex.test(id) ? id.slice(-8).toUpperCase() : id;
}
</script>

<script setup lang="ts">
import { computed, shallowRef, watch } from 'vue';
import { CircleCheck, Flag, RotateCcw } from 'lucide-vue-next';
import { AttributeValue, DomEvent } from '../../../foundation/dom';
import { useLocaleDefaults } from '../../../foundation/i18n';
import { Size, useRootAttrs } from '../../../foundation/styles';
import Button from '../button/Button.vue';
import { ButtonVariant } from '../button/Button.variants';

/** Renders the Report button of a failure notice: Report, Sending…, then the reference, or a Retry. */
defineOptions({ name: 'ReportButton', inheritAttrs: false });

const componentProps = defineProps<ReportButtonProps>();
const props = useLocaleDefaults(componentProps, 'ReportButton', {
  label: 'Report',
  sendingLabel: 'Sending…',
  sentLabel: 'Reported',
  retryLabel: 'Retry',
  failedLabel: "Couldn't send",
  referenceLabel: 'Ref',
  sentAnnouncement: 'Report sent.',
});

const emit = defineEmits<{
  /** Fires when the report is delivered. */
  sent: [receipt: ReportReceipt];

  /** Fires when delivery fails. */
  error: [error: unknown];
}>();

const { classes, rest } = useRootAttrs(() => 'inline-flex items-center gap-2');

const state = shallowRef<ReportState>(ReportState.Idle);
const receipt = shallowRef<ReportReceipt | null>(null);

/* Bumped per send and per reset, so a late settle from a replaced `send` never lands on the new one. */
let run = 0;

const buttonLabel = computed(() => {
  if (state.value === ReportState.Sent) return props.sentLabel;
  if (state.value === ReportState.Failed) return props.retryLabel;
  return props.label;
});

const buttonIcon = computed(() => {
  if (state.value === ReportState.Sent) return CircleCheck;
  if (state.value === ReportState.Failed) return RotateCcw;
  return Flag;
});

/** Resets to idle for a new incident. */
watch(
  () => componentProps.send,
  () => {
    run += 1;
    state.value = ReportState.Idle;
    receipt.value = null;
  },
);

/** Sends once; focuses the button first, as Safari does not, so a hosting toast pauses its expiry. */
async function handleClick(event: MouseEvent): Promise<void> {
  (event.currentTarget as HTMLElement | null)?.focus();
  if (state.value === ReportState.Sending || state.value === ReportState.Sent) return;
  run += 1;
  const current = run;
  state.value = ReportState.Sending;
  try {
    const delivered = await componentProps.send();
    if (current !== run) return;
    receipt.value = delivered;
    state.value = ReportState.Sent;
    emit('sent', delivered);
  } catch (error) {
    if (current !== run) return;
    state.value = ReportState.Failed;
    emit(DomEvent.Error, error);
  }
}
</script>

<template>
  <span data-report-ignore :data-state="state" :class="classes" v-bind="rest">
    <Button
      :variant="ButtonVariant.Outline"
      :size="Size.Xs"
      :icon="buttonIcon"
      :is-loading="state === ReportState.Sending"
      :loading-label="props.sendingLabel"
      :aria-disabled="state === ReportState.Sent ? AttributeValue.True : undefined"
      @click="handleClick"
    >
      {{ buttonLabel }}
    </Button>
    <span role="status" class="text-xs text-muted-foreground">
      <template v-if="state === ReportState.Sent && receipt">
        <span class="sr-only">{{ props.sentAnnouncement }}</span>
        {{ props.referenceLabel }} <span class="font-mono">{{ toReference(receipt.id) }}</span>
      </template>
      <template v-else-if="state === ReportState.Failed">{{ props.failedLabel }}</template>
    </span>
  </span>
</template>

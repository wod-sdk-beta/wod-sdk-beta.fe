<script lang="ts">
import type { NativeElementAttributes } from '../NativeElementAttributes';

/** Defines props for the Back and Next row of a wizard. */
export interface WizardFormFooterProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The Back button's text. Default `"Back"`, localized. Fill the `prevLabel` slot instead for richer content. */
  readonly prevLabel?: string | number;

  /** The Next button's text. Default `"Next"`, localized. Fill the `nextLabel` slot instead for richer content. */
  readonly nextLabel?: string | number;

  /** Next's text on the last step. Default `"Finish"`, localized. Fill the `submitLabel` slot for richer content. */
  readonly submitLabel?: string | number;

  /** Whether the row offers Back after the first step. Default `true`. */
  readonly showPrev?: boolean;
}
</script>

<script setup lang="ts">
import { computed, nextTick, useTemplateRef, watch } from 'vue';
import { ButtonType } from '../../../foundation/dom';
import { useLocaleDefaults } from '../../../foundation/i18n';
import { useRootAttrs } from '../../../foundation/styles';
import { useWizard } from './WizardFormContext';

/** Renders the Back and Next row of a wizard, where Next finishes the last step. */
defineOptions({ name: 'WizardFormFooter', inheritAttrs: false });

const componentProps = withDefaults(defineProps<WizardFormFooterProps>(), { showPrev: true });
const props = useLocaleDefaults(componentProps, 'WizardFormFooter', {
  prevLabel: 'Back',
  nextLabel: 'Next',
  submitLabel: 'Finish',
});

defineSlots<{
  /** Replaces the Back button's text. */
  prevLabel?(): unknown;
  /** Replaces the Next button's text. */
  nextLabel?(): unknown;
  /** Replaces Next's text on the last step. */
  submitLabel?(): unknown;
}>();

const wizard = useWizard();
const el = useTemplateRef<HTMLDivElement>('el');
const { classes, rest } = useRootAttrs(() => 'mt-2 flex items-center justify-between gap-3');

const backButton = useTemplateRef<HTMLButtonElement>('backButton');
const nextButton = useTemplateRef<HTMLButtonElement>('nextButton');
const showBack = computed(() => props.showPrev && wizard.canGoBack && wizard.currentIndex !== 0);

/* Back leaves on the first step, and would take the keyboard with it. */
watch(showBack, async () => {
  const button = backButton.value;
  if (!button || button.ownerDocument.activeElement !== button) return;
  await nextTick();
  nextButton.value?.focus();
});

/** The rendered root. */
defineExpose({ el });
</script>

<template>
  <div ref="el" v-bind="rest" :class="classes">
    <!-- `aria-disabled`, not `disabled`, while the wizard is busy: a disabled button drops the keyboard. -->
    <button
      v-if="showBack"
      ref="backButton"
      :type="ButtonType.Button"
      :aria-disabled="wizard.isPending || undefined"
      class="inline-flex h-9 items-center rounded-md border border-border bg-background px-4 text-sm font-medium hover:bg-muted active:bg-muted aria-disabled:opacity-50"
      @click="wizard.back()"
    >
      <slot name="prevLabel">{{ props.prevLabel }}</slot>
    </button>
    <span v-else />
    <button
      ref="nextButton"
      :type="ButtonType.Button"
      :aria-disabled="wizard.isPending || undefined"
      :aria-busy="wizard.isPending || undefined"
      class="inline-flex h-9 items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90 active:bg-primary/90 aria-disabled:opacity-50"
      @click="wizard.next()"
    >
      <span v-if="wizard.isPending" aria-hidden="true">…</span>
      <!-- The text stays as the button's name while the dots stand in for it. -->
      <span :class="{ 'sr-only': wizard.isPending }">
        <slot v-if="wizard.currentStep?.isFinal" name="submitLabel">{{ props.submitLabel }}</slot>
        <slot v-else name="nextLabel">{{ props.nextLabel }}</slot>
      </span>
    </button>
  </div>
</template>

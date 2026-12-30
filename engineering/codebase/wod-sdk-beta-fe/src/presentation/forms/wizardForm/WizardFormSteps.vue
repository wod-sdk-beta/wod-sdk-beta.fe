<script lang="ts">
import { ButtonType, isRightToLeft, Key } from '../../../foundation/dom';
import type { NativeElementAttributes } from '../NativeElementAttributes';

/** Defines no props of its own; every attribute goes to the strip. */
// eslint-disable-next-line @typescript-eslint/no-empty-object-type -- an exported name, for the day it takes a prop
export interface WizardFormStepsProps extends /* @vue-ignore */ NativeElementAttributes {}

/** Contains how far each arrow key moves along the strip, before the reading direction. */
const KeySteps: Readonly<Record<string, 1 | -1>> = {
  [Key.ArrowRight]: 1,
  [Key.ArrowDown]: 1,
  [Key.ArrowLeft]: -1,
  [Key.ArrowUp]: -1,
};
</script>

<script setup lang="ts">
import { onBeforeUnmount, useTemplateRef } from 'vue';
import { useLocale } from '../../../foundation/i18n';
import { useRootAttrs } from '../../../foundation/styles';
import { wizardFormTabVariants } from './WizardForm.variants';
import { useWizard, WizardFormPart, wizardPartId, type StepInfo } from './WizardFormContext';

/** Renders the strip of steps, where the reader returns to a visited one while the wizard allows it. */
defineOptions({ name: 'WizardFormSteps', inheritAttrs: false });

defineProps<WizardFormStepsProps>();

const locale = useLocale();
const wizard = useWizard();
const el = useTemplateRef<HTMLDivElement>('el');
const { classes, rest } = useRootAttrs(() => 'flex items-center gap-2 overflow-x-auto');

/* Registered in setup, so the panels are named by their tabs from the first render. */
onBeforeUnmount(wizard.registerStrip());

function partId(step: StepInfo, part: WizardFormPart): string {
  return wizardPartId(wizard.idBase, part, step.id);
}

/** Checks whether the strip has its one tab stop here: the active step, or the first one while none is. */
function isTabStop(index: number): boolean {
  return index === Math.max(0, wizard.currentIndex);
}

function canJump(step: StepInfo): boolean {
  return wizard.canGoBack && wizard.visited.has(step.id);
}

function jumpTo(step: StepInfo): void {
  if (canJump(step) && !wizard.isPending) wizard.goTo(step.id);
}

/** Returns the tab a key leads to from another, before wrapping, or `undefined` for a key the strip leaves alone. */
function targetOf(key: string, index: number, count: number): number | undefined {
  if (key === Key.Home) return 0;
  if (key === Key.End) return count - 1;
  const step = KeySteps[key];
  if (step === undefined) return undefined;
  const isMirrored = (key === Key.ArrowRight || key === Key.ArrowLeft) && isRightToLeft(el.value);
  return index + (isMirrored ? -step : step);
}

/** Moves the focus along the strip, wrapping at its ends; Enter or Space then opens the step. */
function onKeyDown(event: KeyboardEvent): void {
  const tabs = [...(el.value?.querySelectorAll<HTMLElement>('[role=tab]') ?? [])];
  const index = tabs.indexOf(event.target as HTMLElement);
  const target = index < 0 ? undefined : targetOf(event.key, index, tabs.length);
  if (target === undefined) return;
  event.preventDefault();
  tabs[(target + tabs.length) % tabs.length]?.focus();
}

/** The rendered strip. */
defineExpose({ el });
</script>

<template>
  <div
    ref="el"
    role="tablist"
    :aria-label="locale.t('WizardFormSteps.steps', undefined, 'Steps')"
    v-bind="rest"
    :class="classes"
    @keydown="onKeyDown"
  >
    <button
      v-for="(step, index) in wizard.steps"
      :id="partId(step, WizardFormPart.Tab)"
      :key="step.id"
      :type="ButtonType.Button"
      role="tab"
      :tabindex="isTabStop(index) ? 0 : -1"
      :aria-controls="wizard.currentIndex === index ? partId(step, WizardFormPart.Panel) : undefined"
      :aria-selected="wizard.currentIndex === index"
      :aria-disabled="!canJump(step) || undefined"
      :class="
        wizardFormTabVariants({
          isCurrent: wizard.currentIndex === index,
          isVisited: wizard.visited.has(step.id),
          canJump: canJump(step),
        })
      "
      @click="jumpTo(step)"
    >
      <span class="grid h-5 w-5 place-items-center rounded-full bg-background/20 text-[10px]">{{ index + 1 }}</span>
      {{ step.label ?? step.id }}
      <span v-if="step.isOptional" class="ms-1 text-[10px] opacity-70">
        {{ locale.t('WizardFormSteps.optional', undefined, '(optional)') }}
      </span>
    </button>
  </div>
</template>

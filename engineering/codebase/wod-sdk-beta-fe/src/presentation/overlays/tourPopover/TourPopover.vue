<script lang="ts">
import { AttributeValue } from '../../../foundation/dom';
import type { OpenStateProps } from '../../../foundation/state';
import { Side, Size, Tone } from '../../../foundation/styles';
import { ButtonVariant } from '../../actions/button';
import type { TourPopoverStep } from './TourPopoverStep';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for the tour. */
export interface TourPopoverProps extends OpenStateProps, /* @vue-ignore */ NativeElementAttributes {
  /** The steps, in the order they are walked. */
  readonly steps: ReadonlyArray<TourPopoverStep>;

  /** The index of the shown step, controlled. */
  readonly currentStep?: number;

  /** The first step when uncontrolled. Default 0. */
  readonly defaultCurrentStep?: number;

  /** The space left clear around a spotlighted target (px). Default 8. */
  readonly padding?: number;

  /** The Next button text. Default `"Next"`, localized. */
  readonly nextLabel?: string;

  /** The last step's finish button text. Default `"Done"`, localized. */
  readonly doneLabel?: string;

  /** The Skip button text. Default `"Skip"`, localized. */
  readonly skipLabel?: string;

  /** The Back button text. Default `"Back"`, localized. */
  readonly prevLabel?: string;

  /** The step announcement with `{current}`, `{total}`, `{title}`. Default `Step {current} of {total}: {title}`. */
  readonly stepLabel?: string;
}
</script>

<script setup lang="ts">
import { computed, nextTick, shallowRef, useTemplateRef, watch } from 'vue';
import { useReducedMotion } from '../../../foundation/device';
import { interpolate, useLocaleDefaults } from '../../../foundation/i18n';
import { useId } from '../../../foundation/identifiers';
import { Announce, DismissableLayer, Portal, Presence } from '../../../foundation/primitives';
import { useControlled, useOpenState } from '../../../foundation/state';
import { useRootAttrs } from '../../../foundation/styles';
import { Button } from '../../actions/button';
import { TourPopoverClass } from './TourPopover.variants';
import TourPopoverSpotlight from './TourPopoverSpotlight.vue';
import { useTourPosition } from './UseTourPosition';
import { useTourTarget, useTourTaskClick } from './UseTourTarget';

/** Renders a tour: a click-through spotlight on each step's target and a panel that walks the steps. */
defineOptions({ name: 'TourPopover', inheritAttrs: false });

defineSlots<{
  /** Rich step content in place of the plain `description` text; it describes the panel. */
  description?(props: { step: TourPopoverStep; index: number }): unknown;
}>();

const componentProps = withDefaults(defineProps<TourPopoverProps>(), {
  // Declared required, so Vue still warns; the default keeps an absent value out of the indexed read of `step`.
  steps: () => [],
  // Without it Vue reads an absent boolean as `false`: a controlled, closed tour.
  open: undefined,
  defaultOpen: false,
  defaultCurrentStep: 0,
  padding: 8,
});
const props = useLocaleDefaults(componentProps, 'TourPopover', {
  nextLabel: 'Next',
  doneLabel: 'Done',
  skipLabel: 'Skip',
  prevLabel: 'Back',
  stepLabel: 'Step {current} of {total}: {title}',
});

const emit = defineEmits<{
  /** Fires when the tour opens or closes; a close follows Done, Skip or Escape. */
  'update:open': [open: boolean];

  /** Fires when the reader moves to a different step. */
  'update:currentStep': [index: number];

  /** Fires when the reader presses Done on the last step. */
  complete: [];

  /** Fires when the reader abandons the tour with Skip or Escape. */
  skip: [];

  /** Fires after the current step's required interaction happens on its live target. */
  'task-complete': [index: number];
}>();

const { open: isOpen, setOpen } = useOpenState(props, emit);
const { value: stepIndex, setValue: setStepIndex } = useControlled<number>({
  controlled: () => props.currentStep,
  default: () => props.defaultCurrentStep,
  onChange: (value) => emit('update:currentStep', value),
});

const step = computed(() => props.steps[stepIndex.value]);
const layer = useTemplateRef<{ readonly el: HTMLElement | null }>('layer');
const panel = computed(() => layer.value?.el ?? null);
const nextButton = useTemplateRef<InstanceType<typeof Button>>('nextButton');
const completedSteps = shallowRef<ReadonlySet<number>>(new Set());
const restoreFocus = shallowRef<HTMLElement | null>(null);
const { classes, rest } = useRootAttrs(() => TourPopoverClass.Panel);
const titleId = useId('tour-title');
const descriptionId = useId('tour-desc');

/** Hands focus back to where it was before the tour opened. */
function focusOpener(): void {
  restoreFocus.value?.focus({ preventScroll: true });
}

// The tour is not modal, so it keeps and restores the caller's focus itself.
watch(
  isOpen,
  (now, before) => {
    if (typeof document === 'undefined') return;
    if (now && !before) {
      restoreFocus.value = document.activeElement as HTMLElement | null;
      completedSteps.value = new Set();
    }
    if (!now && before) focusOpener();
  },
  { immediate: true, flush: 'post' },
);

const target = useTourTarget({ isOpen, stepIndex, step, panel, isMotionReduced: useReducedMotion() });
const { rect, isMissing } = target;
const panelStyle = useTourPosition(target, panel, () => step.value?.side ?? Side.Bottom);

useTourTaskClick({
  isOpen,
  step,
  stepIndex,
  onComplete: (index) => {
    completedSteps.value = new Set(completedSteps.value).add(index);
    emit('task-complete', index);
    void nextTick(() => nextButton.value?.el?.focus({ preventScroll: true }));
  },
});

/** A task whose target is missing cannot be done, so it holds nothing back. */
const isTaskComplete = computed(
  () => !step.value?.isCompletedByTargetClick || isMissing.value || completedSteps.value.has(stepIndex.value),
);
const isLastStep = computed(() => stepIndex.value >= props.steps.length - 1);

/** Shows the next step, or finishes the tour on the last one; a tour that is closing takes no press. */
function goNext(): void {
  if (!isOpen.value || !isTaskComplete.value) return;
  if (!isLastStep.value) return setStepIndex(stepIndex.value + 1);
  setOpen(false);
  emit('complete');
}

/** Shows the step before. */
function goBack(): void {
  if (isOpen.value && stepIndex.value > 0) setStepIndex(stepIndex.value - 1);
}

/** Abandons the tour, on Skip and on Escape. */
function skip(): void {
  if (!isOpen.value) return;
  setOpen(false);
  emit('skip');
}

const announcement = computed(() =>
  step.value?.title
    ? interpolate(props.stepLabel, {
        current: stepIndex.value + 1,
        total: props.steps.length,
        title: step.value.title,
      })
    : '',
);
</script>

<template>
  <!-- `layer` is the panel: it outlives `isOpen` for as long as `Presence` plays its exit. -->
  <Portal v-if="step && (isOpen || layer)">
    <!-- Gated on `isOpen`, so the scrim clears at once; skipped without a target, so it never blocks the page. -->
    <TourPopoverSpotlight v-if="isOpen && rect" :rect="rect" :padding="props.padding" />

    <Presence v-if="panelStyle" :is-present="isOpen">
      <DismissableLayer
        ref="layer"
        data-tour-popover=""
        :data-task-required="step.isCompletedByTargetClick ? AttributeValue.True : AttributeValue.False"
        tabindex="-1"
        role="dialog"
        :aria-modal="AttributeValue.False"
        :aria-labelledby="step.title ? titleId : undefined"
        :aria-describedby="step.description || $slots.description ? descriptionId : undefined"
        :on-escape="skip"
        v-bind="rest"
        :style="panelStyle"
        :class="classes"
      >
        <div v-if="step.title" :id="titleId" :class="TourPopoverClass.Title">{{ step.title }}</div>
        <div
          v-if="step.description || $slots.description"
          :id="descriptionId"
          :class="[TourPopoverClass.Description, step.title && 'mt-1.5']"
        >
          <slot name="description" :step="step" :index="stepIndex">{{ step.description }}</slot>
        </div>
        <p v-if="step.taskHint && !isTaskComplete" :class="TourPopoverClass.Hint">{{ step.taskHint }}</p>
        <div class="mt-3 flex items-center justify-between gap-3">
          <span class="text-xs text-muted-foreground"> {{ stepIndex + 1 }} / {{ props.steps.length }} </span>
          <div class="flex items-center gap-2">
            <Button
              :variant="ButtonVariant.Ghost"
              :tone="Tone.Neutral"
              :size="Size.Xs"
              :is-disabled="false"
              :class="TourPopoverClass.Skip"
              @click="skip"
            >
              {{ props.skipLabel }}
            </Button>
            <Button
              v-if="stepIndex > 0"
              :variant="ButtonVariant.Outline"
              :tone="Tone.Neutral"
              :size="Size.Xs"
              :is-disabled="false"
              :class="[TourPopoverClass.Action, TourPopoverClass.Back]"
              @click="goBack"
            >
              {{ props.prevLabel }}
            </Button>
            <Button
              ref="nextButton"
              :size="Size.Xs"
              :is-disabled="!isTaskComplete"
              :class="[TourPopoverClass.Action, TourPopoverClass.Next]"
              @click="goNext"
            >
              {{ isLastStep ? props.doneLabel : props.nextLabel }}
            </Button>
          </div>
        </div>
      </DismissableLayer>
    </Presence>

    <Announce politeness="polite">{{ announcement }}</Announce>
  </Portal>
</template>

<script lang="ts">
import { Check } from 'lucide-vue-next';

import { cn, Orientation, useRootAttrs } from '../../../foundation/styles';
import { StepStatus } from '../../display/stepperGroup/StepperGroupContext';
import type { NativeOrderedListAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for the step progress indicator. */
export interface ProgressStepsIndicatorProps extends /* @vue-ignore */ NativeOrderedListAttributes {
  /** The step labels in order. */
  readonly steps: ReadonlyArray<string>;

  /** The index of the active step, from 0; the steps before it are complete. */
  readonly currentStep: number;

  /** The layout direction. Default `horizontal`. */
  readonly orientation?: Orientation;
}
</script>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';

import { Icon } from '../../../foundation/icons';
import { ProgressStepMarkerClass } from './ProgressStepsIndicator.variants';

/** Renders numbered step markers joined by connectors; `StepperGroup` is the wizard with content. */
defineOptions({ name: 'ProgressStepsIndicator', inheritAttrs: false });

const props = withDefaults(defineProps<ProgressStepsIndicatorProps>(), {
  orientation: Orientation.Horizontal,
});

const el = useTemplateRef<HTMLOListElement>('el');

const isHorizontal = computed(() => props.orientation === Orientation.Horizontal);

const { classes, rest } = useRootAttrs(() => [
  'flex',
  isHorizontal.value ? 'flex-row items-center gap-2' : 'flex-col gap-3',
]);

/** The status of the step at an index, which drives its marker and label. */
function statusAt(index: number): StepStatus {
  if (index === props.currentStep) return StepStatus.Active;
  return index < props.currentStep ? StepStatus.Complete : StepStatus.Pending;
}

const itemClasses = (index: number) =>
  cn('flex items-center gap-2', isHorizontal.value && index < props.steps.length - 1 && 'flex-1');

const markerClasses = (index: number) =>
  cn('grid h-7 w-7 place-items-center rounded-full text-xs font-medium', ProgressStepMarkerClass[statusAt(index)]);

const labelClasses = (index: number) =>
  cn('text-sm', statusAt(index) === StepStatus.Pending ? 'text-muted-foreground' : 'text-foreground');

const connectorClasses = (index: number) => cn('h-px flex-1', index < props.currentStep ? 'bg-primary' : 'bg-border');

defineExpose({ el });
</script>

<template>
  <ol ref="el" v-bind="rest" :class="classes">
    <li v-for="(label, i) in props.steps" :key="i" :class="itemClasses(i)">
      <span :class="markerClasses(i)" :aria-current="statusAt(i) === StepStatus.Active ? 'step' : undefined">
        <Icon v-if="statusAt(i) === StepStatus.Complete" :icon="Check" :size="14" />
        <template v-else>{{ i + 1 }}</template>
      </span>
      <span :class="labelClasses(i)">{{ label }}</span>
      <span v-if="isHorizontal && i < props.steps.length - 1" :class="connectorClasses(i)" aria-hidden="true" />
    </li>
  </ol>
</template>

<script lang="ts">
import type { NativeButtonAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for one step. */
export interface StepperGroupStepProps extends /* @vue-ignore */ Omit<NativeButtonAttributes, 'disabled'> {
  /** The value this step selects, which pairs it with the panel of the same value. */
  readonly value: string;

  /** The line under the step title; the `description` slot replaces it. */
  readonly description?: string | number;

  /** Whether the step is disabled. Default `false`. */
  readonly isDisabled?: boolean;
}
</script>

<script setup lang="ts">
import { computed, mergeProps, onBeforeUnmount, shallowRef, watch } from 'vue';
import { Check } from 'lucide-vue-next';
import { dataAttr } from '../../../foundation/dom';
import { useLocale } from '../../../foundation/i18n';
import { useRovingFocusItem, VisuallyHidden } from '../../../foundation/primitives';
import { cn, FocusRing, Orientation, useRootAttrs } from '../../../foundation/styles';
import { StepMarkerClass } from './StepperGroup.variants';
import { panelIdOf, tabIdOf } from '../tabsGroup/TabsGroupContext';
import { StepStatus, useStepperContext } from './StepperGroupContext';

/** Renders one step as a number or tick button with its label and description, then a connector. */
defineOptions({ name: 'StepperGroupStep', inheritAttrs: false });

const slots = defineSlots<{
  /** The step title. */
  default(): unknown;

  /** The line under the title, in place of the `description` prop. */
  description?(): unknown;
}>();

const props = withDefaults(defineProps<StepperGroupStepProps>(), { description: undefined, isDisabled: false });

const { classes: buttonClass, rest } = useRootAttrs(() => [
  'group flex items-center gap-2 rounded-sm text-start text-sm',
  FocusRing.Ring,
  props.isDisabled && 'pointer-events-none opacity-50',
]);
const stepper = useStepperContext();
const locale = useLocale();
const el = shallowRef<HTMLButtonElement | null>(null);

const token = Symbol('wod.stepperStep');
watch(
  () => props.value,
  (value) => stepper.registerStep(token, value, () => el.value),
  { immediate: true },
);
onBeforeUnmount(() => stepper.unregisterStep(token));

const index = computed(() => stepper.steps.indexOf(props.value));
const activeIndex = computed(() => stepper.steps.indexOf(stepper.value));

const status = computed<StepStatus>(() => {
  if (index.value < activeIndex.value) return StepStatus.Complete;
  return index.value === activeIndex.value ? StepStatus.Active : StepStatus.Pending;
});

// The active step is the strip's Tab stop. Bound through `bindings`, so `tabindex` follows the group.
const item = useRovingFocusItem({ isActive: () => status.value === StepStatus.Active });

const stepId = computed(() => tabIdOf(stepper.baseId, props.value));
const panelId = computed(() => panelIdOf(stepper.baseId, props.value));
const stepNumber = computed(() => index.value + 1);

const showConnector = computed(
  () => stepper.orientation === Orientation.Horizontal && index.value < stepper.steps.length - 1,
);

const markerClass = computed(() =>
  cn(
    'grid h-7 w-7 shrink-0 place-items-center rounded-full border-2 text-xs font-semibold transition-colors',
    StepMarkerClass[status.value],
  ),
);

const titleClass = computed(() =>
  cn('font-medium', status.value === StepStatus.Pending ? 'text-muted-foreground' : 'text-foreground'),
);

const connectorClass = computed(() =>
  cn('h-px flex-1 transition-colors', status.value === StepStatus.Pending ? 'bg-border' : 'bg-primary'),
);

// `mergeProps`, not a spread: both sides may carry `onFocus`, and each must run.
const bindings = computed(() => mergeProps(rest.value, { ...item }));

/** Checks for the second line; read during render, since slot presence is not reactive. */
function hasDescription(): boolean {
  return (props.description != null && props.description !== '') || Boolean(slots.description);
}

/** Feeds the step button to the roving group and to the exposed handle. */
function setRef(node: unknown): void {
  el.value = (node ?? null) as HTMLButtonElement | null;
  item.ref(node);
}

/** Selects the step, unless the caller's own click handler, which runs first, prevented the default. */
function onClick(event: MouseEvent): void {
  if (event.defaultPrevented || props.isDisabled) return;
  stepper.setValue(props.value);
}

defineExpose({ el });
</script>

<template>
  <div class="flex flex-1 items-center gap-2">
    <!-- `bindings` follows the own attributes, and the own click runs after the caller's. -->
    <button
      :id="stepId"
      type="button"
      role="tab"
      :aria-selected="status === StepStatus.Active"
      :aria-controls="panelId"
      :aria-current="status === StepStatus.Active ? 'step' : undefined"
      :data-status="status"
      :data-disabled="dataAttr(isDisabled)"
      :disabled="isDisabled"
      v-bind="bindings"
      :ref="setRef"
      :class="buttonClass"
      @click="onClick"
    >
      <span aria-hidden="true" :class="markerClass">
        <Check v-if="status === StepStatus.Complete" class="h-4 w-4" />
        <template v-else>{{ stepNumber }}</template>
      </span>
      <span class="flex flex-col">
        <span :class="titleClass"><slot /></span>
        <VisuallyHidden v-if="status === StepStatus.Complete">
          {{ locale.t('StepperGroupStep.complete', undefined, 'Completed') }}
        </VisuallyHidden>
        <span v-if="hasDescription()" class="text-xs text-muted-foreground">
          <slot name="description">{{ description }}</slot>
        </span>
      </span>
    </button>
    <span v-if="showConnector" aria-hidden="true" :class="connectorClass" />
  </div>
</template>

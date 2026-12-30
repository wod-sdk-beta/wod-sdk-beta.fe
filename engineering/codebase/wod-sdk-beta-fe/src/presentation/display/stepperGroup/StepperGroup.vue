<script lang="ts">
import { Orientation } from '../../../foundation/styles';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for the stepper root. */
export interface StepperGroupProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The controlled active step value; the `v-model` binding target. */
  readonly modelValue?: string;

  /** The initial active step value when uncontrolled. */
  readonly defaultValue?: string;

  /** The layout axis. Default `horizontal`. */
  readonly orientation?: Orientation;
}

/** @internal A registered step. */
interface StepRecord {
  readonly token: symbol;
  readonly value: string;
  readonly getNode?: () => Element | null;
}
</script>

<script setup lang="ts">
import { provide, shallowRef, useTemplateRef, watch } from 'vue';
import { DomOrderExtensions } from '../../../foundation/dom';
import { useId } from '../../../foundation/identifiers';
import { useControlled } from '../../../foundation/state';
import { useRootAttrs } from '../../../foundation/styles';
import { StepperGroupKey, type StepperGroupContextValue } from './StepperGroupContext';

/** Renders the stepper root, which owns the active step value for the strip and the panels below it. */
defineOptions({ name: 'StepperGroup', inheritAttrs: false });

defineSlots<{
  /** The `StepperGroupList` and the `StepperGroupPanel` children. */
  default(): unknown;
}>();

const props = withDefaults(defineProps<StepperGroupProps>(), {
  orientation: Orientation.Horizontal,
  modelValue: undefined,
  defaultValue: undefined,
});

const emit = defineEmits<{
  /** Fires when the reader moves to a different step. */
  'update:modelValue': [value: string];
}>();

const { classes, rest } = useRootAttrs(() =>
  props.orientation === Orientation.Vertical ? 'flex gap-4' : 'flex flex-col gap-4',
);
const el = useTemplateRef<HTMLDivElement>('el');

const { value: active, setValue: setActive } = useControlled<string>({
  controlled: () => props.modelValue,
  default: () => props.defaultValue ?? '',
  onChange: (next) => emit('update:modelValue', next),
});

const baseId = useId();

// Reactive: a step draws its status and connector from this list, so a sibling that registers redraws it.
const steps = shallowRef<ReadonlyArray<StepRecord>>([]);

// Steps register in mount order, which a step that mounts later in the middle of the strip breaks.
watch(steps, orderSteps, { flush: 'post' });

/** Puts the steps in document order. */
function orderSteps(): void {
  const current = steps.value;
  const ordered = DomOrderExtensions.inDocumentOrder(current, (step) => step.getNode?.());
  if (ordered.some((step, index) => step !== current[index])) steps.value = ordered;
}

function registerStep(token: symbol, value: string, getNode?: () => Element | null): void {
  const next: StepRecord = { token, value, getNode };
  steps.value = steps.value.some((step) => step.token === token)
    ? steps.value.map((step) => (step.token === token ? next : step))
    : [...steps.value, next];
}

function unregisterStep(token: symbol): void {
  steps.value = steps.value.filter((step) => step.token !== token);
}

provide<StepperGroupContextValue>(StepperGroupKey, {
  get value() {
    return active.value;
  },
  setValue: setActive,
  get orientation() {
    return props.orientation;
  },
  baseId,
  get steps() {
    return steps.value.map((step) => step.value);
  },
  registerStep,
  unregisterStep,
  orderSteps,
});

defineExpose({ el });
</script>

<template>
  <div ref="el" :data-orientation="orientation" :class="classes" v-bind="rest">
    <slot />
  </div>
</template>

<script lang="ts">
import type { NativeElementAttributes } from '../NativeElementAttributes';

/** Defines props for the root of a wizard. */
export interface WizardFormProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The active step's id, controlled. The `v-model:current-step` binding target. */
  readonly currentStep?: string;

  /** The initial active step's id when uncontrolled. Default the first step. */
  readonly defaultCurrentStep?: string;

  /** Runs when the reader finishes the last step. A prop, not an emit: the wizard awaits it. */
  readonly onComplete?: () => void | Promise<void>;

  /** Whether the reader may return to earlier steps, by Back or by the strip. Default `true`. */
  readonly canGoBack?: boolean;
}
</script>

<script setup lang="ts">
import { computed, onUpdated, provide, ref, shallowRef, useTemplateRef, watch } from 'vue';
import { DomOrderExtensions } from '../../../foundation/dom';
import { useId } from '../../../foundation/identifiers';
import { useControlled } from '../../../foundation/state';
import { useRootAttrs } from '../../../foundation/styles';
import { WizardFormKey, type StepInfo, type StepValidator, type WizardFormContextValue } from './WizardFormContext';

/** Renders the root of a wizard: it holds the steps, which one is active and whether the wizard is busy. */
defineOptions({ name: 'WizardForm', inheritAttrs: false });

const props = withDefaults(defineProps<WizardFormProps>(), { canGoBack: true });

const emit = defineEmits<{
  /** Fires when the wizard moves to another step. The `v-model:current-step` half. */
  'update:currentStep': [step: string];
}>();

defineSlots<{
  /** The `WizardFormSteps` strip, the `WizardFormStep` panels and the `WizardFormFooter`. */
  default(): unknown;
}>();

const el = useTemplateRef<HTMLDivElement>('el');
const idBase = useId('wizard');
const { classes, rest } = useRootAttrs(() => 'flex flex-col gap-4');

const steps = shallowRef<ReadonlyArray<StepInfo>>([]);
/** The rendered node of each step, by id: a comment while the step is inactive. */
const nodes = new Map<string, () => Node | null | undefined>();
/** The step the wizard opened on by default, which stays active when another appears before it. */
const openingId = ref<string>();
const validators = new Map<string, StepValidator>();
const isPending = ref(false);
const stripCount = ref(0);
const seen = shallowRef<ReadonlySet<string>>(new Set());

const stepControl = useControlled<string>({
  controlled: () => props.currentStep,
  default: () => props.defaultCurrentStep ?? '',
  onChange: (next) => {
    emit('update:currentStep', next);
  },
});

/** The active step's id. Steps register as they mount, so the first one stands in without an update of its own. */
const currentId = computed(() => stepControl.value.value || (openingId.value ?? ''));
const currentIndex = computed(() => steps.value.findIndex((step) => step.id === currentId.value));
const activeStep = computed<StepInfo | undefined>(() => {
  const step = steps.value[currentIndex.value];
  return step && { ...step, isFinal: step.isFinal || currentIndex.value === steps.value.length - 1 };
});
const visited = computed<ReadonlySet<string>>(
  () => new Set([...seen.value, currentId.value, ...steps.value.slice(0, 1).map((step) => step.id)]),
);

/* A step counts as visited once it is active, not when a controlled owner was only asked for it. */
watch(currentId, (_id, previous) => {
  if (previous) seen.value = new Set([...seen.value, previous]);
});

/* Steps register as they mount, which puts one that appears later at the end whatever its place. */
watch(steps, orderSteps, { flush: 'post' });
onUpdated(orderSteps);

/** Puts the steps in document order. */
function orderSteps(): void {
  const ordered = DomOrderExtensions.inDocumentOrder(steps.value, (step) => nodes.get(step.id)?.());
  if (ordered.some((step, index) => step !== steps.value[index])) steps.value = ordered;
}

function registerStep(info: StepInfo, getNode?: () => Node | null | undefined): void {
  const isKnown = steps.value.some((step) => step.id === info.id);
  if (getNode) nodes.set(info.id, getNode);
  openingId.value ??= info.id;
  steps.value = isKnown ? steps.value.map((step) => (step.id === info.id ? info : step)) : [...steps.value, info];
}

function unregisterStep(id: string): void {
  nodes.delete(id);
  steps.value = steps.value.filter((step) => step.id !== id);
  if (openingId.value === id) openingId.value = steps.value[0]?.id;
}

function registerValidator(id: string, validator: StepValidator): void {
  validators.set(id, validator);
}

function unregisterValidator(id: string): void {
  validators.delete(id);
}

function registerStrip(): () => void {
  stripCount.value += 1;
  return () => {
    stripCount.value -= 1;
  };
}

function goTo(idOrIndex: string | number): void {
  const id = typeof idOrIndex === 'number' ? steps.value[idOrIndex]?.id : idOrIndex;
  if (id) stepControl.setValue(id);
}

/** Holds the wizard busy while a caller's function runs. */
async function whilePending<T>(run: () => T | Promise<T>): Promise<T> {
  isPending.value = true;
  try {
    return await run();
  } finally {
    isPending.value = false;
  }
}

async function next(): Promise<void> {
  const step = activeStep.value;
  if (!step || isPending.value) return;
  const validator = validators.get(step.id);
  if (validator && !(await whilePending(validator))) return;
  // The owner may have opened another step while the check ran.
  if (activeStep.value?.id !== step.id) return;
  if (step.isFinal) await whilePending(() => props.onComplete?.());
  else goTo(currentIndex.value + 1);
}

function back(): void {
  if (props.canGoBack && !isPending.value) goTo(currentIndex.value - 1);
}

provide<WizardFormContextValue>(WizardFormKey, {
  get steps() {
    return steps.value;
  },
  get currentIndex() {
    return currentIndex.value;
  },
  get currentStep() {
    return activeStep.value;
  },
  get canGoBack() {
    return props.canGoBack;
  },
  get visited() {
    return visited.value;
  },
  get isPending() {
    return isPending.value;
  },
  get hasStrip() {
    return stripCount.value > 0;
  },
  idBase,
  goTo,
  next,
  back,
  registerStep,
  unregisterStep,
  registerValidator,
  unregisterValidator,
  registerStrip,
});

/** The rendered root. */
defineExpose({ el });
</script>

<template>
  <div ref="el" v-bind="rest" :class="classes"><slot /></div>
</template>

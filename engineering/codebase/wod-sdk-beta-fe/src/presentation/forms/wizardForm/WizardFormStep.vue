<script lang="ts">
import type { StepValidator } from './WizardFormContext';
import type { NativeElementAttributes } from '../NativeElementAttributes';

/** Defines props for one step of a wizard. */
export interface WizardFormStepProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The step's id, the value of the wizard's `currentStep` while it is active. */
  readonly id: string;

  /** The text of the step's tab. Default the id. */
  readonly label?: string | number;

  /** Runs before the reader leaves the step; `false` keeps them on it. A prop, not an emit: the wizard awaits it. */
  readonly validate?: StepValidator;

  /** Whether the step's tab says it is optional. */
  readonly isOptional?: boolean;

  /** Whether Next completes the wizard here. The last step does so without it. */
  readonly isFinal?: boolean;
}
</script>

<script setup lang="ts">
import { computed, getCurrentInstance, onBeforeUnmount, useTemplateRef, watch } from 'vue';
import { useRootAttrs } from '../../../foundation/styles';
import { useWizard, WizardFormPart, wizardPartId } from './WizardFormContext';

/** Renders one step's panel while the step is active. */
defineOptions({ name: 'WizardFormStep', inheritAttrs: false });

const props = defineProps<WizardFormStepProps>();

defineSlots<{
  /** The step's content. */
  default(): unknown;
}>();

const wizard = useWizard();
const el = useTemplateRef<HTMLDivElement>('el');
const { classes, rest } = useRootAttrs(() => 'flex flex-col gap-3');

/* The instance knows the comment that stands for an inactive step, which a template ref does not. */
const instance = getCurrentInstance();
const getNode = (): Node | undefined => instance?.proxy?.$el as Node | undefined;

const isCurrent = computed(() => wizard.currentStep?.id === props.id);
const panelId = computed(() => wizardPartId(wizard.idBase, WizardFormPart.Panel, props.id));
/** The tab that names the panel; without a strip there is none. */
const labelledBy = computed(() =>
  wizard.hasStrip ? wizardPartId(wizard.idBase, WizardFormPart.Tab, props.id) : undefined,
);

/* Registered in setup, so a server render knows every step. */
watch(
  () => ({ id: props.id, label: props.label, isOptional: props.isOptional, isFinal: props.isFinal }),
  (info, previous) => {
    if (previous && previous.id !== info.id) release(previous.id);
    wizard.registerStep(info, getNode);
  },
  { immediate: true },
);
watch(
  [() => props.id, () => props.validate],
  ([id, validate]) => {
    if (validate) wizard.registerValidator(id, validate);
    else wizard.unregisterValidator(id);
  },
  { immediate: true },
);
onBeforeUnmount(() => {
  release(props.id);
});

function release(id: string): void {
  wizard.unregisterStep(id);
  wizard.unregisterValidator(id);
}

/** The rendered panel, `null` while another step is active. */
defineExpose({ el });
</script>

<template>
  <div
    v-if="isCurrent"
    ref="el"
    :id="panelId"
    role="tabpanel"
    :aria-labelledby="labelledBy"
    v-bind="rest"
    :class="classes"
  >
    <slot />
  </div>
</template>

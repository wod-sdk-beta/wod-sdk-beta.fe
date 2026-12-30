<script lang="ts">
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for one step's panel. */
export interface StepperGroupPanelProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The value this panel belongs to, which pairs it with the step of the same value. */
  readonly value: string;
}
</script>

<script setup lang="ts">
import { computed, provide, useTemplateRef } from 'vue';
import { TabsGroupActivationMode, TabsGroupKey, type TabsGroupContextValue } from '../tabsGroup/TabsGroupContext';
import TabsGroupPanel from '../tabsGroup/TabsGroupPanel.vue';
import { useStepperContext } from './StepperGroupContext';

/** Renders one step's panel, mounted only while that step is the active one. */
defineOptions({ name: 'StepperGroupPanel', inheritAttrs: false });

defineSlots<{
  /** The panel content. */
  default(): unknown;
}>();

defineProps<StepperGroupPanelProps>();

const stepper = useStepperContext();

// A step panel is a tab panel. Its tabs context is the stepper, provided here so tabs in between do not take it.
provide<TabsGroupContextValue>(TabsGroupKey, {
  get value() {
    return stepper.value;
  },
  setValue: stepper.setValue,
  get orientation() {
    return stepper.orientation;
  },
  activationMode: TabsGroupActivationMode.Manual,
  baseId: stepper.baseId,
});

const panel = useTemplateRef<InstanceType<typeof TabsGroupPanel>>('panel');

defineExpose({ el: computed(() => panel.value?.el ?? null) });
</script>

<template>
  <TabsGroupPanel ref="panel" :value="value" v-bind="$attrs">
    <slot />
  </TabsGroupPanel>
</template>

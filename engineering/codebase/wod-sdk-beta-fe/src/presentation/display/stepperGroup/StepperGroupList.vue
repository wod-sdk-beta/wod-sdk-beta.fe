<script lang="ts">
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/* eslint-disable-next-line @typescript-eslint/no-empty-object-type -- the public name of the list's props. */
export interface StepperGroupListProps extends /* @vue-ignore */ NativeElementAttributes {}
</script>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';
import { resolveElement } from '../../../foundation/dom';
import { useMutationObserver } from '../../../foundation/observers';
import { RovingFocusGroup, type ComponentElement } from '../../../foundation/primitives';
import { Orientation, useRootAttrs } from '../../../foundation/styles';
import { useStepperContext } from './StepperGroupContext';

/** Renders the step strip, with arrow-key moves between its steps. */
defineOptions({ name: 'StepperGroupList', inheritAttrs: false });

defineProps<StepperGroupListProps>();

defineSlots<{
  /** The `StepperGroupStep` children. */
  default(): unknown;
}>();

const stepper = useStepperContext();
const { classes, rest } = useRootAttrs(() => [
  'flex',
  stepper.orientation === Orientation.Vertical ? 'flex-col gap-4' : 'flex-row items-center gap-2',
]);
const el = useTemplateRef<ComponentElement>('el');

const node = computed(() => resolveElement(el.value));

// Steps reordered by key neither mount nor unmount, so only the DOM tells of the move.
useMutationObserver(node, stepper.orderSteps, { childList: true, subtree: true });

defineExpose({ el: node });
</script>

<template>
  <RovingFocusGroup
    ref="el"
    :orientation="stepper.orientation"
    role="tablist"
    :aria-orientation="stepper.orientation"
    :data-orientation="stepper.orientation"
    :class="classes"
    v-bind="rest"
  >
    <slot />
  </RovingFocusGroup>
</template>

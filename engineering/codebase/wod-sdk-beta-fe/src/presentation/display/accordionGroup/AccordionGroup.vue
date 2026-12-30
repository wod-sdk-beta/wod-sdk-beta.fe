<script lang="ts">
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for the disclosure group. */
export interface AccordionGroupProps extends /* @vue-ignore */ NativeElementAttributes {
  /** Whether several panels may be open at once, which makes the model a list. Default `false`. */
  readonly isMultiple?: boolean;

  /** The controlled open value: one item's `value`, or a list of them under `isMultiple`. */
  readonly modelValue?: string | ReadonlyArray<string>;

  /** The open value the group starts with when uncontrolled. */
  readonly defaultValue?: string | ReadonlyArray<string>;

  /** Whether a click closes the open panel; under `isMultiple` it always does. Default `false`. */
  readonly isCollapsible?: boolean;

  /** Whether every item is disabled. Default `false`. */
  readonly isDisabled?: boolean;
}
</script>

<script setup lang="ts">
import { computed, provide, useTemplateRef } from 'vue';
import { RovingFocusGroup } from '../../../foundation/primitives';
import { useControlled } from '../../../foundation/state';
import { Orientation, useRootAttrs } from '../../../foundation/styles';
import { AccordionGroupKey, type AccordionGroupContextValue } from './AccordionGroupContext';

/** Renders a vertical disclosure group that owns the open set, with arrow-key moves between headers. */
defineOptions({ name: 'AccordionGroup', inheritAttrs: false });

defineSlots<{
  /** The `AccordionGroupItem` children. */
  default(): unknown;
}>();

const props = withDefaults(defineProps<AccordionGroupProps>(), {
  isMultiple: false,
  modelValue: undefined,
  defaultValue: undefined,
  isCollapsible: false,
  isDisabled: false,
});

const emit = defineEmits<{
  /** Fires when the reader opens or closes a panel, with the new open value. */
  'update:modelValue': [value: string | ReadonlyArray<string>];
}>();

const { classes, rest } = useRootAttrs(() => 'flex flex-col');
const group = useTemplateRef<InstanceType<typeof RovingFocusGroup>>('group');

const current = useControlled<string | ReadonlyArray<string>>({
  controlled: () => props.modelValue,
  default: props.defaultValue ?? (props.isMultiple ? [] : ''),
  onChange: (next) => emit('update:modelValue', next),
});

function isOpen(value: string): boolean {
  const open = current.value.value;
  return Array.isArray(open) ? open.includes(value) : open === value;
}

function toggle(value: string): void {
  const open = current.value.value;
  if (props.isMultiple) {
    const list = Array.isArray(open) ? open : [];
    current.setValue(list.includes(value) ? list.filter((entry) => entry !== value) : [...list, value]);
    return;
  }
  if (open !== value) current.setValue(value);
  else if (props.isCollapsible) current.setValue('');
}

provide<AccordionGroupContextValue>(AccordionGroupKey, {
  isOpen,
  toggle,
  get disabled() {
    return props.isDisabled;
  },
});

defineExpose({ el: computed(() => group.value?.el ?? null) });
</script>

<template>
  <RovingFocusGroup ref="group" :orientation="Orientation.Vertical" can-loop v-bind="rest" :class="classes">
    <slot />
  </RovingFocusGroup>
</template>

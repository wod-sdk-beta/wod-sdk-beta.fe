<script lang="ts">
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for the single-choice band of menu rows. */
export interface MenuRadioGroupProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The selected value, controlled. The `v-model` binding target; `null` selects nothing. */
  readonly modelValue?: string | null;

  /** The initial selected value when uncontrolled. Default `null`. */
  readonly defaultValue?: string | null;

  /** The group heading. The `#label` slot is the rich override. */
  readonly label?: string | number;

  /** The disabled state — blocks every row in the group. */
  readonly isDisabled?: boolean;
}
</script>

<script setup lang="ts">
import { computed, provide, useAttrs, useSlots, useTemplateRef } from 'vue';
import { useControlled } from '../../../foundation/state';
import { MenuRadioGroupKey } from './MenuContext';
import MenuGroup from './MenuGroup.vue';

/** Renders a labelled `role="group"` band whose `MenuRadioItem` rows choose exactly one value. */
defineOptions({ name: 'MenuRadioGroup', inheritAttrs: false });

defineSlots<{
  /** The `MenuRadioItem` rows. */
  default(): unknown;

  /** The rich override for the `label` prop. */
  label?(): unknown;
}>();

/* An absent `modelValue` stays `undefined`, which selects uncontrolled mode; `null` is a real value. */
const props = withDefaults(defineProps<MenuRadioGroupProps>(), {
  modelValue: undefined,
  defaultValue: null,
  label: undefined,
  isDisabled: false,
});

const emit = defineEmits<{
  /** Fires when the reader picks a row — the `v-model` half. */
  'update:modelValue': [value: string | null];
}>();

const attrs = useAttrs();
const slots = useSlots();
const group = useTemplateRef<InstanceType<typeof MenuGroup>>('group');

const { value, setValue } = useControlled<string | null>({
  controlled: () => props.modelValue,
  default: () => props.defaultValue,
  onChange: (next) => emit('update:modelValue', next),
});

provide(MenuRadioGroupKey, { value, select: setValue, isDisabled: computed(() => props.isDisabled) });

const el = computed(() => group.value?.el ?? null);

defineExpose({ el });
</script>

<template>
  <MenuGroup ref="group" :label="props.label" v-bind="attrs">
    <template v-if="slots.label" #label><slot name="label" /></template>
    <slot />
  </MenuGroup>
</template>

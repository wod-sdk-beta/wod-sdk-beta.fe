<script lang="ts">
import type { HTMLAttributes } from 'vue';
import type { RadioInputProps } from '../radioInput';

/** Defines props for the labelled radio. */
export interface RadioFieldProps extends RadioInputProps {
  /** The label beside the radio; the `label` slot replaces it. */
  readonly label?: string | number;

  /** The description under the label; the `description` slot replaces it. */
  readonly description?: string | number;

  /** The class of the `<label>` row; a `class` reaches the radio. */
  readonly wrapperClass?: HTMLAttributes['class'];

  /** The value the radio submits, and its key in a surrounding `RadioGroup`'s selection. */
  readonly value?: string;
}
</script>

<script setup lang="ts">
import { computed } from 'vue';
import type { ClassValue } from 'clsx';
import ChoiceFieldLayout from '../ChoiceFieldLayout.vue';
import { useRadioGroup } from '../radioGroup/RadioGroupContext';
import RadioInput from '../radioInput/RadioInput.vue';
import { useChoiceItem } from '../UseChoiceItem';

/** Renders a radio, its label and an optional description in one clickable row. */
/* `inheritAttrs: false` so `class` and the listeners reach the radio rather than the `<label>`. */
defineOptions({ name: 'RadioField', inheritAttrs: false });

const props = withDefaults(defineProps<RadioFieldProps>(), {
  /* Explicit `undefined`: a cast `false` would override the inner input's default and the field. */
  modelValue: undefined,
  defaultValue: undefined,
  isDisabled: undefined,
  isReadOnly: undefined,
  isRequired: undefined,
  isSkeleton: undefined,
});

defineSlots<{
  label?(): unknown;
  description?(): unknown;
}>();

const group = useRadioGroup();

/* No `defineEmits`: the caller's `v-model` listeners stay in the attributes and reach the inner input. */
const item = useChoiceItem(props, {
  group: group && { ...group, pick: group.select },
  omit: ['wrapperClass'],
});

/** The rendered `<input>`. */
defineExpose({ el: computed(() => item.el) });
</script>

<template>
  <ChoiceFieldLayout
    :input-id="item.inputId"
    :label-id="item.labelId"
    :description-id="item.descriptionId"
    :label="props.label"
    :description="props.description"
    :has-description="item.hasDescription"
    :is-read-only="item.isReadOnly"
    :row-class="props.wrapperClass"
  >
    <template #control>
      <RadioInput ref="inner" v-bind="item.inputAttrs" :class="$attrs.class as ClassValue" @change="item.onChange" />
    </template>
    <template v-if="$slots.label" #label><slot name="label" /></template>
    <template v-if="$slots.description" #description><slot name="description" /></template>
  </ChoiceFieldLayout>
</template>

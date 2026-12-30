<script lang="ts">
import type { HTMLAttributes } from 'vue';
import type { CheckboxInputProps } from '../checkboxInput';

/** Defines props for the labelled checkbox. */
export interface CheckboxFieldProps extends CheckboxInputProps {
  /** The label beside the box; the `label` slot replaces it. */
  readonly label?: string | number;

  /** The description under the label; the `description` slot replaces it. */
  readonly description?: string | number;

  /** The class of the `<label>` row; a `class` reaches the checkbox. */
  readonly wrapperClass?: HTMLAttributes['class'];

  /** The value the box submits, and its key in a surrounding `CheckboxGroup`'s selection. */
  readonly value?: string;
}
</script>

<script setup lang="ts">
import { computed } from 'vue';
import type { ClassValue } from 'clsx';
import ChoiceFieldLayout from '../ChoiceFieldLayout.vue';
import CheckboxInput from '../checkboxInput/CheckboxInput.vue';
import { useCheckboxGroup } from '../checkboxGroup/CheckboxGroupContext';
import { useChoiceItem } from '../UseChoiceItem';

/** Renders a checkbox, its label and an optional description in one clickable row. */
/* `inheritAttrs: false` so `class` and the listeners reach the checkbox rather than the `<label>`. */
defineOptions({ name: 'CheckboxField', inheritAttrs: false });

const props = withDefaults(defineProps<CheckboxFieldProps>(), {
  /* Explicit `undefined`: a cast `false` would override the inner input's default and the field. */
  modelValue: undefined,
  defaultValue: undefined,
  isIndeterminate: undefined,
  isDisabled: undefined,
  isReadOnly: undefined,
  isRequired: undefined,
  isSkeleton: undefined,
});

defineSlots<{
  label?(): unknown;
  description?(): unknown;
}>();

const group = useCheckboxGroup();

/* No `defineEmits`: the caller's `v-model` listeners stay in the attributes and reach the inner input. */
const item = useChoiceItem(props, {
  group: group && { ...group, pick: group.toggle },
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
      <CheckboxInput ref="inner" v-bind="item.inputAttrs" :class="$attrs.class as ClassValue" @change="item.onChange" />
    </template>
    <template v-if="$slots.label" #label><slot name="label" /></template>
    <template v-if="$slots.description" #description><slot name="description" /></template>
  </ChoiceFieldLayout>
</template>

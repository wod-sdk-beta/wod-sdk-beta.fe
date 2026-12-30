<script lang="ts">
import type { HTMLAttributes } from 'vue';
import { Align, type InlineSide } from '../../../foundation/styles';
import type { SwitchInputProps } from '../switchInput';

/** Defines props for the labelled switch. */
export interface SwitchFieldProps extends SwitchInputProps {
  /** The label beside the switch; the `label` slot replaces it. */
  readonly label?: string | number;

  /** The description under the label; the `description` slot replaces it. */
  readonly description?: string | number;

  /** The side of the label the switch stands on. Default `start`. */
  readonly side?: InlineSide;

  /** The class of the `<label>` row; a `class` reaches the switch. */
  readonly wrapperClass?: HTMLAttributes['class'];
}
</script>

<script setup lang="ts">
import { computed } from 'vue';
import type { ClassValue } from 'clsx';
import { cn } from '../../../foundation/styles';
import ChoiceFieldLayout from '../ChoiceFieldLayout.vue';
import SwitchInput from '../switchInput/SwitchInput.vue';
import { useChoiceItem } from '../UseChoiceItem';

/** Renders a switch, its label and an optional description in one clickable row; `side` picks the order. */
/* `inheritAttrs: false` so `class` and the listeners reach the switch rather than the `<label>`. */
defineOptions({ name: 'SwitchField', inheritAttrs: false });

const props = withDefaults(defineProps<SwitchFieldProps>(), {
  side: Align.Start,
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

/* No `defineEmits`: the caller's `v-model` listeners stay in the attributes and reach the inner input. */
const item = useChoiceItem(props, { omit: ['side', 'wrapperClass'] });

const rowClass = computed(() =>
  cn('gap-3', props.side === Align.End && 'flex-row-reverse justify-between', props.wrapperClass),
);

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
    :row-class="rowClass"
  >
    <template #control>
      <SwitchInput ref="inner" v-bind="item.inputAttrs" :class="$attrs.class as ClassValue" />
    </template>
    <template v-if="$slots.label" #label><slot name="label" /></template>
    <template v-if="$slots.description" #description><slot name="description" /></template>
  </ChoiceFieldLayout>
</template>

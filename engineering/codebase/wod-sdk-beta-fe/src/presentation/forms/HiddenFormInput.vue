<script lang="ts">
import type { FieldControl } from './UseFieldControl';

/** Defines props for the inputs that carry a custom control's value into its form. */
export interface HiddenFormInputProps {
  /** The control the inputs belong to: its disabled state and its `form`. */
  readonly control: FieldControl;

  /** The name the form submits the value under. Without one only the reset anchor renders. */
  readonly name?: string;

  /** The value: a string submits once, `null` as an empty string, and a set repeats the name per member. */
  readonly value: string | ReadonlyArray<string> | null;
}
</script>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';

/** Renders the hidden inputs of a control with no native one, and the anchor that ties it to its form's reset. */
defineOptions({ name: 'HiddenFormInput' });

const props = defineProps<HiddenFormInputProps>();

const anchor = useTemplateRef<HTMLInputElement>('anchor');

/** The values to submit, one input each; none without a name. */
const entries = computed<ReadonlyArray<string>>(() => {
  if (!props.name) return [];
  return typeof props.value === 'string' || props.value === null ? [props.value ?? ''] : props.value;
});

/** The anchor, which `useNativeFormReset` finds the form through. */
defineExpose({ el: anchor });
</script>

<template>
  <input
    v-for="(entry, index) in entries"
    :key="index"
    type="hidden"
    :name="props.name"
    :value="entry"
    :form="props.control.formId"
    :disabled="props.control.isDisabled"
  />
  <input ref="anchor" type="hidden" :form="props.control.formId" aria-hidden="true" />
</template>

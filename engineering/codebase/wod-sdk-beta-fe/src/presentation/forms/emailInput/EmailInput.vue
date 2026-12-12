<script lang="ts">
import type { TextInputProps } from '../textInput';

/** Props of the email input: those of `TextInput`. */
export type EmailInputProps = TextInputProps;
</script>

<script setup lang="ts">
import { computed, useAttrs, useTemplateRef } from 'vue';
import TextInput from '../textInput/TextInput.vue';

/** Renders a `TextInput` as `<input type="email">` carrying the email `autocomplete` and `inputmode` defaults. */
/* `inheritAttrs: false`: the attributes and the `class` reach `TextInput`, which owns the value, the field wiring and
   the skeleton state. The wrapper declares `update:modelValue` itself and re-emits `TextInput`'s, so a consumer
   (and a test) hears it from this component. */
defineOptions({ name: 'EmailInput', inheritAttrs: false });

/* Explicit `undefined` for every inherited boolean: Vue casts an absent `boolean` prop to `false`, and this wrapper
   forwards its props — a cast `false` would override the inner input's own default and the Field context. */
const props = withDefaults(defineProps<EmailInputProps>(), {
  isDisabled: undefined,
  disabled: undefined,
  isRequired: undefined,
  required: undefined,
  readOnly: undefined,
  isReadOnly: undefined,
  readonly: undefined,
  isSkeleton: undefined,
});

const emit = defineEmits<{
  /** Fires when the reader edits the address — the `v-model` half. */
  'update:modelValue': [value: string];
}>();

const attrs = useAttrs();

/* The input's own defaults come first: a prop or attribute from the caller wins. */
const forwarded = computed(() =>
  Object.assign({ type: 'email', autocomplete: 'email', inputmode: 'email', spellcheck: false }, props, attrs),
);
const inner = useTemplateRef<{ el: HTMLInputElement | null }>('inner');

/** The rendered `<input>` — the Vue stand-in for the React original's forwarded ref. */
defineExpose({ el: computed(() => inner.value?.el ?? null) });
</script>

<template>
  <TextInput ref="inner" v-bind="forwarded" @update:model-value="emit('update:modelValue', $event)" />
</template>

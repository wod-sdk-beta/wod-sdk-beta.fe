<script lang="ts">
import type { TextInputProps } from '../textInput';

/** Defines props for the email input: those of `TextInput`. */
export type EmailInputProps = TextInputProps;
</script>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';
import TextInput from '../textInput/TextInput.vue';

/** Renders a `TextInput` as `<input type="email">` carrying the email `autocomplete` and `inputmode` defaults. */
/* `inheritAttrs: false`: attributes and `class` reach `TextInput`; the wrapper declares the emit a caller hears. */
defineOptions({ name: 'EmailInput', inheritAttrs: false });

/* Explicit `undefined` per inherited boolean: these props are forwarded, and a cast `false` would beat the Field. */
const props = withDefaults(defineProps<EmailInputProps>(), {
  isDisabled: undefined,
  isRequired: undefined,
  isReadOnly: undefined,
  isInvalid: undefined,
  isSkeleton: undefined,
});

const emit = defineEmits<{
  /** Fires when the reader edits the address. */
  'update:modelValue': [value: string];
}>();

/* Spread first, not written as attributes: the props type would flag each one as overwritten. */
const AttributeDefaults = { autocomplete: 'email', inputmode: 'email', spellcheck: false } as const;

const inner = useTemplateRef<{ el: HTMLInputElement | null }>('inner');

/** The rendered `<input>`. */
defineExpose({ el: computed(() => inner.value?.el ?? null) });
</script>

<template>
  <TextInput
    ref="inner"
    type="email"
    v-bind="{ ...AttributeDefaults, ...props, ...$attrs }"
    @update:model-value="emit('update:modelValue', $event)"
  />
</template>

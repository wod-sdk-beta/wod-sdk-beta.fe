<script lang="ts">
import type { TextInputProps } from '../textInput';

/** Defines props for the phone number input: those of `TextInput`. */
export type TelInputProps = TextInputProps;
</script>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';
import TextInput from '../textInput/TextInput.vue';

/** Renders a `TextInput` as `<input type="tel">` with `inputmode="tel"` and `autocomplete="tel"` for phone entry. */
/* `inheritAttrs: false`: attributes and `class` reach `TextInput`; the wrapper declares the emit a caller hears. */
defineOptions({ name: 'TelInput', inheritAttrs: false });

/* Explicit `undefined` per inherited boolean: these props are forwarded, and a cast `false` would beat the Field. */
const props = withDefaults(defineProps<TelInputProps>(), {
  isDisabled: undefined,
  isRequired: undefined,
  isReadOnly: undefined,
  isInvalid: undefined,
  isSkeleton: undefined,
});

const emit = defineEmits<{
  /** Fires when the reader edits the number. */
  'update:modelValue': [value: string];
}>();

/* Spread first, not written as attributes: the props type would flag each one as overwritten. */
const AttributeDefaults = { autocomplete: 'tel', inputmode: 'tel' } as const;

const inner = useTemplateRef<{ el: HTMLInputElement | null }>('inner');

/** The rendered `<input>`. */
defineExpose({ el: computed(() => inner.value?.el ?? null) });
</script>

<template>
  <TextInput
    ref="inner"
    type="tel"
    v-bind="{ ...AttributeDefaults, ...props, ...$attrs }"
    @update:model-value="emit('update:modelValue', $event)"
  />
</template>

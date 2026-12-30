<script lang="ts">
import type { NumberInputProps } from '../numberInput';

/** Defines props for the percentage field: those of `NumberInput`. */
/* An interface, not an alias: the SFC prop resolver reads a declared interface, and the name stays importable. */
// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export interface PercentInputProps extends NumberInputProps {}
</script>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';
import { cn, useRootAttrs } from '../../../foundation/styles';
import NumberInput from '../numberInput/NumberInput.vue';

/** Renders a `NumberInput` with a trailing `%` decoration; the typed value stays the bare 0–100 number. */
/* `inheritAttrs: false`: `class` lands on the wrapper, everything else on `NumberInput`. */
defineOptions({ name: 'PercentInput', inheritAttrs: false });

const props = withDefaults(defineProps<PercentInputProps>(), {
  /* Explicit `undefined` per inherited boolean: these props are forwarded, and a cast `false` would beat the Field. */
  isDisabled: undefined,
  isReadOnly: undefined,
  isRequired: undefined,
  isInvalid: undefined,
});

/* No `defineEmits`: a caller's `update:modelValue` listener stays in the attributes and reaches `NumberInput`. */
const { classes: wrapperClass, rest } = useRootAttrs(() => 'relative');

const inner = useTemplateRef<{ el: HTMLInputElement | null }>('inner');

/** The rendered `<input>`. */
defineExpose({ el: computed(() => inner.value?.el ?? null) });
</script>

<template>
  <div :class="wrapperClass">
    <NumberInput
      ref="inner"
      v-bind="{ ...props, ...rest }"
      :input-class="cn('pe-18 pointer-coarse:pe-24', props.inputClass)"
    />
    <span
      class="pointer-events-none absolute end-14 top-1/2 -translate-y-1/2 text-sm text-muted-foreground pointer-coarse:end-20"
    >
      %
    </span>
  </div>
</template>

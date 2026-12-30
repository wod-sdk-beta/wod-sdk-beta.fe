<script lang="ts">
import type { NumberInputProps } from '../numberInput';

/** Defines props for the money field: those of `NumberInput`, and the currency symbol. */
export interface CurrencyInputProps extends NumberInputProps {
  /** The currency symbol or 3-letter code displayed as a prefix. Default `"$"`. */
  readonly symbol?: string;
}
</script>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';
import { cn, useRootAttrs } from '../../../foundation/styles';
import NumberInput from '../numberInput/NumberInput.vue';

/** Renders a `NumberInput` behind a leading currency symbol; the typed value stays the bare number. */
/* `inheritAttrs: false`: `class` lands on the wrapper, everything else on `NumberInput`. */
defineOptions({ name: 'CurrencyInput', inheritAttrs: false });

const props = withDefaults(defineProps<CurrencyInputProps>(), {
  symbol: '$',
  /* Explicit `undefined` per inherited boolean: these props are forwarded, and a cast `false` would beat the Field. */
  isDisabled: undefined,
  isReadOnly: undefined,
  isRequired: undefined,
  isInvalid: undefined,
});

/* No `defineEmits`: a caller's `update:modelValue` listener stays in the attributes and reaches `NumberInput`. */
const { classes: wrapperClass, rest } = useRootAttrs(() => 'relative');

/** `symbol` is this component's own, so it does not reach the inner `NumberInput`. */
const numberProps = computed(() => {
  const { symbol: _symbol, ...others } = props;
  return others;
});

const inner = useTemplateRef<{ el: HTMLInputElement | null }>('inner');

/** The rendered `<input>`. */
defineExpose({ el: computed(() => inner.value?.el ?? null) });
</script>

<template>
  <div :class="wrapperClass">
    <span class="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
      {{ props.symbol }}
    </span>
    <NumberInput ref="inner" v-bind="{ ...numberProps, ...rest }" :input-class="cn('ps-7', props.inputClass)" />
  </div>
</template>

<script lang="ts">
/** Defines props for the unseen field a browser fills in place of a picker. */
export interface AutofillInputProps {
  /** The kind of value the browser fills in, such as `country`. */
  readonly autocomplete: string;

  /** The greatest length: a short one asks the browser for a code in place of a name. */
  readonly maxLength?: number;

  /** Whether the browser may not fill the field in. */
  readonly isDisabled?: boolean;
}
</script>

<script setup lang="ts">
/** Renders a native text field only a browser's autofill reaches, for a picker it cannot fill in itself. */
defineOptions({ name: 'AutofillInput' });

const props = defineProps<AutofillInputProps>();

const emit = defineEmits<{
  /** Fires when the browser fills the field in, with the text it wrote. */
  fill: [text: string];
}>();

/** Reports the text and empties the field: a browser leaves one that holds a value alone. */
function onChange(event: Event): void {
  const input = event.target as HTMLInputElement;
  const text = input.value;
  input.value = '';
  if (text) emit('fill', text);
}
</script>

<template>
  <input
    type="text"
    tabindex="-1"
    aria-hidden="true"
    class="sr-only"
    :autocomplete="props.autocomplete"
    :maxlength="props.maxLength"
    :disabled="props.isDisabled"
    @change="onChange"
  />
</template>

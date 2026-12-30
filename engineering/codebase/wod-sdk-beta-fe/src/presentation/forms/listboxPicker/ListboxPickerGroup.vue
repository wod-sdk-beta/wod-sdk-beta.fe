<script lang="ts">
import type { NativeElementAttributes } from '../NativeElementAttributes';

/** Defines props for a named group of rows. */
export interface ListboxPickerGroupProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The heading over the rows. The `label` slot carries a richer one. */
  readonly label?: string | number;
}
</script>

<script setup lang="ts">
import { computed } from 'vue';
import { useHasSlot } from '../../../foundation/dom';
import { useId } from '../../../foundation/identifiers';
import { listboxGroupLabelVariants } from './ListboxPicker.variants';

/** Renders a heading over some of the rows, which names them as a group. */
defineOptions({ name: 'ListboxPickerGroup' });

const props = defineProps<ListboxPickerGroupProps>();

defineSlots<{
  /** The rows of the group. */
  default(): unknown;
  /** The heading, richer than the `label` prop. */
  label?(): unknown;
}>();

const labelId = useId();
const hasLabelSlot = useHasSlot('label');
const hasLabel = computed(() => (props.label ?? '') !== '' || hasLabelSlot.value);
</script>

<template>
  <div role="group" :aria-labelledby="hasLabel ? labelId : undefined">
    <div v-if="hasLabel" :id="labelId" :class="listboxGroupLabelVariants()">
      <slot name="label">{{ props.label }}</slot>
    </div>
    <slot />
  </div>
</template>

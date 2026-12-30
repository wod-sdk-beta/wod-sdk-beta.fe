<script lang="ts">
import type { NativeElementAttributes } from '../NativeElementAttributes';

/** Defines props for the text of the select picker's closed control. */
export interface SelectPickerValueProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The text shown with nothing picked. Default the root's `placeholder`. */
  readonly placeholder?: string | number;

  /** The text shown in place of the picked option's own. */
  readonly label?: string | number;
}
</script>

<script setup lang="ts">
import { computed } from 'vue';
import { useSelectContext } from './SelectPickerContext';

/** Renders the picked option's text, the placeholder for none, or the loading text until its option is in. */
defineOptions({ name: 'SelectPickerValue' });

const props = defineProps<SelectPickerValueProps>();

const slots = defineSlots<{
  /** Content shown in place of the picked option's text. */
  default?(): unknown;
  /** The content shown with nothing picked, richer than the `placeholder` prop. */
  placeholder?(): unknown;
}>();

/* `ctx` is a live-getter object: read fields off it, never destructure. */
const ctx = useSelectContext();

/* An empty `label` is none, so the picked option's text, or the placeholder, shows. */
const label = computed(() => (props.label === undefined || props.label === '' ? ctx.selectedLabel : props.label));

/** Whether the value waits for the option that labels it. */
const isLabelPending = computed(() => ctx.isLoading && ctx.hasSelection);
</script>

<template>
  <span v-if="slots.default" class="truncate"><slot /></span>
  <span v-else-if="label !== null" class="truncate text-start">{{ label }}</span>
  <!-- `muted-foreground`, not `subtle-foreground`, which reads at only 4.2:1 on a muted trigger. -->
  <span v-else class="truncate text-start text-muted-foreground">
    <template v-if="isLabelPending">{{ ctx.loadingLabel }}</template>
    <slot v-else name="placeholder">{{ props.placeholder ?? ctx.partDefaults.placeholder }}</slot>
  </span>
</template>

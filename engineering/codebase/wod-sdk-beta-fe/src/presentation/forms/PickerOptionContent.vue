<script lang="ts">
import type { PickerOption } from './PickerOption';

/** Defines props for the content of an option's row. */
export interface PickerOptionContentProps {
  /** The option to show. */
  readonly option: PickerOption;
}
</script>

<script setup lang="ts">
import { Icon } from '../../foundation/icons';

/** Renders an option as its icon, its label and its description, inside the row a picker draws. */
defineOptions({ name: 'PickerOptionContent' });

const props = defineProps<PickerOptionContentProps>();
</script>

<template>
  <span class="flex min-w-0 items-center gap-2">
    <Icon v-if="props.option.icon" :icon="props.option.icon" :size="16" class="shrink-0 text-muted-foreground" />
    <!-- A list as wide as its trigger truncates `data-option-text`; elsewhere a long text wraps. -->
    <span class="flex min-w-0 flex-col">
      <span data-option-text>{{ props.option.label }}</span>
      <span v-if="props.option.description" data-option-text class="text-xs text-muted-foreground">
        {{ props.option.description }}
      </span>
    </span>
  </span>
</template>

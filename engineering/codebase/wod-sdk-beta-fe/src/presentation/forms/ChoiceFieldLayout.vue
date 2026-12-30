<script lang="ts">
import type { HTMLAttributes } from 'vue';

/** Defines props for the clickable row of a choice field. */
export interface ChoiceFieldLayoutProps {
  /** The id of the control the `<label>` points at. */
  readonly inputId: string;

  /** The id of the label text, which names the control. */
  readonly labelId: string;

  /** The id of the description, which describes the control. */
  readonly descriptionId: string;

  /** The label text; the `label` slot replaces it. */
  readonly label?: string | number;

  /** The description under the label; the `description` slot replaces it. */
  readonly description?: string | number;

  /** Whether the description renders. */
  readonly hasDescription: boolean;

  /** Whether the row shows the default cursor of a control that refuses changes. */
  readonly isReadOnly?: boolean;

  /** Classes merged over the row's own. */
  readonly rowClass?: HTMLAttributes['class'];
}
</script>

<script setup lang="ts">
import { CoarseHitArea, cn } from '../../foundation/styles';

/* Under a coarse pointer the row keeps its box and takes an invisible hit area of at least 44px. */
/** Renders one clickable `<label>` holding a choice control, its label text and an optional description. */
defineOptions({ name: 'ChoiceFieldLayout' });

const props = defineProps<ChoiceFieldLayoutProps>();

defineSlots<{
  /** The checkbox, radio or switch. */
  control(): unknown;
  label?(): unknown;
  description?(): unknown;
}>();
</script>

<template>
  <label
    :for="props.inputId"
    :class="
      cn(
        'relative flex cursor-pointer items-start gap-2.5',
        CoarseHitArea.After,
        props.isReadOnly && 'cursor-default',
        props.rowClass,
      )
    "
  >
    <slot name="control" />
    <span class="flex flex-col gap-0.5 text-sm">
      <span :id="props.labelId" class="font-medium text-foreground">
        <slot name="label">{{ props.label }}</slot>
      </span>
      <span v-if="props.hasDescription" :id="props.descriptionId" class="text-muted-foreground">
        <slot name="description">{{ props.description }}</slot>
      </span>
    </span>
  </label>
</template>

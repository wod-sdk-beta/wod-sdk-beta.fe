<script lang="ts">
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for the date divider of a `MessageGroup`. */
export interface MessageGroupSeparatorProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The label, such as `Today` or `Mar 5`, and the accessible name. Rich content goes through the `label` slot. */
  readonly label: string | number;
}
</script>

<script setup lang="ts">
import { useTemplateRef } from 'vue';
import { useRootAttrs } from '../../../foundation/styles';

/** Renders the date divider between the messages of a `MessageGroup`. */
defineOptions({ name: 'MessageGroupSeparator', inheritAttrs: false });

defineSlots<{
  /** The rich override for the `label` prop. */
  label?(): unknown;
}>();

const props = defineProps<MessageGroupSeparatorProps>();

const { classes, rest } = useRootAttrs(() => 'flex items-center gap-3 py-2');
const el = useTemplateRef<HTMLDivElement>('el');

/* In the template the label is the name too, since a separator hides its content from assistive technology. */
defineExpose({ el });
</script>

<template>
  <div ref="el" role="separator" :aria-label="String(props.label)" v-bind="rest" :class="classes">
    <span class="h-px flex-1 bg-border" aria-hidden="true" />
    <span class="text-xs font-medium uppercase tracking-wide text-muted-foreground">
      <slot name="label">{{ props.label }}</slot>
    </span>
    <span class="h-px flex-1 bg-border" aria-hidden="true" />
  </div>
</template>

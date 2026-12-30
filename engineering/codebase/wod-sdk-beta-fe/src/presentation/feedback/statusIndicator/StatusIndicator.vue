<script lang="ts">
import { Severity, useRootAttrs } from '../../../foundation/styles';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for the two-line status indicator. */
export interface StatusIndicatorProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The semantic status tone. Default `success`. */
  readonly tone?: Severity;

  /** The bold first-line label, e.g. "All systems normal". Rich content → the `label` slot. */
  readonly label?: string;

  /** The smaller secondary line, e.g. "Updated 2m ago". Rich content → the `description` slot. */
  readonly description?: string;

  /** The pulsing ring for a "live" indication. */
  readonly hasPulse?: boolean;
}
</script>

<script setup lang="ts">
import { useTemplateRef } from 'vue';

import StatusDot from '../../display/status/StatusDot.vue';

/** Renders a colored dot beside a bold label and a helper line; `display/Status` is the single-line one. */
defineOptions({ name: 'StatusIndicator', inheritAttrs: false });

const props = withDefaults(defineProps<StatusIndicatorProps>(), { tone: Severity.Success });

defineSlots<{
  /** The bold label beside the dot. Falls back to the `label` prop. */
  label?(): unknown;
  /** The helper line under the label. Falls back to the `description` prop. */
  description?(): unknown;
}>();

const el = useTemplateRef<HTMLDivElement>('el');
const { classes, rest } = useRootAttrs(() => 'flex items-start gap-3');

defineExpose({ el });
</script>

<template>
  <div ref="el" v-bind="rest" :class="classes">
    <StatusDot class="mt-1" :tone="props.tone" dot-class="h-2.5 w-2.5" :has-pulse="props.hasPulse" />
    <div class="min-w-0 flex-1">
      <div class="text-sm font-medium text-foreground">
        <slot name="label">{{ props.label }}</slot>
      </div>
      <div v-if="$slots.description || props.description" class="text-xs text-muted-foreground">
        <slot name="description">{{ props.description }}</slot>
      </div>
    </div>
  </div>
</template>

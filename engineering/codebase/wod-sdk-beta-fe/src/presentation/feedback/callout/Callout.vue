<script lang="ts">
import type { IconAdapter } from '../../../foundation/icons';
import { Severity, useRootAttrs } from '../../../foundation/styles';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for the callout. */
export interface CalloutProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The semantic severity palette. Default `info`. */
  readonly severity?: Severity;

  /** The leading icon's component. Other content → the `icon` slot. */
  readonly icon?: IconAdapter;

  /** The switch for the severity's own glyph, shown when no `icon` is given; `neutral` has none. Default `false`. */
  readonly showSeverityIcon?: boolean;

  /** The bold heading line. Rich content → the `title` slot. */
  readonly title?: string;
}
</script>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';

import { Icon, SeverityIconClasses, SeverityIcons } from '../../../foundation/icons';
import { CalloutSeverityClass } from './Callout.variants';

/** Renders an inline doc-style note with a colored rule at its start and no fill, quieter than `Alert`. */
defineOptions({ name: 'Callout', inheritAttrs: false });

const props = withDefaults(defineProps<CalloutProps>(), { severity: Severity.Info });

defineSlots<{
  /** The note body. */
  default?(): unknown;
  /** The leading icon. Falls back to the `icon` prop. */
  icon?(): unknown;
  /** The heading line. Falls back to the `title` prop. */
  title?(): unknown;
}>();

const el = useTemplateRef<HTMLDivElement>('el');
const { classes, rest } = useRootAttrs(() => [
  'flex items-start gap-3 rounded-md border-s-4 bg-card px-4 py-3 text-sm',
  CalloutSeverityClass[props.severity],
]);

const severityGlyph = computed(() => (props.showSeverityIcon ? SeverityIcons[props.severity] : null));

defineExpose({ el });
</script>

<template>
  <div ref="el" v-bind="rest" :class="classes">
    <span v-if="$slots.icon || props.icon || severityGlyph" class="mt-0.5 shrink-0">
      <slot name="icon">
        <Icon v-if="props.icon" :icon="props.icon" :size="16" />
        <Icon v-else-if="severityGlyph" :icon="severityGlyph" :size="16" :class="SeverityIconClasses[props.severity]" />
      </slot>
    </span>
    <div class="min-w-0 flex-1">
      <div v-if="$slots.title || props.title" class="mb-0.5 font-medium">
        <slot name="title">{{ props.title }}</slot>
      </div>
      <slot />
    </div>
  </div>
</template>

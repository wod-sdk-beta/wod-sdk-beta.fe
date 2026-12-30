<script lang="ts">
import type { IconAdapter } from '../../../foundation/icons';
import { Severity, useRootAttrs } from '../../../foundation/styles';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for the structured alert. */
export interface AlertProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The semantic severity palette. Default `info`. */
  readonly severity?: Severity;

  /** The leading icon's component. Other content → the `icon` slot. */
  readonly icon?: IconAdapter;

  /** The switch for the severity's own glyph, shown when no `icon` is given; `neutral` has none. Default `false`. */
  readonly showSeverityIcon?: boolean;

  /** The bold heading line. Rich content → the `title` slot. */
  readonly title?: string;

  /** The body text below the title. Rich content → the `description` slot. */
  readonly description?: string;

  /** The accessible label for the close button. Default `"Dismiss"`. */
  readonly closeLabel?: string;
}
</script>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';

import { useHasListener } from '../../../foundation/dom';
import { useLocaleDefaults } from '../../../foundation/i18n';
import { Icon, SeverityIconClasses, SeverityIcons } from '../../../foundation/icons';
import AlertSimple from '../alertSimple/AlertSimple.vue';
import DismissButton from '../DismissButton.vue';

/** Renders an icon, title, description, actions and a close button laid over the `AlertSimple` atom. */
defineOptions({ name: 'Alert', inheritAttrs: false });

const componentProps = defineProps<AlertProps>();
const props = useLocaleDefaults(componentProps, 'Alert', { closeLabel: 'Dismiss' });

const emit = defineEmits<{
  /** Fires when the close button is activated; without a listener the button is not drawn. */
  close: [];
}>();

defineSlots<{
  /** The extra content below the description. */
  default?(): unknown;
  /** The leading icon. Falls back to the `icon` prop. */
  icon?(): unknown;
  /** The heading line. Falls back to the `title` prop. */
  title?(): unknown;
  /** The body text below the title. Falls back to the `description` prop. */
  description?(): unknown;
  /** The action row. */
  actions?(): unknown;
}>();

const canClose = useHasListener('close');
const inner = useTemplateRef<InstanceType<typeof AlertSimple>>('inner');
const { classes, rest } = useRootAttrs(() => 'flex items-start gap-3');

const glyphSeverity = computed(() => props.severity ?? Severity.Info);
const severityGlyph = computed(() => (props.showSeverityIcon ? SeverityIcons[glyphSeverity.value] : null));

/** The underlying `AlertSimple` root element. */
const el = computed(() => inner.value?.el ?? null);

defineExpose({ el });
</script>

<template>
  <AlertSimple ref="inner" :severity="props.severity" v-bind="rest" :class="classes">
    <span v-if="$slots.icon || props.icon || severityGlyph" class="mt-0.5 shrink-0">
      <slot name="icon">
        <Icon v-if="props.icon" :icon="props.icon" :size="16" />
        <Icon v-else-if="severityGlyph" :icon="severityGlyph" :size="16" :class="SeverityIconClasses[glyphSeverity]" />
      </slot>
    </span>
    <div class="min-w-0 flex-1">
      <div v-if="$slots.title || props.title" class="font-medium">
        <slot name="title">{{ props.title }}</slot>
      </div>
      <div
        v-if="$slots.description || props.description"
        :class="['text-sm', ($slots.title || props.title) && 'mt-0.5 opacity-90']"
      >
        <slot name="description">{{ props.description }}</slot>
      </div>
      <div v-if="$slots.actions" class="mt-2 flex flex-wrap items-center gap-2">
        <slot name="actions" />
      </div>
      <slot />
    </div>
    <DismissButton
      v-if="canClose"
      :label="props.closeLabel"
      :icon-size="14"
      class="-me-1 h-6 w-6 opacity-60"
      @click="emit('close')"
    />
  </AlertSimple>
</template>

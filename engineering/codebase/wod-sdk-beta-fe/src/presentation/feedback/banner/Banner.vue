<script lang="ts">
import type { IconAdapter } from '../../../foundation/icons';
import { Severity, useRootAttrs } from '../../../foundation/styles';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for the structured banner. */
export interface BannerProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The semantic severity palette. Default `info`. */
  readonly severity?: Severity;

  /** The leading icon's component. Other content → the `icon` slot. */
  readonly icon?: IconAdapter;

  /** The switch for the severity's own glyph, shown when no `icon` is given; `neutral` has none. Default `false`. */
  readonly showSeverityIcon?: boolean;

  /** The bold heading line. Rich content → the `title` slot. */
  readonly title?: string;

  /** The body text beside the title. Rich content → the `description` slot. */
  readonly description?: string;

  /** The accessible label for the close button. Default `"Dismiss"`. */
  readonly closeLabel?: string;
}
</script>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';

import { useHasListener } from '../../../foundation/dom';
import { useLocaleDefaults } from '../../../foundation/i18n';
import { Icon, SeverityIcons } from '../../../foundation/icons';
import BannerSimple from '../bannerSimple/BannerSimple.vue';
import DismissButton from '../DismissButton.vue';

/** Renders an icon, title, description, actions and a close button laid over the `BannerSimple` atom. */
defineOptions({ name: 'Banner', inheritAttrs: false });

const componentProps = defineProps<BannerProps>();
const props = useLocaleDefaults(componentProps, 'Banner', { closeLabel: 'Dismiss' });

const emit = defineEmits<{
  /** Fires when the close button is activated; without a listener the button is not drawn. */
  close: [];
}>();

defineSlots<{
  /** The extra content beside the description. */
  default?(): unknown;
  /** The leading icon. Falls back to the `icon` prop. */
  icon?(): unknown;
  /** The heading line. Falls back to the `title` prop. */
  title?(): unknown;
  /** The body text beside the title. Falls back to the `description` prop. */
  description?(): unknown;
  /** The trailing action row. */
  actions?(): unknown;
}>();

const canClose = useHasListener('close');
const inner = useTemplateRef<InstanceType<typeof BannerSimple>>('inner');
const { classes, rest } = useRootAttrs(() => 'flex items-center gap-4');

/** The severity's glyph, in the banner's own text colour: the fill is solid. */
const severityGlyph = computed(() => (props.showSeverityIcon ? SeverityIcons[props.severity ?? Severity.Info] : null));

/** The underlying `BannerSimple` root element. */
const el = computed(() => inner.value?.el ?? null);

defineExpose({ el });
</script>

<template>
  <BannerSimple ref="inner" :severity="props.severity" v-bind="rest" :class="classes">
    <span v-if="$slots.icon || props.icon || severityGlyph" class="shrink-0">
      <slot name="icon">
        <Icon v-if="props.icon" :icon="props.icon" :size="16" />
        <Icon v-else-if="severityGlyph" :icon="severityGlyph" :size="16" />
      </slot>
    </span>
    <div class="flex min-w-0 flex-1 items-baseline gap-3">
      <span v-if="$slots.title || props.title" class="font-medium">
        <slot name="title">{{ props.title }}</slot>
      </span>
      <span v-if="$slots.description || props.description" class="opacity-90">
        <slot name="description">{{ props.description }}</slot>
      </span>
      <slot />
    </div>
    <div v-if="$slots.actions" class="flex shrink-0 items-center gap-2">
      <slot name="actions" />
    </div>
    <DismissButton
      v-if="canClose"
      :label="props.closeLabel"
      :icon-size="16"
      class="-me-2 h-7 w-7 opacity-70"
      @click="emit('close')"
    />
  </BannerSimple>
</template>

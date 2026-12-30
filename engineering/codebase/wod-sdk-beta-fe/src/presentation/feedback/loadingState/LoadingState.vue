<script lang="ts">
import { Size, useRootAttrs } from '../../../foundation/styles';
import { SpinnerTone } from '../spinner/Spinner.variants';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for the centered loading state. */
export interface LoadingStateProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The heading copy. Default `"Loading…"`. Rich content → the `title` slot. */
  readonly title?: string;

  /** The body text below the title. Rich content → the `description` slot. */
  readonly description?: string;

  /** The size of the spinner. Default `lg`. */
  readonly size?: Size;
}
</script>

<script setup lang="ts">
import { useTemplateRef } from 'vue';

import { useLocale, useLocaleDefaults } from '../../../foundation/i18n';
import Spinner from '../spinner/Spinner.vue';

/** Renders a centered spinner, title and description; `role="status"` is the one live region. */
defineOptions({ name: 'LoadingState', inheritAttrs: false });

const componentProps = withDefaults(defineProps<LoadingStateProps>(), {
  size: Size.Lg,
});
const props = useLocaleDefaults(componentProps, 'LoadingState', { title: 'Loading…' });
const locale = useLocale();

defineSlots<{
  /** The heading line under the spinner. Falls back to the `title` prop. */
  title?(): unknown;
  /** The body text under the title. Falls back to the `description` prop. */
  description?(): unknown;
}>();

const el = useTemplateRef<HTMLDivElement>('el');
const { classes, rest } = useRootAttrs(() => 'flex flex-col items-center justify-center gap-3 py-12 text-center');

defineExpose({ el });
</script>

<template>
  <div ref="el" role="status" v-bind="rest" :class="classes">
    <Spinner :size="props.size" :tone="SpinnerTone.Primary" is-decorative />
    <div v-if="$slots.title || props.title" class="text-sm font-medium text-foreground">
      <slot name="title">{{ props.title }}</slot>
    </div>
    <span v-else class="sr-only">{{ locale.t('LoadingState.loading', undefined, 'Loading') }}</span>
    <div v-if="$slots.description || props.description" class="text-sm text-muted-foreground">
      <slot name="description">{{ props.description }}</slot>
    </div>
  </div>
</template>

<script lang="ts">
import { useRootAttrs, type Size } from '../../../foundation/styles';
import type { SpinnerTone } from './Spinner.variants';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for the spinning circle. */
export interface SpinnerProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The diameter step. */
  readonly size?: Size;
  /** The color tone. */
  readonly tone?: SpinnerTone;
  /** The accessible label. Default `"Loading"`. Ignored when `isDecorative`. */
  readonly label?: string;

  /** Draws no `role` and no hidden label, for a spinner inside a region that already says it is loading. */
  readonly isDecorative?: boolean;
}
</script>

<script setup lang="ts">
import { useTemplateRef } from 'vue';

import { useLocaleDefaults } from '../../../foundation/i18n';
import { spinnerVariants } from './Spinner.variants';

/** Renders a spinning circle and a hidden label; a decorative one has neither the label nor `role="status"`. */
defineOptions({ name: 'Spinner', inheritAttrs: false });

const componentProps = withDefaults(defineProps<SpinnerProps>(), { isDecorative: false });
const props = useLocaleDefaults(componentProps, 'Spinner', { label: 'Loading' });

const el = useTemplateRef<HTMLSpanElement>('el');

/** The caller's `class` lands on the spinning circle, the other attributes on the wrapper. */
const { classes, rest } = useRootAttrs(() => spinnerVariants({ size: props.size, tone: props.tone }));

defineExpose({ el });
</script>

<template>
  <span v-if="props.isDecorative" ref="el" aria-hidden="true" v-bind="rest">
    <span :class="classes" />
  </span>
  <span v-else ref="el" role="status" v-bind="rest">
    <span :class="classes" />
    <span class="sr-only">{{ props.label }}</span>
  </span>
</template>

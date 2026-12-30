<script lang="ts">
import { Size, useRootAttrs } from '../../../foundation/styles';
import type { SpinnerProps } from '../spinner/Spinner.vue';
import { SpinnerTone } from '../spinner/Spinner.variants';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for the inline spinner. */
export interface InlineSpinnerProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The spinner's diameter step. Default `sm`. */
  readonly size?: SpinnerProps['size'];

  /** The spinner's colour tone. Default `default`. */
  readonly tone?: SpinnerProps['tone'];
}
</script>

<script setup lang="ts">
import { useTemplateRef } from 'vue';

import { useLocale } from '../../../foundation/i18n';
import Spinner from '../spinner/Spinner.vue';

/** Renders a spinner beside its label on one line; the span is the one `role="status"` region. */
defineOptions({ name: 'InlineSpinner', inheritAttrs: false });

const props = withDefaults(defineProps<InlineSpinnerProps>(), { size: Size.Sm, tone: SpinnerTone.Default });
const locale = useLocale();

defineSlots<{
  /** The label beside the spinner. Falls back to `Loading…`. */
  default?(): unknown;
}>();

const el = useTemplateRef<HTMLSpanElement>('el');
const { classes, rest } = useRootAttrs(() => 'inline-flex items-center gap-2 text-sm text-muted-foreground');

defineExpose({ el });
</script>

<template>
  <span ref="el" role="status" v-bind="rest" :class="classes">
    <Spinner :size="props.size" :tone="props.tone" is-decorative />
    <slot>{{ locale.t('InlineSpinner.loading', undefined, 'Loading…') }}</slot>
  </span>
</template>

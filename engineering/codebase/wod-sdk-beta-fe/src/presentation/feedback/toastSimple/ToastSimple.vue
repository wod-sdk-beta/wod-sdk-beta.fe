<script lang="ts">
import { Padding, Radius, Severity, surfaceVariants, SurfaceVariant, useRootAttrs } from '../../../foundation/styles';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for the atomic toast card. */
export interface ToastSimpleProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The semantic severity palette. Default `neutral`. */
  readonly severity?: Severity;
}
</script>

<script setup lang="ts">
import { useTemplateRef } from 'vue';

/** Renders one tone-driven notification around free-form children; a caller's `role` wins over `status`. */
defineOptions({ name: 'ToastSimple', inheritAttrs: false });

const props = withDefaults(defineProps<ToastSimpleProps>(), { severity: Severity.Neutral });

defineSlots<{
  /** The toast content. */
  default?(): unknown;
}>();

const el = useTemplateRef<HTMLDivElement>('el');

const { classes, rest } = useRootAttrs(() => [
  'pointer-events-auto text-sm',
  surfaceVariants({
    variant: SurfaceVariant.Surface,
    tone: props.severity,
    radius: Radius.Md,
    padding: Padding.Md,
    elevation: 3,
  }),
]);

defineExpose({ el });
</script>

<template>
  <div ref="el" role="status" aria-live="polite" v-bind="rest" :class="classes"><slot /></div>
</template>

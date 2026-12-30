<script lang="ts">
import { Severity, useRootAttrs } from '../../../foundation/styles';

/** Defines props for the atomic alert. */
export interface AlertSimpleProps {
  /** The semantic severity palette. Default `info`. */
  readonly severity?: Severity;
}
</script>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';

import { alertSimpleVariants } from './AlertSimple.variants';

/** Renders a severity-tinted alert around free-form children; danger is announced as `alert`, the rest as `status`. */
defineOptions({ name: 'AlertSimple', inheritAttrs: false });

const props = defineProps<AlertSimpleProps>();

defineSlots<{
  /** The alert content. */
  default?(): unknown;
}>();

const el = useTemplateRef<HTMLDivElement>('el');
const { classes, rest } = useRootAttrs(() => alertSimpleVariants({ severity: props.severity }));

/** Danger interrupts the reader (`alert`); the rest wait their turn (`status`). */
const role = computed(() => (props.severity === Severity.Danger ? 'alert' : 'status'));

defineExpose({ el });
</script>

<template>
  <div ref="el" :role="role" v-bind="rest" :class="classes"><slot /></div>
</template>

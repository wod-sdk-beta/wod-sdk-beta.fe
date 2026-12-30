<script lang="ts">
import { Severity, Size, type CompactSize } from '../../../foundation/styles';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for a `Status`. */
export interface StatusProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The semantic tone of the dot. Default `success`. */
  readonly tone?: Severity;

  /** Draws a pulsing ring around the dot. */
  readonly hasPulse?: boolean;

  /** The visual size, driving the dot, type size and gap. Default `md`. */
  readonly size?: CompactSize;
}
</script>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';
import { useRootAttrs } from '../../../foundation/styles';
import { StatusSizeClass } from './Status.variants';
import StatusDot from './StatusDot.vue';

/** Renders a coloured dot beside a text label, for server status, presence or build state. */
defineOptions({ name: 'Status', inheritAttrs: false });

defineSlots<{
  /** The label after the dot. */
  default?(): unknown;
}>();

const props = withDefaults(defineProps<StatusProps>(), {
  tone: Severity.Success,
  size: Size.Md,
  hasPulse: undefined,
});

const { classes, rest } = useRootAttrs(() => ['inline-flex items-center text-foreground', size.value.wrapper]);
const el = useTemplateRef<HTMLSpanElement>('el');

const size = computed(() => StatusSizeClass[props.size]);

defineExpose({ el });
</script>

<template>
  <span ref="el" v-bind="rest" :class="classes">
    <StatusDot :tone="props.tone" :dot-class="size.dot" :has-pulse="props.hasPulse" />
    <slot />
  </span>
</template>

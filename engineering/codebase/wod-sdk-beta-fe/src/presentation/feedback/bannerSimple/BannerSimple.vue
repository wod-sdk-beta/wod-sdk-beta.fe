<script lang="ts">
import { Severity, useRootAttrs } from '../../../foundation/styles';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for the atomic banner. */
export interface BannerSimpleProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The semantic severity palette. Default `info`. */
  readonly severity?: Severity;
}
</script>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';

import { bannerSimpleVariants } from './BannerSimple.variants';

/** Renders a full-width severity banner; danger is announced as `alert`, every other severity as `status`. */
defineOptions({ name: 'BannerSimple', inheritAttrs: false });

const props = defineProps<BannerSimpleProps>();

defineSlots<{
  /** The banner content. */
  default?(): unknown;
}>();

const el = useTemplateRef<HTMLDivElement>('el');
const { classes, rest } = useRootAttrs(() => bannerSimpleVariants({ severity: props.severity }));

/** Danger interrupts the reader (`alert`); the rest wait their turn (`status`). */
const role = computed(() => (props.severity === Severity.Danger ? 'alert' : 'status'));

defineExpose({ el });
</script>

<template>
  <div ref="el" :role="role" v-bind="rest" :class="classes"><slot /></div>
</template>

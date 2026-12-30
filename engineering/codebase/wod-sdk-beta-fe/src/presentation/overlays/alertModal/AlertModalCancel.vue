<script lang="ts">
import type { NativeButtonAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for the dismissing button of an `AlertModal`. */
// eslint-disable-next-line @typescript-eslint/no-empty-object-type -- the public name of the attributes it takes.
export interface AlertModalCancelProps extends /* @vue-ignore */ NativeButtonAttributes {}
</script>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';
import { ButtonType } from '../../../foundation/dom';
import { useRootAttrs } from '../../../foundation/styles';
import OverlayCloseButton from '../OverlayCloseButton.vue';
import { AlertModalCancelClass } from './AlertModal.variants';

/** Renders the dismissing button of an `AlertModal`; it closes the dialog without an action. */
defineOptions({ name: 'AlertModalCancel', inheritAttrs: false });

defineProps<AlertModalCancelProps>();

/** The button label. */
defineSlots<{ default(): unknown }>();

const { classes, rest } = useRootAttrs(() => AlertModalCancelClass);
const inner = useTemplateRef<InstanceType<typeof OverlayCloseButton>>('inner');
const el = computed(() => inner.value?.el ?? null);

defineExpose({ el });
</script>

<template>
  <OverlayCloseButton ref="inner" as-child>
    <button v-bind="rest" :type="ButtonType.Button" :class="classes"><slot /></button>
  </OverlayCloseButton>
</template>

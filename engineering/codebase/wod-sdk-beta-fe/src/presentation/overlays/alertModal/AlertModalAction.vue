<script lang="ts">
import type { NativeButtonAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for the confirming button of an `AlertModal`. */
// eslint-disable-next-line @typescript-eslint/no-empty-object-type -- the public name of the attributes it takes.
export interface AlertModalActionProps extends /* @vue-ignore */ NativeButtonAttributes {}
</script>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';
import { ButtonType } from '../../../foundation/dom';
import { useRootAttrs } from '../../../foundation/styles';
import { useOverlayChromeContext } from '../OverlayChrome';
import OverlayCloseButton from '../OverlayCloseButton.vue';
import { AlertModalActionClass } from './AlertModal.variants';

/** Renders the confirming button of an `AlertModal`; it fires `select`, then closes the dialog. */
defineOptions({ name: 'AlertModalAction', inheritAttrs: false });

defineProps<AlertModalActionProps>();

/** The button label. */
defineSlots<{ default(): unknown }>();

const emit = defineEmits<{
  /** Fires when the reader confirms, just before the dialog closes. */
  select: [];
}>();

const { open } = useOverlayChromeContext();
const { classes, rest } = useRootAttrs(() => AlertModalActionClass);
const inner = useTemplateRef<InstanceType<typeof OverlayCloseButton>>('inner');
const el = computed(() => inner.value?.el ?? null);

/** Reports the pick once: not for a click the caller prevented, nor for one on a dialog that is closing. */
function handleClick(event: MouseEvent): void {
  if (event.defaultPrevented || !open.value) return;
  emit('select');
}

defineExpose({ el });
</script>

<template>
  <OverlayCloseButton ref="inner" as-child>
    <button v-bind="rest" :type="ButtonType.Button" :class="classes" @click="handleClick"><slot /></button>
  </OverlayCloseButton>
</template>

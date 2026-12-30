<script lang="ts">
import type { NativeButtonAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for the control that opens a `Modal`. */
export interface ModalTriggerProps extends /* @vue-ignore */ NativeButtonAttributes {
  /** Merges onto the single slot child instead of rendering a `<button>`. Default `false`. */
  readonly asChild?: boolean;
}
</script>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';
import OverlayTrigger from '../OverlayTrigger.vue';
import { useModalContext } from './Modal.vue';

/** Renders the control that opens the enclosing `Modal` and takes focus back on close. */
defineOptions({ name: 'ModalTrigger' });

/** The trigger content. */
defineSlots<{ default(): unknown }>();

const props = withDefaults(defineProps<ModalTriggerProps>(), { asChild: false });

const context = useModalContext();
const inner = useTemplateRef<InstanceType<typeof OverlayTrigger>>('inner');
const el = computed(() => inner.value?.el ?? null);

defineExpose({ el });
</script>

<template>
  <OverlayTrigger ref="inner" :context="context" :as-child="props.asChild"><slot /></OverlayTrigger>
</template>

<script lang="ts">
import type { NativeButtonAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for the control that toggles a `Popover`. */
export interface PopoverTriggerProps extends /* @vue-ignore */ NativeButtonAttributes {
  /** Merges onto the single slot child instead of rendering a `<button>`. Default `false`. */
  readonly asChild?: boolean;
}
</script>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';
import OverlayTrigger from '../OverlayTrigger.vue';
import { usePopoverContext } from './Popover.vue';

/** Renders the control that toggles the enclosing `Popover` and anchors its panel. */
defineOptions({ name: 'PopoverTrigger' });

/** The trigger content. */
defineSlots<{ default(): unknown }>();

const props = withDefaults(defineProps<PopoverTriggerProps>(), { asChild: false });

const context = usePopoverContext();
const inner = useTemplateRef<InstanceType<typeof OverlayTrigger>>('inner');
const el = computed(() => inner.value?.el ?? null);

defineExpose({ el });
</script>

<template>
  <OverlayTrigger ref="inner" :context="context" can-toggle :as-child="props.asChild"><slot /></OverlayTrigger>
</template>

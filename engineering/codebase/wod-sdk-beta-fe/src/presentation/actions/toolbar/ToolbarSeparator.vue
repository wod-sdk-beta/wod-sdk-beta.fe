<script lang="ts">
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for `ToolbarSeparator`: the attributes of its `<div>`. */
// eslint-disable-next-line @typescript-eslint/no-empty-object-type -- the public name of the attributes it takes.
export interface ToolbarSeparatorProps extends /* @vue-ignore */ NativeElementAttributes {}
</script>

<script setup lang="ts">
import { computed } from 'vue';
import { Orientation, useRootAttrs } from '../../../foundation/styles';
import { ToolbarClass } from './Toolbar.variants';
import { useToolbarContext } from './ToolbarContext';

/** Renders a hairline rule between two toolbar groups, turned across the toolbar's own axis. */
defineOptions({ name: 'ToolbarSeparator', inheritAttrs: false });

defineProps<ToolbarSeparatorProps>();

const context = useToolbarContext();

const isVertical = computed(() => context.orientation === Orientation.Vertical);

const { classes: rootClass, rest: passthroughAttrs } = useRootAttrs(() => [
  ToolbarClass.Separator,
  isVertical.value ? ToolbarClass.SeparatorAcrossColumn : ToolbarClass.SeparatorAcrossRow,
]);
</script>

<template>
  <div
    role="separator"
    :aria-orientation="isVertical ? Orientation.Horizontal : Orientation.Vertical"
    :class="rootClass"
    v-bind="passthroughAttrs"
  />
</template>

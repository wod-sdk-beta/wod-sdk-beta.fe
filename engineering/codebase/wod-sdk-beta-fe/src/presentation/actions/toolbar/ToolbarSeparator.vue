<script setup lang="ts">
import { computed } from 'vue';
import { Orientation, useRootAttrs } from '../../../foundation/styles';
import { ToolbarClass } from './Toolbar.variants';
import { useToolbarContext } from './ToolbarContext';

/** Renders a hairline rule between two toolbar groups, turned across the toolbar's own axis. */
defineOptions({ name: 'ToolbarSeparator', inheritAttrs: false });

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

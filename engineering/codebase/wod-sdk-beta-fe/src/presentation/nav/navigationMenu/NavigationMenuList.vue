<script lang="ts">
/** Defines props for the strip of navigation items; it declares none. */
export type NavigationMenuListProps = Record<string, never>;
</script>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';
import { resolveElement } from '../../../foundation/dom';
import { RovingFocusGroup, type ComponentElement } from '../../../foundation/primitives';
import { Axis, useRootAttrs } from '../../../foundation/styles';

/** Renders the horizontal strip of items, walked with the arrow keys. */
defineOptions({ name: 'NavigationMenuList', inheritAttrs: false });

/** The `NavigationMenuItem` entries. */
defineSlots<{ default(): unknown }>();

const root = useTemplateRef<ComponentElement>('root');
const el = computed(() => resolveElement(root.value));

const { classes, rest } = useRootAttrs(() => 'flex items-center gap-1');

defineExpose({ el });
</script>

<template>
  <!-- The role replaces the primitive's `group`. -->
  <RovingFocusGroup ref="root" :orientation="Axis.Horizontal" can-loop role="list" v-bind="rest" :class="classes">
    <slot />
  </RovingFocusGroup>
</template>

<script lang="ts">
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for the strip of navigation items; it declares none. */
// eslint-disable-next-line @typescript-eslint/no-empty-object-type -- the public name of the attributes it takes.
export interface NavigationMenuListProps extends /* @vue-ignore */ NativeElementAttributes {}
</script>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';
import { resolveElement } from '../../../foundation/dom';
import { RovingFocusGroup, type ComponentElement } from '../../../foundation/primitives';
import { Axis, useRootAttrs } from '../../../foundation/styles';

/** Renders the horizontal strip of items, walked with the arrow keys. */
defineOptions({ name: 'NavigationMenuList', inheritAttrs: false });

defineProps<NavigationMenuListProps>();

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

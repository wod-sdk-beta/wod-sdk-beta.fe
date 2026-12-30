<script lang="ts">
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/* eslint-disable-next-line @typescript-eslint/no-empty-object-type -- the public name of the list's props. */
export interface TabsGroupListProps extends /* @vue-ignore */ NativeElementAttributes {}
</script>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';
import { resolveElement } from '../../../foundation/dom';
import { RovingFocusGroup, type ComponentElement } from '../../../foundation/primitives';
import { Orientation, useRootAttrs } from '../../../foundation/styles';
import { useTabsContext } from './TabsGroupContext';

/** Renders the tablist strip, with arrow-key moves between its tabs. */
defineOptions({ name: 'TabsGroupList', inheritAttrs: false });

defineProps<TabsGroupListProps>();

defineSlots<{
  /** The `TabsGroupTab` children. */
  default(): unknown;
}>();

const tabs = useTabsContext();
const { classes, rest } = useRootAttrs(() => [
  'inline-flex border-border',
  tabs.orientation === Orientation.Vertical
    ? 'flex-col border-e [--coarse-hit-gap-y:0px]'
    : 'flex-row border-b [--coarse-hit-gap-x:0px]',
]);
const el = useTemplateRef<ComponentElement>('el');

defineExpose({ el: computed(() => resolveElement(el.value)) });
</script>

<template>
  <RovingFocusGroup
    ref="el"
    :orientation="tabs.orientation"
    can-loop
    role="tablist"
    :aria-orientation="tabs.orientation"
    :data-orientation="tabs.orientation"
    v-bind="rest"
    :class="classes"
  >
    <slot />
  </RovingFocusGroup>
</template>

<script lang="ts">
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for one tab panel. */
export interface TabsGroupPanelProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The value this panel belongs to, which pairs it with the tab of the same value. */
  readonly value: string;
}
</script>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';
import { FocusRing, useRootAttrs } from '../../../foundation/styles';
import { panelIdOf, tabIdOf, useTabsContext } from './TabsGroupContext';

/** Renders the panel of one tab, mounted only while that tab is active. */
defineOptions({ name: 'TabsGroupPanel', inheritAttrs: false });

defineSlots<{
  /** The panel content. */
  default(): unknown;
}>();

const props = defineProps<TabsGroupPanelProps>();

// The outgoing panel unmounts at once, per APG, so the incoming one is a fresh mount and fades in again.
const { classes, rest } = useRootAttrs(() => [
  'flex-1 outline-hidden motion-safe:animate-(--animate-fade-in)',
  FocusRing.Ring,
]);
const el = useTemplateRef<HTMLDivElement>('el');
const tabs = useTabsContext();

const isActive = computed(() => tabs.value === props.value);
const tabId = computed(() => tabIdOf(tabs.baseId, props.value));
const panelId = computed(() => panelIdOf(tabs.baseId, props.value));

// In the template `tabindex` precedes `rest`, so a caller's wins; the id and the ARIA wiring follow it.
defineExpose({ el });
</script>

<template>
  <div
    v-if="isActive"
    ref="el"
    :tabindex="0"
    v-bind="rest"
    :id="panelId"
    role="tabpanel"
    :aria-labelledby="tabId"
    :class="classes"
  >
    <slot />
  </div>
</template>

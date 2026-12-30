<script lang="ts">
import { AriaAttribute, dataAttr } from '../../../foundation/dom';
import { useRootAttrs } from '../../../foundation/styles';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for the vertical app sidebar menu. */
export interface SidebarMenuProps extends /* @vue-ignore */ NativeElementAttributes {
  /** Whether the menu shows as an icon rail; its labels stay for assistive technology. Default `false`. */
  readonly isCollapsed?: boolean;
}
</script>

<script setup lang="ts">
import { computed, provide, useAttrs } from 'vue';
import { useLocale } from '../../../foundation/i18n';
import { SidebarMenuKey } from './SidebarMenuContext';

/** Renders an app's vertical navigation: destinations, sections and collapsible groups, or their icon rail. */
defineOptions({ name: 'SidebarMenu', inheritAttrs: false });

defineSlots<{
  /** The `SidebarMenuItem`, `SidebarMenuGroup` and `SidebarMenuSection` parts. */
  default(): unknown;
}>();

const props = withDefaults(defineProps<SidebarMenuProps>(), { isCollapsed: false });

const attrs = useAttrs();
const locale = useLocale();

provide(SidebarMenuKey, {
  get isCollapsed() {
    return props.isCollapsed;
  },
});

/** The landmark's name: the caller's `aria-label`, else the localized default. */
const landmarkName = computed(
  () => (attrs[AriaAttribute.Label] as string | undefined) ?? locale.t('SidebarMenu.label', undefined, 'Sidebar'),
);

/* A zero vertical hit gap: the rows' hit areas grow sideways only, so none takes its neighbour's tap. */
const { classes, rest } = useRootAttrs(() => 'flex flex-col [--coarse-hit-gap-y:0px]', [AriaAttribute.Label]);
</script>

<template>
  <nav v-bind="rest" :aria-label="landmarkName" :data-collapsed="dataAttr(props.isCollapsed)" :class="classes">
    <ul role="list" class="flex flex-col gap-0.5">
      <slot />
    </ul>
  </nav>
</template>

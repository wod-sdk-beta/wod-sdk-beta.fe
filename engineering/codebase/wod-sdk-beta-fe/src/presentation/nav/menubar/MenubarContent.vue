<script lang="ts">
import { Placement } from '../../../foundation/primitives';
import type { MenuSurfaceProps } from '../menu/MenuSurfaceProps';

/** Defines props for the menu surface of one bar entry. */
export interface MenubarContentProps extends MenuSurfaceProps {
  /** Where the menu sits against its trigger. Default `bottom-start`. */
  readonly placement?: Placement;

  /** The distance between trigger and menu in px. Default 4. */
  readonly offset?: number;
}
</script>

<script setup lang="ts">
import { computed, useAttrs } from 'vue';
import { KeyExtensions } from '../../../foundation/dom';
import Menu from '../menu/Menu.vue';
import { useMenubarContext, useMenubarMenuContext } from './MenubarContext';

/** Renders the menu surface for one bar entry. */
defineOptions({ name: 'MenubarContent', inheritAttrs: false });

/** The menu rows. */
defineSlots<{ default(): unknown }>();

const props = withDefaults(defineProps<MenubarContentProps>(), { placement: Placement.BottomStart, offset: 4 });

const attrs = useAttrs();
const bar = useMenubarContext();
const menu = useMenubarMenuContext();
const isOpen = menu.open;
/** The trigger: the anchor, and where focus returns, since after a switch the row focus came from is gone. */
const anchor = computed(() => menu.triggerEl.value);

/** Switches to the menu beside this one; a row that used the arrow itself has prevented it. */
function handleKeydown(event: KeyboardEvent): void {
  if (!event.defaultPrevented && !KeyExtensions.isComposing(event)) bar.navigate(menu.id, event);
}
</script>

<template>
  <Menu
    :return-focus="() => anchor"
    v-bind="{ ...props, ...attrs }"
    :open="isOpen"
    :anchor="anchor"
    @update:open="menu.setOpen"
    @keydown="handleKeydown"
  >
    <slot />
  </Menu>
</template>

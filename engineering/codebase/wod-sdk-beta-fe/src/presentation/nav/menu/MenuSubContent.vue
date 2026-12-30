<script lang="ts">
import type { MenuSurfaceProps } from './MenuSurfaceProps';

/** Defines props for the submenu surface. */
export interface MenuSubContentProps extends MenuSurfaceProps {
  /** The distance between the trigger row and the surface in px. Default 2. */
  readonly offset?: number;
}
</script>

<script setup lang="ts">
import { computed, useAttrs } from 'vue';
import { isRightToLeft } from '../../../foundation/dom';
import { Placement } from '../../../foundation/primitives';
import Menu from './Menu.vue';
import { useMenuContext, useMenuSubContext } from './MenuContext';
import { MenuExtensions } from './MenuExtensions';

/** Renders the submenu surface beside its trigger row while the `MenuSub` is open. */
defineOptions({ name: 'MenuSubContent', inheritAttrs: false });

/** The submenu rows. */
defineSlots<{ default(): unknown }>();

const props = withDefaults(defineProps<MenuSubContentProps>(), { offset: 2 });

const attrs = useAttrs();
const parent = useMenuContext();
const sub = useMenuSubContext();
const isOpen = sub.open;

const anchor = computed(() => sub.triggerEl.value);

/** The side the surface opens on — the trigger row's inline end. */
const placement = computed(() => (isRightToLeft(anchor.value) ? Placement.LeftStart : Placement.RightStart));

/** Holds the submenu open once the mouse reaches it. */
function handlePointerEnter(event: PointerEvent): void {
  if (MenuExtensions.isMousePointer(event)) parent.holdSubmenu();
}
</script>

<template>
  <!-- The id and name are bound after the caller's attributes: the trigger's aria-controls points at them. -->
  <Menu
    v-if="isOpen"
    v-bind="{ ...props, ...attrs }"
    :id="sub.contentId"
    :open="isOpen"
    :anchor="anchor"
    :placement="placement"
    :return-focus="() => anchor"
    :aria-labelledby="sub.triggerId"
    @update:open="sub.setOpen(false)"
    @pointerenter="handlePointerEnter"
  >
    <slot />
  </Menu>
</template>

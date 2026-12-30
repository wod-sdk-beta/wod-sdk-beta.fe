<script lang="ts">
import { Placement } from '../../../foundation/primitives';
import type { MenuSurfaceProps } from '../menu/MenuSurfaceProps';

/** Defines props for the context menu's surface. */
export interface ContextMenuContentProps extends MenuSurfaceProps {
  /** Where the menu sits against the gesture's point. Default `bottom-start`. */
  readonly placement?: Placement;

  /** The distance between the gesture point and the menu in px. Default 2. */
  readonly offset?: number;
}
</script>

<script setup lang="ts">
import { useAttrs } from 'vue';
import Menu from '../menu/Menu.vue';
import { useContextMenuContext } from './ContextMenuContext';

/** Renders the menu surface, anchored to the point the gesture happened at. */
defineOptions({ name: 'ContextMenuContent', inheritAttrs: false });

/** The menu rows. */
defineSlots<{ default(): unknown }>();

const props = withDefaults(defineProps<ContextMenuContentProps>(), {
  placement: Placement.BottomStart,
  offset: 2,
});

const attrs = useAttrs();
const { open: isOpen, close, anchor, restoreFocus } = useContextMenuContext();
</script>

<template>
  <Menu
    v-bind="{ ...props, ...attrs }"
    :open="isOpen"
    :anchor="anchor"
    :return-focus="() => restoreFocus.current"
    @update:open="close"
  >
    <slot />
  </Menu>
</template>

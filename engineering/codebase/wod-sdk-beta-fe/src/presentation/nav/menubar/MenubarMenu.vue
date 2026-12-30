<script lang="ts">
/** Defines props for one entry of a menu bar. */
export interface MenubarMenuProps {
  /** The stable id for this menu — used for active-menu tracking. */
  readonly value: string;
}
</script>

<script setup lang="ts">
import { computed, provide, shallowRef } from 'vue';
import { menubarMenuContextKey, useMenubarContext } from './MenubarContext';

/** Renders only its slot, pairing one `MenubarTrigger` with its `MenubarContent`. */
defineOptions({ name: 'MenubarMenu', inheritAttrs: false });

/** One `MenubarTrigger` and one `MenubarContent`. */
defineSlots<{ default(): unknown }>();

const props = defineProps<MenubarMenuProps>();

const bar = useMenubarContext();

provide(menubarMenuContextKey, {
  get id() {
    return props.value;
  },
  open: computed(() => bar.activeId.value === props.value),
  setOpen: (next) => bar.setActiveId(next ? props.value : null),
  triggerEl: shallowRef<HTMLElement | null>(null),
});
</script>

<template>
  <slot />
</template>

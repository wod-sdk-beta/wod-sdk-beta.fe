<script lang="ts">
import type { MenuSurfaceProps } from '../menu/MenuSurfaceProps';

/** Defines props for the dropdown's menu surface. */
export type DropdownMenuContentProps = MenuSurfaceProps;
</script>

<script setup lang="ts">
import { computed, useAttrs } from 'vue';
import Menu from '../menu/Menu.vue';
import { useDropdownMenuContext } from './DropdownMenuContext';

/** Renders the menu surface, anchored to the trigger. */
defineOptions({ name: 'DropdownMenuContent', inheritAttrs: false });

/** The menu rows. */
defineSlots<{ default(): unknown }>();

const props = defineProps<DropdownMenuContentProps>();

const attrs = useAttrs();
const { open: isOpen, setOpen, triggerEl, openFocus, placement, offset } = useDropdownMenuContext();
const anchor = computed(() => triggerEl.value);
</script>

<template>
  <Menu
    v-bind="{ ...props, ...attrs }"
    :open="isOpen"
    :anchor="anchor"
    :placement="placement"
    :offset="offset"
    :initial-focus="openFocus"
    @update:open="setOpen"
  >
    <slot />
  </Menu>
</template>

<script lang="ts">
import { Placement } from '../../../foundation/primitives';

/** Defines props for the root of a trigger-opened menu. */
export interface DropdownMenuProps {
  /** The open state, controlled. The `v-model:open` binding target. */
  readonly open?: boolean;

  /** The initial open state when uncontrolled. Default `false`. */
  readonly defaultOpen?: boolean;

  /** Where the menu sits against the trigger. Default `bottom-start`. */
  readonly placement?: Placement;

  /** The distance between trigger and menu in px. Default 6. */
  readonly offset?: number;
}
</script>

<script setup lang="ts">
import { computed, provide, shallowRef, watch } from 'vue';
import { useOpenState } from '../../../foundation/state';
import { MenuEdge } from '../menu/MenuEdge';
import { dropdownMenuContextKey } from './DropdownMenuContext';

/** Renders only its slot, owning the open state and placement of the DropdownMenu tree below. */
defineOptions({ name: 'DropdownMenu', inheritAttrs: false });

/** One `DropdownMenuTrigger` and one `DropdownMenuContent`. */
defineSlots<{ default(): unknown }>();

/* An absent `open` stays `undefined`, which selects uncontrolled mode. */
const props = withDefaults(defineProps<DropdownMenuProps>(), {
  open: undefined,
  defaultOpen: false,
  placement: Placement.BottomStart,
  offset: 6,
});

const emit = defineEmits<{
  /** Fires when the menu opens or closes — the `v-model:open` half. */
  'update:open': [open: boolean];
}>();

const { open, setOpen } = useOpenState(props, emit);
const openFocus = shallowRef<MenuEdge>(MenuEdge.First);

/** Resets the requested row after a close, so an open without a gesture starts at the first. */
watch(open, (isOpen) => {
  if (!isOpen) openFocus.value = MenuEdge.First;
});

provide(dropdownMenuContextKey, {
  open,
  setOpen,
  triggerEl: shallowRef<HTMLElement | null>(null),
  openFocus,
  placement: computed(() => props.placement),
  offset: computed(() => props.offset),
});
</script>

<template>
  <slot />
</template>

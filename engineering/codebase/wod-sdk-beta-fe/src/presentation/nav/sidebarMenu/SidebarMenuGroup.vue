<script lang="ts">
import { openState } from '../../../foundation/dom';
import { Icon, type IconAdapter } from '../../../foundation/icons';
import { useOpenState } from '../../../foundation/state';
import { useRootAttrs } from '../../../foundation/styles';
import {
  SidebarMenuFadeClass,
  SidebarMenuIconClass,
  SidebarMenuIconSize,
  SidebarMenuMotionClass,
  SidebarMenuRowClass,
} from './SidebarMenu.variants';
import type { NativeListItemAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for a collapsible group of sidebar destinations. */
export interface SidebarMenuGroupProps extends /* @vue-ignore */ NativeListItemAttributes {
  /** The group's name on its toggle and on the nested list. */
  readonly label: string;

  /** The toggle row's icon, drawn at 16px. The `icon` slot is its rich override. */
  readonly icon?: IconAdapter;

  /** The open state, controlled. The `v-model:open` binding target. */
  readonly open?: boolean;

  /** The initial open state when uncontrolled. Default `false`. */
  readonly defaultOpen?: boolean;
}
</script>

<script setup lang="ts">
import { computed } from 'vue';
import { ChevronRight } from 'lucide-vue-next';
import { useId } from '../../../foundation/identifiers';
import CollapsibleGroup from '../../display/collapsibleGroup/CollapsibleGroup.vue';
import CollapsibleGroupContent from '../../display/collapsibleGroup/CollapsibleGroupContent.vue';
import { useSidebarMenuContext } from './SidebarMenuContext';

/** Renders nested sidebar destinations under one toggle row. */
defineOptions({ name: 'SidebarMenuGroup', inheritAttrs: false });

defineSlots<{
  /** The nested `SidebarMenuItem` destinations. */
  default(): unknown;

  /** The toggle row's icon, in place of the `icon` prop. */
  icon?(): unknown;
}>();

const props = withDefaults(defineProps<SidebarMenuGroupProps>(), {
  icon: undefined,
  open: undefined,
  defaultOpen: false,
});

const emit = defineEmits<{
  /** Fires when the reader opens or closes the group; the `v-model:open` half. */
  'update:open': [open: boolean];
}>();

const context = useSidebarMenuContext();
const listId = useId('sidebar-group');

const { open: isOpen, setOpen } = useOpenState(props, emit);

/** Whether the nested list shows: never in the rail, which has no room for its rows. */
const isShown = computed(() => isOpen.value && !context.isCollapsed);

const { classes, rest } = useRootAttrs(() => 'flex min-w-0 flex-col');
</script>

<template>
  <li v-bind="rest" :class="classes" :data-state="openState(isOpen)">
    <CollapsibleGroup :open="isShown">
      <button
        type="button"
        :aria-expanded="isShown"
        :aria-controls="listId"
        :class="SidebarMenuRowClass"
        @click="setOpen(!isOpen)"
      >
        <span v-if="$slots.icon || props.icon" :class="SidebarMenuIconClass" aria-hidden="true">
          <slot name="icon"><Icon v-if="props.icon" :icon="props.icon" :size="SidebarMenuIconSize" /></slot>
        </span>
        <span
          :class="['min-w-0 flex-1 truncate text-start', SidebarMenuFadeClass, context.isCollapsed && 'opacity-0']"
          >{{ props.label }}</span
        >
        <ChevronRight
          :class="[
            'size-4 shrink-0 text-muted-foreground motion-safe:transition-[rotate,opacity]',
            SidebarMenuMotionClass,
            isShown ? 'rotate-90' : 'rtl:rotate-180',
            context.isCollapsed && 'opacity-0',
          ]"
          aria-hidden="true"
        />
      </button>
      <CollapsibleGroupContent is-force-mounted :role="undefined" :aria-labelledby="undefined">
        <ul
          :id="listId"
          role="list"
          :aria-label="props.label"
          class="ms-4 flex flex-col gap-0.5 border-s border-border pt-0.5 ps-2"
        >
          <slot />
        </ul>
      </CollapsibleGroupContent>
    </CollapsibleGroup>
  </li>
</template>

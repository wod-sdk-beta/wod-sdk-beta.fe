<script lang="ts">
import { cn, useRootAttrs } from '../../../foundation/styles';
import { SidebarMenuFadeClass, SidebarMenuMotionClass } from './SidebarMenu.variants';
import type { NativeListItemAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for a section of sidebar destinations. */
export interface SidebarMenuSectionProps extends /* @vue-ignore */ NativeListItemAttributes {
  /** The section's heading and its list's name. Omitted, the section draws no heading row and no `actions`. */
  readonly label?: string;
}
</script>

<script setup lang="ts">
import { computed, useSlots } from 'vue';
import { useId } from '../../../foundation/identifiers';
import { useSidebarMenuContext } from './SidebarMenuContext';

/** Renders an always-open section of sidebar destinations; in the rail its heading becomes a divider. */
defineOptions({ name: 'SidebarMenuSection', inheritAttrs: false });

defineSlots<{
  /** The section's `SidebarMenuItem` and `SidebarMenuGroup` parts. */
  default(): unknown;

  /** The controls at the end of the heading row, such as an edit or an add button; hidden in the rail. */
  actions?(): unknown;
}>();

const props = withDefaults(defineProps<SidebarMenuSectionProps>(), { label: undefined });

const slots = useSlots();
const context = useSidebarMenuContext();
const labelId = useId('sidebar-section');

const hasHeading = computed(() => Boolean(props.label));

/* In the rail the heading row takes over the padding, so a section keeps its height and its items do not move. */
const { classes, rest } = useRootAttrs(() => [
  'group/sidebar-section flex min-w-0 flex-col gap-0.5 motion-safe:transition-[padding-top]',
  SidebarMenuMotionClass,
  context.isCollapsed && hasHeading.value ? 'pt-0' : 'pt-3 first:pt-0',
]);

/* The row clips its text while it closes; one with actions does not, or a button's focus ring would be cut. */
function headingClasses(): string {
  return cn(
    'relative motion-safe:transition-[height,margin-bottom]',
    slots.actions ? 'flex items-center' : 'overflow-hidden',
    SidebarMenuMotionClass,
    context.isCollapsed ? 'h-8 group-first/sidebar-section:-mb-0.5 group-first/sidebar-section:h-0' : 'h-5',
  );
}
</script>

<template>
  <li v-bind="rest" :class="classes">
    <div v-if="hasHeading" :class="headingClasses()">
      <span
        :id="labelId"
        :class="[
          'block truncate px-2.5 pb-1 text-xs font-medium text-muted-foreground',
          $slots.actions && 'min-w-0 flex-1',
          SidebarMenuFadeClass,
          context.isCollapsed && 'opacity-0',
        ]"
      >
        {{ props.label }}
      </span>
      <span
        aria-hidden="true"
        :class="[
          'absolute inset-x-0 top-1/2 border-t border-border group-first/sidebar-section:hidden',
          SidebarMenuFadeClass,
          !context.isCollapsed && 'opacity-0',
        ]"
      />
      <div
        v-if="$slots.actions"
        :inert="context.isCollapsed"
        :class="['shrink-0', SidebarMenuFadeClass, context.isCollapsed && 'absolute end-0 opacity-0']"
        data-sidebar-menu-actions
      >
        <slot name="actions" />
      </div>
    </div>
    <ul role="list" :aria-labelledby="hasHeading ? labelId : undefined" class="flex flex-col gap-0.5">
      <slot />
    </ul>
  </li>
</template>

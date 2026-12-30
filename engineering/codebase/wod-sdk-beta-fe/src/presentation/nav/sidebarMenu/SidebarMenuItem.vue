<script lang="ts">
import { dataAttr, HtmlElement, resolveElement } from '../../../foundation/dom';
import { Icon, type IconAdapter } from '../../../foundation/icons';
import { Placement, Primitive, Slottable } from '../../../foundation/primitives';
import { useRootAttrs } from '../../../foundation/styles';
import { NavExtensions } from '../NavExtensions';
import {
  SidebarMenuFadeClass,
  SidebarMenuIconClass,
  SidebarMenuIconSize,
  SidebarMenuRowClass,
} from './SidebarMenu.variants';
import type { NativeAnchorAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for one sidebar destination. */
export interface SidebarMenuItemProps extends /* @vue-ignore */ NativeAnchorAttributes {
  /** Whether this is the current place, marked `aria-current="page"` and tinted. */
  readonly isActive?: boolean;

  /** Renders the slotted router link in place of an `<a>`. Default `false`. */
  readonly asChild?: boolean;

  /** The leading icon, drawn at 16px. The `icon` slot is its rich override. */
  readonly icon?: IconAdapter;

  /** The text shown on hover or focus while the menu is a rail. */
  readonly tooltip?: string;
}
</script>

<script setup lang="ts">
import { computed, useTemplateRef, type ComponentPublicInstance } from 'vue';
import Tooltip from '../../overlays/tooltip/Tooltip.vue';
import { useSidebarMenuContext } from './SidebarMenuContext';

/** Renders one sidebar destination: icon, label and trailing content, or the icon alone in the rail. */
defineOptions({ name: 'SidebarMenuItem', inheritAttrs: false });

defineSlots<{
  /** The label, or the router link itself under `asChild`. */
  default(): unknown;

  /** The leading icon, in place of the `icon` prop. */
  icon?(): unknown;

  /** The trailing count or status dot; hidden in the rail. */
  trailing?(): unknown;
}>();

const props = withDefaults(defineProps<SidebarMenuItemProps>(), {
  isActive: undefined,
  asChild: false,
  icon: undefined,
  tooltip: undefined,
});

const context = useSidebarMenuContext();
const inner = useTemplateRef<ComponentPublicInstance>('inner');

/** `Primitive` renders the element itself, so its `$el` is the link. */
const el = computed(() => resolveElement(inner.value));

/* The label rules reach a slotted link's own label, which the item cannot wrap. */
const { classes, rest } = useRootAttrs(() => [
  'group',
  SidebarMenuRowClass,
  'data-[active]:bg-primary-soft data-[active]:text-primary-soft-foreground',
  '*:data-[sidebar-menu-label]:min-w-0 *:data-[sidebar-menu-label]:flex-1 *:data-[sidebar-menu-label]:truncate *:data-[sidebar-menu-label]:text-start',
  '*:data-[sidebar-menu-label]:motion-safe:transition-opacity *:data-[sidebar-menu-label]:motion-safe:duration-(--duration-base) *:data-[sidebar-menu-label]:motion-safe:ease-(--ease-out)',
  context.isCollapsed && '*:data-[sidebar-menu-label]:opacity-0',
]);

const link = computed(() => NavExtensions.withSafeHref(rest.value));

defineExpose({ el });
</script>

<template>
  <li class="flex">
    <Tooltip
      :content="props.tooltip"
      :is-disabled="!context.isCollapsed || !props.tooltip"
      :placement="Placement.Right"
    >
      <Primitive
        ref="inner"
        :as="HtmlElement.Anchor"
        :as-child="props.asChild"
        :aria-current="props.isActive ? 'page' : undefined"
        :data-active="dataAttr(props.isActive)"
        v-bind="link"
        :class="classes"
      >
        <span
          v-if="$slots.icon || props.icon"
          :class="[SidebarMenuIconClass, 'group-data-[active]:text-current']"
          aria-hidden="true"
        >
          <slot name="icon"><Icon v-if="props.icon" :icon="props.icon" :size="SidebarMenuIconSize" /></slot>
        </span>
        <Slottable v-if="props.asChild"><slot /></Slottable>
        <span v-else data-sidebar-menu-label><slot /></span>
        <span
          v-if="$slots.trailing"
          :inert="context.isCollapsed"
          :class="['ms-auto shrink-0', SidebarMenuFadeClass, context.isCollapsed && 'opacity-0']"
        >
          <slot name="trailing" />
        </span>
      </Primitive>
    </Tooltip>
  </li>
</template>

<script lang="ts">
import { dataAttr, HtmlElement, resolveElement } from '../../../foundation/dom';
import { Icon, type IconAdapter } from '../../../foundation/icons';
import { Orientation, Size, useRootAttrs } from '../../../foundation/styles';
import { useNavbar } from '../../layout/navbar/NavbarContext';
import { NavExtensions } from '../NavExtensions';
import { NavItemIconSize, NavItemVariant, navItemVariants } from './NavItem.variants';
import type { NativeAnchorAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for one destination of a sidebar, a rail or a top bar. */
export interface NavItemProps extends /* @vue-ignore */ NativeAnchorAttributes {
  /** Renders the slotted router link in place of an `<a>`. Default `false`. */
  readonly asChild?: boolean;

  /** Whether this is the current place, marked `aria-current="page"` and tinted. */
  readonly isActive?: boolean;

  /** The size. Default `md`. */
  readonly size?: Size;

  /** The form: a row, or a bordered pill as wide as its label. Default `row`. */
  readonly variant?: NavItemVariant;

  /** The leading icon, drawn at the size's own step. The `icon` slot is its rich override. */
  readonly icon?: IconAdapter;
}
</script>

<script setup lang="ts">
import { computed, useTemplateRef, type ComponentPublicInstance } from 'vue';
import { Primitive, Slottable } from '../../../foundation/primitives';

/** Renders one navigation destination: icon, label, trailing content and an active state. */
defineOptions({ name: 'NavItem', inheritAttrs: false });

defineSlots<{
  /** The label, or the router link itself under `asChild`. */
  default(): unknown;

  /** The leading icon, in place of the `icon` prop. */
  icon?(): unknown;

  /** The trailing content, usually a count or a status dot. */
  trailing?(): unknown;
}>();

const props = withDefaults(defineProps<NavItemProps>(), {
  asChild: false,
  isActive: undefined,
  size: Size.Md,
  variant: NavItemVariant.Row,
  icon: undefined,
});

const inner = useTemplateRef<ComponentPublicInstance>('inner');

/** `Primitive` renders the element itself, so its `$el` is the link. */
const el = computed(() => resolveElement(inner.value));

/* A top bar lays items in a row, each as wide as its label; a rail or a sidebar gives each the full row. */
const navbar = useNavbar();
const isInline = computed(
  () => props.variant === NavItemVariant.Pill || navbar?.orientation.value === Orientation.Horizontal,
);

const { classes, rest } = useRootAttrs(() =>
  navItemVariants({ variant: props.variant, size: props.size, isInline: isInline.value }),
);

const link = computed(() => NavExtensions.withSafeHref(rest.value));

defineExpose({ el });
</script>

<template>
  <Primitive
    ref="inner"
    :as="HtmlElement.Anchor"
    :as-child="props.asChild"
    :aria-current="props.isActive ? 'page' : undefined"
    :data-active="dataAttr(props.isActive)"
    v-bind="link"
    :class="classes"
  >
    <span v-if="$slots.icon || props.icon" class="text-muted-foreground group-data-[active]:text-current">
      <slot name="icon"><Icon v-if="props.icon" :icon="props.icon" :size="NavItemIconSize[props.size]" /></slot>
    </span>
    <!-- `Slottable` marks the merge target; its label takes no wrapper, so the trailing part pushes itself. -->
    <Slottable v-if="props.asChild"><slot /></Slottable>
    <span v-else class="flex-1 truncate text-start"><slot /></span>
    <span v-if="$slots.trailing" :class="['shrink-0', props.asChild && 'ms-auto']"><slot name="trailing" /></span>
  </Primitive>
</template>

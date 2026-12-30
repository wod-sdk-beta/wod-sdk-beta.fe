<script lang="ts">
import { dataAttr, HtmlElement, resolveElement } from '../../../foundation/dom';
import { Icon, type IconAdapter } from '../../../foundation/icons';
import { FocusRing, useRootAttrs } from '../../../foundation/styles';
import { NavExtensions } from '../NavExtensions';
import type { NativeAnchorAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for one destination of the bottom navigation bar. */
export interface BottomNavMenuItemProps extends /* @vue-ignore */ NativeAnchorAttributes {
  /** Whether this is the current place, marked `aria-current="page"` and tinted. */
  readonly isActive?: boolean;

  /** Renders the slotted router link in place of an `<a>`. Default `false`. */
  readonly asChild?: boolean;

  /** The icon above the label, drawn at 20px. The `icon` slot is its rich override. */
  readonly icon?: IconAdapter;
}

/** @internal The glyph size of the `icon` prop (px). */
const IconSize = 20;
</script>

<script setup lang="ts">
import { computed, useTemplateRef, type ComponentPublicInstance } from 'vue';
import { Primitive, Slottable } from '../../../foundation/primitives';

/** Renders one bottom-bar destination: an icon over a short label, with an optional count badge. */
defineOptions({ name: 'BottomNavMenuItem', inheritAttrs: false });

defineSlots<{
  /** The short label, or the router link itself under `asChild`. */
  default(): unknown;

  /** The icon above the label, in place of the `icon` prop. */
  icon?(): unknown;

  /** The count or dot on the icon's corner. */
  badge?(): unknown;
}>();

const props = withDefaults(defineProps<BottomNavMenuItemProps>(), {
  isActive: undefined,
  asChild: false,
  icon: undefined,
});

const inner = useTemplateRef<ComponentPublicInstance>('inner');

/** `Primitive` renders the element itself, so its `$el` is the link. */
const el = computed(() => resolveElement(inner.value));

const { classes, rest } = useRootAttrs(() => [
  'group flex min-h-14 min-w-0 w-full flex-col items-center justify-center gap-0.5 overflow-hidden px-2 py-1.5',
  'truncate text-xs font-medium text-muted-foreground transition-colors hover:text-foreground active:text-foreground',
  FocusRing.Ring,
  'focus-visible:ring-inset data-[active]:text-primary-soft-foreground',
]);

const link = computed(() => NavExtensions.withSafeHref(rest.value));

defineExpose({ el });
</script>

<template>
  <li class="flex">
    <Primitive
      ref="inner"
      :as="HtmlElement.Anchor"
      :as-child="props.asChild"
      :aria-current="props.isActive ? 'page' : undefined"
      :data-active="dataAttr(props.isActive)"
      v-bind="link"
      :class="classes"
    >
      <!-- The badge stays audible: only the icon is hidden, so a count reads before the label. -->
      <span v-if="$slots.icon || props.icon || $slots.badge" class="relative inline-flex">
        <span v-if="$slots.icon || props.icon" class="inline-flex" aria-hidden="true">
          <slot name="icon"><Icon v-if="props.icon" :icon="props.icon" :size="IconSize" /></slot>
        </span>
        <span v-if="$slots.badge" :class="$slots.icon || props.icon ? 'absolute -end-2 -top-1.5' : 'inline-flex'">
          <slot name="badge" />
        </span>
      </span>
      <Slottable v-if="props.asChild"><slot /></Slottable>
      <span v-else class="max-w-full truncate"><slot /></span>
    </Primitive>
  </li>
</template>

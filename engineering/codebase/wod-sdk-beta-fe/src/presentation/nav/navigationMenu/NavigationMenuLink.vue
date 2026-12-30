<script lang="ts">
import type { NativeAnchorAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for a plain navigation link; it declares none, and anchor attributes reach the `<a>`. */
// eslint-disable-next-line @typescript-eslint/no-empty-object-type -- the public name of the attributes it takes.
export interface NavigationMenuLinkProps extends /* @vue-ignore */ NativeAnchorAttributes {}
</script>

<script setup lang="ts">
import { computed, shallowRef } from 'vue';
import { resolveElement } from '../../../foundation/dom';
import { useRovingFocusItem } from '../../../foundation/primitives';
import { useRootAttrs } from '../../../foundation/styles';
import { NavExtensions } from '../NavExtensions';
import { navigationMenuEntryVariants } from './NavigationMenu.variants';

/** Renders a plain link: in the strip it joins the roving tab stop, in a panel it has its own. */
defineOptions({ name: 'NavigationMenuLink', inheritAttrs: false });

defineProps<NavigationMenuLinkProps>();

/** The link content. */
defineSlots<{ default(): unknown }>();

const el = shallowRef<HTMLElement | null>(null);

// A reactive object: read its members, never destructure them.
const roving = useRovingFocusItem();

const { classes, rest } = useRootAttrs(() => navigationMenuEntryVariants({ kind: 'link' }));
const link = computed(() => NavExtensions.withSafeHref(rest.value));

/** Hands the link to the roving group and to `defineExpose`. */
function setRef(node: unknown): void {
  el.value = resolveElement(node);
  roving.ref(node);
}

function handleKeydown(event: KeyboardEvent): void {
  if (!event.defaultPrevented) roving.onKeydown(event);
}

defineExpose({ el });
</script>

<template>
  <a
    :tabindex="roving.tabindex"
    :data-roving-focus-item="true"
    v-bind="link"
    :ref="setRef"
    :class="classes"
    @focus="roving.onFocus"
    @keydown="handleKeydown"
  >
    <slot />
  </a>
</template>

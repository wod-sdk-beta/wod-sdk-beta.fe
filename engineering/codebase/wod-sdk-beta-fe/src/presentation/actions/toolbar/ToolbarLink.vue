<script lang="ts">
import type { AnchorHTMLAttributes } from 'vue';

/** Defines props for one toolbar link: the anchor's own attributes. */
export type ToolbarLinkProps = /* @vue-ignore */ Omit<AnchorHTMLAttributes, 'children'>;
</script>

<script setup lang="ts">
import { useRovingFocusItem } from '../../../foundation/primitives';
import { useRootAttrs } from '../../../foundation/styles';
import { ToolbarClass } from './Toolbar.variants';

/** Renders one anchor inside a toolbar, taking its turn in the group's roving tab stop. */
defineOptions({ name: 'ToolbarLink', inheritAttrs: false });

defineSlots<{
  /** The anchor's own label. */
  default(): unknown;
}>();

/* A reactive object, read through so `tabindex` tracks the group's tab stop. */
const roving = useRovingFocusItem();

const { classes: rootClass, rest: passthroughAttrs } = useRootAttrs(() => ToolbarClass.Link);

/** Moves through the toolbar, unless the caller's own keydown cancelled it. */
function handleKeydown(event: KeyboardEvent): void {
  if (event.defaultPrevented) return;
  roving.onKeydown(event);
}
</script>

<template>
  <a
    :ref="roving.ref"
    :tabindex="roving.tabindex"
    :data-roving-focus-item="roving['data-roving-focus-item']"
    :class="rootClass"
    v-bind="passthroughAttrs"
    @focus="roving.onFocus()"
    @keydown="handleKeydown"
  >
    <slot />
  </a>
</template>

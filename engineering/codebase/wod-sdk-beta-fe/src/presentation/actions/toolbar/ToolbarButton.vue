<script lang="ts">
import type { ButtonHTMLAttributes } from 'vue';
import { ButtonType } from '../../../foundation/dom';

/** Defines props for one toolbar button. */
export interface ToolbarButtonProps extends /* @vue-ignore */ Omit<ButtonHTMLAttributes, 'children'> {
  /** The as-child flag — renders as the single child via `Primitive`, dropping item chrome. */
  readonly asChild?: boolean;
}
</script>

<script setup lang="ts">
import { HtmlElement } from '../../../foundation/dom';
import { Primitive, useRovingFocusItem } from '../../../foundation/primitives';
import { useRootAttrs } from '../../../foundation/styles';
import { ToolbarClass } from './Toolbar.variants';

/** Renders one action button inside a toolbar, taking its turn in the group's roving tab stop. */
defineOptions({ name: 'ToolbarButton', inheritAttrs: false });

const props = withDefaults(defineProps<ToolbarButtonProps>(), { asChild: false });

defineSlots<{
  /** The button's label, or — under `asChild` — the single element that becomes the item. */
  default(): unknown;
}>();

/* A reactive object, read through so `tabindex` tracks the group's tab stop. */
const roving = useRovingFocusItem();

const { classes: rootClass, rest: passthroughAttrs } = useRootAttrs(() =>
  props.asChild ? undefined : ToolbarClass.Button,
);

/** Moves through the toolbar, unless the caller's own keydown cancelled it. */
function handleKeydown(event: KeyboardEvent): void {
  if (event.defaultPrevented) return;
  roving.onKeydown(event);
}
</script>

<template>
  <Primitive
    :ref="roving.ref"
    :as="HtmlElement.Button"
    :as-child="asChild"
    :type="asChild ? undefined : ButtonType.Button"
    :tabindex="roving.tabindex"
    :data-roving-focus-item="roving['data-roving-focus-item']"
    :class="rootClass"
    v-bind="passthroughAttrs"
    @focus="roving.onFocus()"
    @keydown="handleKeydown"
  >
    <slot />
  </Primitive>
</template>

<script lang="ts">
import type { NativeButtonAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for one trigger of a menu bar; it declares none. */
// eslint-disable-next-line @typescript-eslint/no-empty-object-type -- the public name of the attributes it takes.
export interface MenubarTriggerProps extends /* @vue-ignore */ NativeButtonAttributes {}
</script>

<script setup lang="ts">
import { onScopeDispose } from 'vue';
import { Key, KeyExtensions, openState, resolveElement } from '../../../foundation/dom';
import { useRovingFocusItem } from '../../../foundation/primitives';
import { useRootAttrs } from '../../../foundation/styles';
import { NavExtensions } from '../NavExtensions';
import { menubarTriggerVariants } from './Menubar.variants';
import { useMenubarContext, useMenubarMenuContext } from './MenubarContext';

/** Renders one `role="menuitem"` button in the bar, and anchors its menu. */
defineOptions({ name: 'MenubarTrigger', inheritAttrs: false });

defineProps<MenubarTriggerProps>();

/** The trigger label. */
defineSlots<{ default(): unknown }>();

const bar = useMenubarContext();
const menu = useMenubarMenuContext();
const { open: isOpen, triggerEl: el } = menu;

// A reactive object: read its members, never destructure them.
const item = useRovingFocusItem();

onScopeDispose(
  bar.registerTrigger({
    get id() {
      return menu.id;
    },
    el: () => el.value,
    isDisabled: () => NavExtensions.isDisabled(el.value),
  }),
);

/** Hands the button to the menu, which anchors to it, and to the roving group. */
function setRef(node: unknown): void {
  el.value = resolveElement(node);
  item.ref(node);
}

function handleClick(event: MouseEvent): void {
  if (event.defaultPrevented || NavExtensions.isDisabled(el.value)) return;
  menu.setOpen(!isOpen.value);
}

/** Switches the open menu to the trigger under the pointer. */
function handlePointerEnter(event: PointerEvent): void {
  if (bar.activeId.value === null || !NavExtensions.canHover(event) || NavExtensions.isDisabled(el.value)) return;
  menu.setOpen(true);
}

/** Opens on ArrowDown, Enter or Space; an inline arrow moves the open menu, or the tab stop of a closed bar. */
function handleKeydown(event: KeyboardEvent): void {
  if (KeyExtensions.isComposing(event) || event.defaultPrevented || NavExtensions.isDisabled(el.value)) return;
  if (event.key === Key.ArrowDown || KeyExtensions.isActivation(event)) {
    event.preventDefault();
    menu.setOpen(true);
    return;
  }
  if (bar.activeId.value === null || !bar.navigate(menu.id, event)) item.onKeydown(event);
}

const { classes, rest } = useRootAttrs(() => menubarTriggerVariants());

defineExpose({ el });
</script>

<template>
  <!-- The handlers come last, so the caller's own run first and `defaultPrevented` opts out. -->
  <button
    type="button"
    role="menuitem"
    aria-haspopup="menu"
    :aria-expanded="isOpen"
    :data-state="openState(isOpen)"
    :tabindex="item.tabindex"
    :data-roving-focus-item="true"
    v-bind="rest"
    :ref="setRef"
    :class="classes"
    @click="handleClick"
    @pointerenter="handlePointerEnter"
    @focus="item.onFocus"
    @keydown="handleKeydown"
  >
    <slot />
  </button>
</template>

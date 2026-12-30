<script lang="ts">
import type { MenuItemTone } from './Menu.variants';
import type { NativeButtonAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for the row that opens a submenu. */
export interface MenuSubTriggerProps extends /* @vue-ignore */ Omit<NativeButtonAttributes, 'disabled'> {
  /** The tone of the row. Default `neutral`. */
  readonly tone?: MenuItemTone;

  /** The disabled state — the submenu cannot open. */
  readonly isDisabled?: boolean;
}

/** @internal How long the mouse rests on the row before its submenu opens, in ms. */
const OpenDelayMs = 100;
</script>

<script setup lang="ts">
import { onScopeDispose, watch } from 'vue';
import { ChevronRight } from 'lucide-vue-next';
import { isRightToLeft, KeyExtensions, openState } from '../../../foundation/dom';
import { Icon } from '../../../foundation/icons';
import { menuSubIndicatorVariants } from './Menu.variants';
import { MenuSubOpenReason, useMenuSubContext } from './MenuContext';
import { MenuExtensions } from './MenuExtensions';
import { useMenuRow } from './UseMenuRow';

/** Renders the menu row that opens its `MenuSub`'s submenu beside it, with a trailing chevron. */
defineOptions({ name: 'MenuSubTrigger', inheritAttrs: false });

/** The row label. */
defineSlots<{ default(): unknown }>();

const props = withDefaults(defineProps<MenuSubTriggerProps>(), {
  tone: undefined,
  isDisabled: undefined,
});

const sub = useMenuSubContext();
const isOpen = sub.open;

const row = useMenuRow({
  id: sub.triggerId,
  submenuId: sub.id,
  tone: () => props.tone,
  isDisabled: () => props.isDisabled,
  activate: open,
});
const { el, classes, attributes } = row;
const handlers = { ...row.handlers, keydown, pointermove, pointerleave };

let openTimer: ReturnType<typeof setTimeout> | null = null;

/** Publishes the row as the submenu's anchor. */
watch(
  el,
  (node) => {
    sub.triggerEl.value = node;
  },
  { immediate: true, flush: 'post' },
);

/** Closes the submenu when its trigger becomes disabled. */
watch(
  () => props.isDisabled,
  (isDisabled) => {
    if (!isDisabled) return;
    clearOpenTimer();
    sub.setOpen(false);
  },
);

onScopeDispose(clearOpenTimer);

/** Cancels a pending hover open. */
function clearOpenTimer(): void {
  if (openTimer !== null) clearTimeout(openTimer);
  openTimer = null;
}

/** Opens the submenu; a key moves into one that is already open. */
function open(reason: MenuSubOpenReason): void {
  clearOpenTimer();
  if (!sub.open.value) sub.setOpen(true, reason);
  else if (reason === MenuSubOpenReason.Keyboard) {
    MenuExtensions.focusFirstRow(el.value?.ownerDocument.getElementById(sub.contentId) ?? null);
  }
}

/** Opens on the arrow that points at the submenu too. */
function keydown(event: KeyboardEvent): void {
  const isOpenKey = event.key === KeyExtensions.inlineKeys(isRightToLeft(el.value)).next;
  if (!isOpenKey || event.defaultPrevented || props.isDisabled) {
    row.handlers.keydown(event);
    return;
  }
  event.preventDefault();
  row.activate(MenuSubOpenReason.Keyboard);
}

/** Opens the submenu once a mouse pointer rests on the row. */
function pointermove(event: PointerEvent): void {
  row.handlers.pointermove(event);
  if (!MenuExtensions.isMousePointer(event) || props.isDisabled || sub.open.value || openTimer !== null) return;
  openTimer = setTimeout(() => row.activate(MenuSubOpenReason.Pointer), OpenDelayMs);
}

/** Keeps the row of an open submenu highlighted while the pointer travels to it. */
function pointerleave(event: PointerEvent): void {
  clearOpenTimer();
  if (!sub.open.value) row.handlers.pointerleave(event);
}

defineExpose({ el });
</script>

<template>
  <!-- The id is bound after the caller's attributes: the submenu surface is named by it. -->
  <button
    ref="el"
    type="button"
    role="menuitem"
    aria-haspopup="menu"
    :aria-expanded="isOpen"
    :aria-controls="isOpen ? sub.contentId : undefined"
    :disabled="props.isDisabled"
    :data-state="openState(isOpen)"
    v-bind="attributes"
    :id="sub.triggerId"
    :class="classes"
    v-on="handlers"
  >
    <slot />
    <Icon :icon="ChevronRight" :size="14" :class="menuSubIndicatorVariants()" />
  </button>
</template>

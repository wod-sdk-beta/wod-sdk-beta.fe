<script lang="ts">
import type { NativeButtonAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for the button that opens an item's panel; it declares none. */
// eslint-disable-next-line @typescript-eslint/no-empty-object-type -- the public name of the attributes it takes.
export interface NavigationMenuTriggerProps extends /* @vue-ignore */ NativeButtonAttributes {}

/** @internal Selects the controls of a panel that can take focus. */
const PanelControlSelector = 'a[href],button:not(:disabled),[tabindex="0"]';
</script>

<script setup lang="ts">
import { nextTick } from 'vue';
import { ChevronDown } from 'lucide-vue-next';
import { Key, KeyExtensions, openState, resolveElement } from '../../../foundation/dom';
import { Icon } from '../../../foundation/icons';
import { useRovingFocusItem } from '../../../foundation/primitives';
import { useRootAttrs } from '../../../foundation/styles';
import { NavExtensions } from '../NavExtensions';
import { navigationMenuEntryVariants, navigationMenuIndicatorVariants } from './NavigationMenu.variants';
import { useNavigationMenuContext, useNavigationMenuItemContext } from './NavigationMenuContext';

/** Renders the button that expands an item's panel, and anchors the panel's position. */
defineOptions({ name: 'NavigationMenuTrigger', inheritAttrs: false });

defineProps<NavigationMenuTriggerProps>();

/** The trigger label. */
defineSlots<{ default(): unknown }>();

const nav = useNavigationMenuContext();
const item = useNavigationMenuItemContext();
const { open: isOpen, triggerEl: el } = item;

// A reactive object: read its members, never destructure them.
const roving = useRovingFocusItem();

/* The pointer enters before it clicks, so the click that follows a hover switch must not close the panel. */
let wasOpenedByPointer = false;

const { classes, rest } = useRootAttrs(() => navigationMenuEntryVariants({ kind: 'trigger' }));

/** Hands the button to the item, which anchors its panel to it, and to the roving group. */
function setRef(node: unknown): void {
  el.value = resolveElement(node);
  roving.ref(node);
}

function handleClick(event: MouseEvent): void {
  if (event.defaultPrevented || NavExtensions.isDisabled(el.value)) return;
  if (!wasOpenedByPointer) nav.setActiveId(isOpen.value ? null : item.value);
  wasOpenedByPointer = false;
}

/** Switches an open panel to the item under the pointer. */
function handlePointerEnter(event: PointerEvent): void {
  if (nav.activeId.value === null || isOpen.value) return;
  if (!NavExtensions.canHover(event) || NavExtensions.isDisabled(el.value)) return;
  nav.setActiveId(item.value);
  wasOpenedByPointer = true;
}

function handlePointerLeave(): void {
  wasOpenedByPointer = false;
}

/** Opens the panel and moves into it on ArrowDown; the inline arrows walk the strip. */
function handleKeydown(event: KeyboardEvent): void {
  if (KeyExtensions.isComposing(event) || event.defaultPrevented || NavExtensions.isDisabled(el.value)) return;
  if (event.key !== Key.ArrowDown) {
    roving.onKeydown(event);
    return;
  }
  event.preventDefault();
  nav.setActiveId(item.value);
  void nextTick(focusPanel);
}

/** Focuses the first control of the panel, unless a controlled caller kept it closed. */
function focusPanel(): void {
  if (!isOpen.value || NavExtensions.isDisabled(el.value)) return;
  const panel = el.value?.ownerDocument.getElementById(item.contentId);
  panel?.querySelector<HTMLElement>(PanelControlSelector)?.focus();
}

defineExpose({ el });
</script>

<template>
  <!-- The handlers come last, so the caller's own run first and `defaultPrevented` opts out. -->
  <button
    :id="item.triggerId"
    type="button"
    :aria-expanded="isOpen"
    :aria-controls="isOpen ? item.contentId : undefined"
    :data-state="openState(isOpen)"
    :tabindex="roving.tabindex"
    :data-roving-focus-item="true"
    v-bind="rest"
    :ref="setRef"
    :class="classes"
    @click="handleClick"
    @pointerenter="handlePointerEnter"
    @pointerleave="handlePointerLeave"
    @focus="roving.onFocus"
    @keydown="handleKeydown"
  >
    <slot />
    <Icon :icon="ChevronDown" :size="16" :class="navigationMenuIndicatorVariants({ isOpen })" />
  </button>
</template>

<script lang="ts">
/** Defines props for the root of a gesture-opened menu; it declares none and owns its open state. */
export type ContextMenuProps = Record<string, never>;

/** @internal Creates a zero-size element at a viewport point, for the menu to anchor to. */
function createPointAnchor(document: Document, x: number, y: number): HTMLElement {
  const el = document.createElement('div');
  el.style.cssText = `position: fixed; left: ${x}px; top: ${y}px; width: 0; height: 0; pointer-events: none`;
  return document.body.appendChild(el);
}
</script>

<script setup lang="ts">
import { onScopeDispose, provide, shallowRef } from 'vue';
import { contextMenuContextKey } from './ContextMenuContext';

/** Renders only its slot, owning the open state and anchor point of the ContextMenu tree below. */
defineOptions({ name: 'ContextMenu', inheritAttrs: false });

/** One `ContextMenuTrigger` and one `ContextMenuContent`. */
defineSlots<{ default(): unknown }>();

const open = shallowRef(false);
const anchor = shallowRef<HTMLElement | null>(null);

/** Replaces the point anchor, taking the old one out of the document. */
function setAnchor(next: HTMLElement | null): void {
  anchor.value?.remove();
  anchor.value = next;
}

function openAt(document: Document, x: number, y: number): void {
  setAnchor(createPointAnchor(document, x, y));
  open.value = true;
}

function close(): void {
  open.value = false;
  setAnchor(null);
}

onScopeDispose(() => setAnchor(null));

provide(contextMenuContextKey, { open, openAt, close, anchor, restoreFocus: { current: null } });
</script>

<template>
  <slot />
</template>

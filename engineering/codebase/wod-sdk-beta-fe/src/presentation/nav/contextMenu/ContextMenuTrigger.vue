<script lang="ts">
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for the region a context menu opens over. */
export interface ContextMenuTriggerProps extends /* @vue-ignore */ NativeElementAttributes {
  /** Merge onto the single slot child instead of rendering a `<div>`. Default `false`. */
  readonly asChild?: boolean;

  /** The disabled state — blocks the right-click, the keyboard and the long-press open. */
  readonly isDisabled?: boolean;
}

/** @internal How long a touch is held before the menu opens, in ms. */
const LongPressMs = 600;

/** @internal How far a held touch may drift before it is a scroll, in px. */
const MoveTolerancePx = 8;

/** @internal `MouseEvent.button` of a right-click. */
const SecondaryButton = 2;
</script>

<script setup lang="ts">
import { computed, useTemplateRef, type ComponentPublicInstance } from 'vue';
import { isRightToLeft, Key, KeyExtensions, PointerKind, resolveElement } from '../../../foundation/dom';
import { useLongPress } from '../../../foundation/gestures';
import { Primitive } from '../../../foundation/primitives';
import { useContextMenuContext } from './ContextMenuContext';

/** Renders the region a right-click, the context-menu key or a touch long-press opens the menu over. */
defineOptions({ name: 'ContextMenuTrigger', inheritAttrs: false });

/** The region's content. */
defineSlots<{ default(): unknown }>();

const props = withDefaults(defineProps<ContextMenuTriggerProps>(), { asChild: false, isDisabled: false });

const context = useContextMenuContext();
const isOpen = context.open;
const inner = useTemplateRef<ComponentPublicInstance>('inner');
const el = computed(() => resolveElement(inner.value));

/** Whether the pointer press behind the coming `contextmenu` event already recorded the focus to restore. */
let isFocusRecorded = false;

useLongPress(
  el,
  ({ x, y, event }) => {
    // The browser may have opened the menu from this same press already.
    if (!event.defaultPrevented && !isOpen.value) openAt(x, y);
  },
  () => ({
    delayMs: LongPressMs,
    moveTolerance: MoveTolerancePx,
    isEnabled: !props.isDisabled,
    pointerTypes: [PointerKind.Touch],
  }),
);

function openAt(x: number, y: number): void {
  if (el.value) context.openAt(el.value.ownerDocument, x, y);
}

/** Records the element that holds focus before the gesture moves it, or the region itself. */
function recordFocus(): void {
  if (isOpen.value) return;
  const document = el.value?.ownerDocument;
  const active = document?.activeElement;
  context.restoreFocus.current =
    active && active !== document?.body && 'focus' in active ? (active as HTMLElement) : el.value;
}

function handlePointerDown(event: PointerEvent): void {
  if (event.defaultPrevented || props.isDisabled) return;
  isFocusRecorded = event.button === SecondaryButton || event.pointerType === PointerKind.Touch;
  if (isFocusRecorded) recordFocus();
}

function handleContextMenu(event: MouseEvent): void {
  if (event.defaultPrevented || props.isDisabled) return;
  event.preventDefault();
  if (!isFocusRecorded) recordFocus();
  isFocusRecorded = false;
  openAt(event.clientX, event.clientY);
}

/** Opens at the region's lower start corner from the context-menu key or Shift+F10. */
function handleKeydown(event: KeyboardEvent): void {
  if (event.defaultPrevented || KeyExtensions.isComposing(event) || props.isDisabled) return;
  if (event.key !== Key.ContextMenu && !(event.shiftKey && event.key === Key.F10)) return;
  event.preventDefault();
  recordFocus();
  const box = el.value?.getBoundingClientRect();
  if (box) openAt(isRightToLeft(el.value) ? box.right : box.left, box.bottom);
}

defineExpose({ el });
</script>

<template>
  <Primitive
    ref="inner"
    as="div"
    :as-child="props.asChild"
    :tabindex="props.isDisabled ? -1 : 0"
    aria-haspopup="menu"
    :aria-expanded="isOpen"
    :aria-disabled="props.isDisabled || undefined"
    v-bind="$attrs"
    @contextmenu="handleContextMenu"
    @pointerdown="handlePointerDown"
    @keydown="handleKeydown"
  >
    <slot />
  </Primitive>
</template>

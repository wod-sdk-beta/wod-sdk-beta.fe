<script lang="ts">
import type { NativeButtonAttributes } from '../NativeElementAttributes';

/** Defines no props of its own; every attribute goes to the button. */
// eslint-disable-next-line @typescript-eslint/no-empty-object-type -- an exported name, for the day it takes a prop
export interface SortableGroupHandleProps extends /* @vue-ignore */ NativeButtonAttributes {}
</script>

<script setup lang="ts">
import { useTemplateRef } from 'vue';
import { ButtonType, Key, KeyExtensions } from '../../../foundation/dom';
import { useLocale } from '../../../foundation/i18n';
import { useRootAttrs } from '../../../foundation/styles';
import { useSortableItem, useSortableRoot } from './SortableGroupContext';

/** Renders the handle of a sortable item: it starts the drag, and Arrow Up or Down moves the item one place. */
defineOptions({ name: 'SortableGroupHandle', inheritAttrs: false });

defineProps<SortableGroupHandleProps>();

defineSlots<{
  /** The handle's glyph. */
  default(): unknown;
}>();

const locale = useLocale();
const root = useSortableRoot();
const item = useSortableItem();
const el = useTemplateRef<HTMLButtonElement>('el');
const { classes, rest } = useRootAttrs(
  () =>
    'inline-flex cursor-grab touch-none items-center justify-center text-subtle-foreground transition-colors hover:text-muted-foreground active:text-muted-foreground active:cursor-grabbing disabled:cursor-not-allowed disabled:opacity-50',
);

/* Runs after the caller's own `keydown`, which can keep a key with `preventDefault()`. */
function onKeyDown(event: KeyboardEvent): void {
  if (event.defaultPrevented || KeyExtensions.isComposing(event)) return;
  if (event.key !== Key.ArrowUp && event.key !== Key.ArrowDown) return;
  event.preventDefault();
  root.move(item.index, item.index + (event.key === Key.ArrowUp ? -1 : 1));
}

/** The rendered button. */
defineExpose({ el });
</script>

<template>
  <button
    ref="el"
    :type="ButtonType.Button"
    :disabled="root.isLocked"
    :aria-label="locale.t('SortableGroupHandle.dragToReorder', undefined, 'Drag to reorder')"
    :aria-roledescription="locale.t('SortableGroupHandle.role', undefined, 'sortable item handle')"
    v-bind="rest"
    :class="classes"
    @pointerdown="item.arm"
    @pointerup="item.disarm"
    @blur="item.disarm"
    @keydown="onKeyDown"
  >
    <slot />
  </button>
</template>

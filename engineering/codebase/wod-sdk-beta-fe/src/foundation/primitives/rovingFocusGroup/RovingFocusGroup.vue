<script lang="ts">
import type { HTMLAttributes } from 'vue';
import { Axis } from '../../styles/enums/Axis';

/** Defines the props of `RovingFocusGroup`. */
export interface RovingFocusGroupProps extends /* @vue-ignore */ HTMLAttributes {
  readonly orientation?: Axis;
  readonly canLoop?: boolean;
}
</script>

<script setup lang="ts">
import { DomOrderExtensions, Key } from '../../dom';
import { isComposing } from '../../dom/KeyExtensions';
import { provide, shallowRef, useTemplateRef, watch } from 'vue';
import { Direction, useDirection } from '../directionProvider';
import {
  RovingFocusKey,
  findEnabled,
  findNearestEnabled,
  isEntryDisabled,
  isNodeDisabled,
  type ItemEntry,
  type RovingFocusContextValue,
} from './RovingFocusContext';

/** A `role="group"` giving its items arrow, Home and End navigation that skips disabled ones. */
defineOptions({ name: 'RovingFocusGroup' });

const props = withDefaults(defineProps<RovingFocusGroupProps>(), {
  orientation: Axis.Horizontal,
  canLoop: true,
});

defineSlots<{
  /** The focusable children that register as arrow-key stops. */
  default(): unknown;
}>();

// Typed `HTMLElement`, since `ShallowRef` is invariant and the context takes that type.
const groupEl = useTemplateRef<HTMLElement>('groupEl');
/** Plain array, not reactive — the ordering is read imperatively, exactly as React's `useRef` list was. */
const items: Array<ItemEntry> = [];
const focusedId = shallowRef<string | null>(null);
const interacted = shallowRef(false);
const direction = useDirection();

function setFocusedId(id: string): void {
  focusedId.value = id;
}

function register(id: string, node: HTMLElement | null): void {
  const existing = items.find((item) => item.id === id);
  if (existing) existing.node = node;
  else {
    const entry: ItemEntry = { id, node };
    // Inserted in DOM order, so late items navigate in visual order.
    const index = node
      ? items.findIndex(
          (item) =>
            item.node !== null && (node.compareDocumentPosition(item.node) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0,
        )
      : -1;
    if (index === -1) items.push(entry);
    else items.splice(index, 0, entry);
  }
  // A disabled item never takes the tab stop, or the group could not be tabbed to.
  if (!isNodeDisabled(node)) focusedId.value = focusedId.value ?? id;
}

function unregister(id: string): void {
  const idx = items.findIndex((item) => item.id === id);
  if (idx >= 0) items.splice(idx, 1);
  // When the tab stop unmounts, the next enabled item takes it.
  if (focusedId.value === id) {
    const next = findEnabled(items, idx, 1, true);
    focusedId.value = next ? next.id : null;
  }
}

// Reset when focus leaves, so later tab-stop updates never steal focus back.
watch(
  groupEl,
  (node, _previous, onCleanup) => {
    if (!node) return;
    const onFocusOut = (event: FocusEvent) => {
      const next = event.relatedTarget as Node | null;
      if (!next || !node.contains(next)) interacted.value = false;
    };
    node.addEventListener('focusout', onFocusOut);
    onCleanup(() => node.removeEventListener('focusout', onFocusOut));
  },
  { immediate: true },
);

function onItemKeydown(event: KeyboardEvent, id: string): void {
  if (event.defaultPrevented || isComposing(event)) return;
  // Alt and an arrow go back a page, Ctrl or Command and an arrow move a window or a caret: the browser's keys.
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  // Keyed children may move without remounting. Resolve visual order when navigating.
  const ordered = DomOrderExtensions.inDocumentOrder(items, (item) => item.node);
  const idx = ordered.findIndex((item) => item.id === id);
  if (idx === -1) return;
  const isVert = props.orientation === Axis.Vertical || props.orientation === Axis.Both;
  const isHoriz = props.orientation === Axis.Horizontal || props.orientation === Axis.Both;
  // Horizontal arrows mirror in RTL.
  const nextHorizKey = direction.value === Direction.Rtl ? Key.ArrowLeft : Key.ArrowRight;
  const prevHorizKey = direction.value === Direction.Rtl ? Key.ArrowRight : Key.ArrowLeft;
  // Disabled items are skipped, wrapping when `canLoop`; Home and End take the first and last enabled.
  let next: ItemEntry | undefined;
  if ((event.key === nextHorizKey && isHoriz) || (event.key === Key.ArrowDown && isVert)) {
    next = findEnabled(ordered, idx + 1, 1, props.canLoop);
  } else if ((event.key === prevHorizKey && isHoriz) || (event.key === Key.ArrowUp && isVert)) {
    next = findEnabled(ordered, idx - 1, -1, props.canLoop);
  } else if (event.key === Key.Home) {
    next = findEnabled(ordered, 0, 1, false);
  } else if (event.key === Key.End) {
    next = findEnabled(ordered, ordered.length - 1, -1, false);
  } else {
    return;
  }
  event.preventDefault();
  interacted.value = true;
  if (next) focusedId.value = next.id;
}

// Items call this on mount and when their disabled attributes change.
function ensureEnabledStop(id: string): void {
  const caller = items.find((item) => item.id === id);
  if (!caller) return;
  const current = focusedId.value;
  // With no stop held, the first enabled caller claims it.
  if (current === null) {
    focusedId.value = isEntryDisabled(caller) ? null : id;
    return;
  }
  // The held stop turned disabled — hand it to the nearest enabled item.
  const heldIdx = items.findIndex((item) => item.id === current);
  const held = heldIdx === -1 ? undefined : items[heldIdx];
  if (held && isEntryDisabled(held)) {
    const next = findNearestEnabled(items, heldIdx);
    focusedId.value = next ? next.id : null;
  }
}

const context: RovingFocusContextValue = {
  register,
  unregister,
  focusedId,
  setFocusedId,
  onItemKeydown,
  ensureEnabledStop,
  interacted,
  groupEl,
};

provide(RovingFocusKey, context);

defineExpose({ el: groupEl });
</script>

<template>
  <div ref="groupEl" role="group"><slot /></div>
</template>

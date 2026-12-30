<script lang="ts">
/** Defines props for the focusable row shared by a branch and a leaf. */
export interface TreeViewerNodeRowProps {
  /** The 1-based nesting depth. */
  readonly level: number;

  /** Whether the row is the selected leaf. */
  readonly isSelected: boolean;

  /** Whether the branch is expanded; unset on a leaf. */
  readonly isExpanded?: boolean;

  /** Whether the row owns a child group. */
  readonly hasChildren: boolean;

  /** Whether the row is disabled. */
  readonly isDisabled: boolean;
}

/** @internal The indent of one nesting level (px). */
const LevelIndent = 16;

/** Focuses the first enabled child row of an expanded branch. */
function focusFirstChildRow(row: HTMLElement): void {
  row
    .closest('li')
    ?.querySelector<HTMLElement>('[role="group"] [role="treeitem"]:not([aria-disabled="true"])')
    ?.focus();
}

/** Returns the row of the branch that owns this row; a root row has none. */
function findParentRow(row: HTMLElement): HTMLElement | null {
  return row.closest('[role="group"]')?.closest('li')?.querySelector<HTMLElement>(':scope > [role="treeitem"]') ?? null;
}
</script>

<script setup lang="ts">
import { computed } from 'vue';
import { ChevronRight } from 'lucide-vue-next';
import { dataAttr, isRightToLeft, KeyExtensions } from '../../../foundation/dom';
import { useRovingFocusItem } from '../../../foundation/primitives';
import { cn, FocusRing } from '../../../foundation/styles';

/** Renders one tree row: chevron, label and the `treeitem` state of a branch or a leaf. */
defineOptions({ name: 'TreeViewerNodeRow' });

defineSlots<{
  /** The row label. */
  default(): unknown;
}>();

const props = withDefaults(defineProps<TreeViewerNodeRowProps>(), {
  // `undefined` is meaningful: a leaf renders no `aria-expanded`.
  isExpanded: undefined,
});

const emit = defineEmits<{
  /** Fires when the row is activated by click, Enter, Space or an arrow: toggles a branch or selects a leaf. */
  activate: [];
}>();

// The selected leaf is the tree's Tab stop. Bound with `v-bind`, never destructured, so `tabindex` stays live.
const item = useRovingFocusItem({ isActive: () => props.isSelected });

const rowStyle = computed(() => ({ paddingInlineStart: `${(props.level - 1) * LevelIndent}px` }));

const classes = computed(() =>
  cn(
    'flex cursor-pointer items-center gap-1 rounded-sm px-2 py-1 transition-colors hover:bg-muted active:bg-muted',
    FocusRing.Ring,
    props.isSelected && 'bg-primary-soft text-primary-soft-foreground',
    props.isDisabled && 'pointer-events-none opacity-50',
  ),
);

const chevronClasses = computed(() =>
  cn(
    'h-4 w-4 shrink-0 text-muted-foreground transition-transform rtl:-scale-x-100',
    props.isExpanded && 'rotate-90 rtl:scale-x-100',
  ),
);

/** Handles the keys the roving group leaves alone, pressed on the row itself and not on a control inside it. */
function onKeydown(event: KeyboardEvent): void {
  if (event.defaultPrevented || props.isDisabled || event.target !== event.currentTarget) return;
  const row = event.currentTarget as HTMLElement;
  if (KeyExtensions.isActivation(event)) {
    event.preventDefault();
    emit('activate');
    return;
  }
  const { next, previous } = KeyExtensions.inlineKeys(isRightToLeft(row));
  if (event.key === next && props.hasChildren) {
    event.preventDefault();
    if (props.isExpanded) focusFirstChildRow(row);
    else emit('activate');
    return;
  }
  if (event.key !== previous) return;
  if (props.hasChildren && props.isExpanded) {
    event.preventDefault();
    emit('activate');
    return;
  }
  // A leaf or a collapsed branch climbs to its parent branch.
  const parentRow = findParentRow(row);
  if (!parentRow) return;
  event.preventDefault();
  parentRow.focus();
}

function onClick(): void {
  if (!props.isDisabled) emit('activate');
}
</script>

<template>
  <div
    role="treeitem"
    :aria-level="level"
    :aria-selected="isSelected || undefined"
    :aria-expanded="hasChildren ? isExpanded : undefined"
    :aria-disabled="isDisabled || undefined"
    :data-selected="dataAttr(isSelected)"
    :data-disabled="dataAttr(isDisabled)"
    :style="rowStyle"
    :class="classes"
    v-bind="item"
    @keydown="onKeydown"
    @click="onClick"
  >
    <ChevronRight v-if="hasChildren" :class="chevronClasses" />
    <span v-else class="w-4 shrink-0" />
    <span class="flex-1 truncate"><slot /></span>
  </div>
</template>

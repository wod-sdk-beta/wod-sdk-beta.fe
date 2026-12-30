<script lang="ts">
/** Defines props for the tree view of a `JsonEditor`. */
export interface JsonEditorTreeViewProps {
  /** The document. */
  readonly value: unknown;
}
</script>

<script setup lang="ts">
import { onUpdated, provide, ref, useTemplateRef } from 'vue';
import { AttributeValue, AriaAttribute, Key, KeyExtensions } from '../../../foundation/dom';
import { JsonTreeKey, useJsonEditorContext } from './JsonEditorContext';
import { JsonEditorExtensions } from './JsonEditorExtensions';
import JsonEditorTreeNode from './JsonEditorTreeNode.vue';

/** Renders the document as a tree with one tab stop, which carries the editor's id and name. */
defineOptions({ name: 'JsonEditorTreeView' });

const props = defineProps<JsonEditorTreeViewProps>();

const { control } = useJsonEditorContext();
/* Source reads left to right on every page (`dir="ltr"`), so the arrows never mirror. */
const el = useTemplateRef<HTMLUListElement>('el');

const rootRow = JsonEditorExtensions.rowIdOf([]);
const activeRow = ref(rootRow);

provide(JsonTreeKey, {
  get activeRow() {
    return activeRow.value;
  },
  setActiveRow: (id) => {
    activeRow.value = id;
  },
});

/* Another document may lack the row with the tab stop, and Tab would then pass the whole tree by. */
onUpdated(() => {
  if (!el.value?.querySelector('[role=treeitem][tabindex="0"]')) activeRow.value = rootRow;
});

/** Returns the row a key leads to, or `undefined` for a key the tree leaves alone. */
function targetOf(key: string, row: HTMLElement, rows: ReadonlyArray<HTMLElement>): HTMLElement | null | undefined {
  const index = rows.indexOf(row);
  switch (key) {
    case Key.ArrowDown:
      return rows[index + 1];
    case Key.ArrowUp:
      return rows[index - 1];
    case Key.Home:
      return rows[0];
    case Key.End:
      return rows.at(-1);
    case Key.ArrowRight:
      return row.getAttribute(AriaAttribute.Expanded) === AttributeValue.True ? rows[index + 1] : undefined;
    case Key.ArrowLeft:
      return row.closest('[role=group]')?.closest('li')?.querySelector<HTMLElement>(':scope > [role=treeitem]');
    default:
      return undefined;
  }
}

/* Runs after the row's own keys: one that opened, closed or edited its value has prevented the default. */
function onKeydown(event: KeyboardEvent): void {
  if (event.defaultPrevented || KeyExtensions.isComposing(event)) return;
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  const origin = event.target as HTMLElement;
  const row = origin.closest<HTMLElement>('[role=treeitem]');
  if (!row || !el.value || origin.matches('input, textarea')) return;

  const target = targetOf(event.key, row, [...el.value.querySelectorAll<HTMLElement>('[role=treeitem]')]);
  if (!target) return;
  event.preventDefault();
  target.focus();
}
</script>

<template>
  <ul
    ref="el"
    dir="ltr"
    :id="control.id"
    role="tree"
    :aria-label="control.ariaLabel"
    :aria-labelledby="control.labelledBy"
    :aria-describedby="control.describedBy"
    :aria-invalid="control.isInvalid || undefined"
    :aria-disabled="control.isDisabled || undefined"
    class="font-mono text-sm"
    @keydown="onKeydown"
  >
    <JsonEditorTreeNode :key-name="null" :value="props.value" :path="[]" :depth="0" />
  </ul>
</template>

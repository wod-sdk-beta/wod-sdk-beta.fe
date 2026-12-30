<script lang="ts">
import type { JsonPath } from './JsonEditorExtensions';

/** Defines props for one row of the tree view. */
export interface JsonEditorTreeNodeProps {
  /** The key the node sits under; `null` at the root. */
  readonly keyName: string | number | null;

  /** The node's value. */
  readonly value: unknown;

  /** The node's address in the document. */
  readonly path: JsonPath;

  /** The nesting depth: it indents the row, and the first two levels start open. */
  readonly depth: number;
}

/** The depth from which a node starts closed. */
const ClosedFromDepth = 2;

/** The indent of one level, in px. */
const DepthIndent = 16;

/** A line break of any system. */
const LineBreakRegex = /[\r\n]/;

/** Contains the look of the box a value is edited in. */
const EditorClass = 'rounded-sm bg-background px-1 text-sm font-mono outline-hidden ring-2 ring-ring';
</script>

<script setup lang="ts">
import { computed, nextTick, ref, useTemplateRef } from 'vue';
import { ChevronRight, Copy } from 'lucide-vue-next';
import { ButtonType, Key, KeyExtensions } from '../../../foundation/dom';
import { useLocale } from '../../../foundation/i18n';
import { Icon } from '../../../foundation/icons';
import { cn, FocusRing } from '../../../foundation/styles';
import { JsonRowButtonClass, jsonLeafVariants } from './JsonEditor.variants';
import { useJsonEditorContext, useJsonTreeContext } from './JsonEditorContext';
import { JsonEditorExtensions, JsonValueType } from './JsonEditorExtensions';

/** Renders one node of the tree: a collapsible object or array, or a value edited in place, with a copy-path button. */
defineOptions({ name: 'JsonEditorTreeNode' });

const props = defineProps<JsonEditorTreeNodeProps>();

const locale = useLocale();
const { control, updateAt } = useJsonEditorContext();
/* `tree` is a live-getter object: read fields off it, never destructure. */
const tree = useJsonTreeContext();
const row = useTemplateRef<HTMLDivElement>('row');
const editor = useTemplateRef<HTMLInputElement | HTMLTextAreaElement>('editor');

const isOpen = ref(props.depth < ClosedFromDepth);
const isEditing = ref(false);
const draft = ref('');

const type = computed(() => JsonEditorExtensions.typeOf(props.value));
const isBranch = computed(() => type.value === JsonValueType.Object || type.value === JsonValueType.Array);
const entries = computed(() => JsonEditorExtensions.entriesOf(props.value));

const rowId = computed(() => JsonEditorExtensions.rowIdOf(props.path));
/** Whether this row holds the tree's one tab stop; its copy button is then the next one. */
const isTabStop = computed(() => tree.activeRow === rowId.value);

const keyLabel = computed(() => (typeof props.keyName === 'string' ? `"${props.keyName}"` : props.keyName));
const summary = computed(() => `${type.value === JsonValueType.Array ? 'Array' : 'Object'}(${entries.value.length})`);
const leafLabel = computed(() =>
  type.value === JsonValueType.String ? `"${String(props.value)}"` : String(props.value),
);
/** The row's accessible name, without the words of the buttons in it. */
const rowLabel = computed(() => {
  const text = isBranch.value ? summary.value : leafLabel.value;
  return props.keyName === null ? text : `${keyLabel.value}: ${text}`;
});
const copyLabel = computed(() => {
  const path = JsonEditorExtensions.pathToString(props.path) || locale.t('JsonEditorTreeNode.root', undefined, 'root');
  return locale.t('JsonEditorTreeNode.copyPath', { path }, 'Copy path {path}');
});

/** Whether the value under edit has line breaks, which an `<input>` would drop. */
const isMultiline = computed(() => type.value === JsonValueType.String && LineBreakRegex.test(String(props.value)));
const editorAttrs = computed(() => ({
  'aria-label': locale.t('JsonEditorTreeNode.editValue', undefined, 'Edit value'),
  'aria-invalid': control.isInvalid || undefined,
  'aria-describedby': control.describedBy,
  readonly: control.isInactive,
}));

/** Opens or closes an object or array. */
function toggle(): void {
  isOpen.value = !isOpen.value;
  // The row with the tab stop may be inside, and Safari gives a pressed button no focus.
  tree.setActiveRow(rowId.value);
}

/** Opens the editor of a value in place, with the keyboard in it. */
async function startEdit(): Promise<void> {
  if (control.isInactive || isBranch.value) return;
  draft.value = String(props.value);
  isEditing.value = true;
  await nextTick();
  editor.value?.focus();
}

/** Closes the editor; a key press gives the keyboard back to the row. */
async function stopEdit(isKeyboard: boolean): Promise<void> {
  isEditing.value = false;
  if (!isKeyboard) return;
  await nextTick();
  row.value?.focus();
}

/** Writes the typed value if it is a new one of the same kind. */
function commitEdit(isKeyboard: boolean): void {
  // Removing the focused editor blurs it, so a finished or dropped edit lands here a second time.
  if (!isEditing.value) return;
  void stopEdit(isKeyboard);
  const next = JsonEditorExtensions.parseLeaf(draft.value, props.value);
  if (next !== undefined && !Object.is(next, props.value)) updateAt(props.path, next);
}

/* A handled key is prevented, so Escape drops the edit and leaves the dialog around the editor open. */
function onEditorKeydown(event: KeyboardEvent): void {
  if (KeyExtensions.isComposing(event)) return;
  if (event.key !== Key.Enter && event.key !== Key.Escape) return;
  if (event.key === Key.Enter && event.shiftKey && isMultiline.value) return;
  event.preventDefault();
  if (event.key === Key.Enter) commitEdit(true);
  else void stopEdit(true);
}

/** Acts on a key of the row itself, and reports whether it was one; the tree moves between the rows. */
function press(event: KeyboardEvent): boolean {
  const isActivation = KeyExtensions.isActivation(event);
  if (isBranch.value) {
    // The same key opens the row and, once it is open, leads on: the tree takes the second press.
    if (!isActivation && event.key !== (isOpen.value ? Key.ArrowLeft : Key.ArrowRight)) return false;
    toggle();
    return true;
  }
  if (control.isInactive || (!isActivation && event.key !== Key.F2)) return false;
  void startEdit();
  return true;
}

function onRowKeydown(event: KeyboardEvent): void {
  if (event.defaultPrevented || event.target !== event.currentTarget) return;
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  if (press(event)) event.preventDefault();
}

/** Copies the node's address; a browser that refuses leaves the clipboard as it was. */
function copyPath(): void {
  navigator.clipboard?.writeText(JsonEditorExtensions.pathToString(props.path)).catch(() => {});
}
</script>

<template>
  <li role="none" class="px-1">
    <div
      ref="row"
      role="treeitem"
      :aria-level="props.depth + 1"
      :aria-expanded="isBranch ? isOpen : undefined"
      :aria-label="rowLabel"
      :tabindex="isTabStop ? 0 : -1"
      :class="['group flex items-start gap-1 rounded-sm py-0.5', FocusRing.Flush]"
      :style="{ paddingInlineStart: `${props.depth * DepthIndent}px` }"
      @focusin="tree.setActiveRow(rowId)"
      @keydown="onRowKeydown"
    >
      <button
        v-if="isBranch"
        :type="ButtonType.Button"
        :aria-label="
          isOpen
            ? locale.t('JsonEditorTreeNode.collapse', undefined, 'Collapse')
            : locale.t('JsonEditorTreeNode.expand', undefined, 'Expand')
        "
        tabindex="-1"
        :class="JsonRowButtonClass"
        @click="toggle"
      >
        <Icon :icon="ChevronRight" :size="12" :class="cn('transition-transform', isOpen && 'rotate-90')" />
      </button>
      <span v-else class="inline-block h-5 w-5" />
      <span v-if="props.keyName !== null" class="text-foreground">
        {{ keyLabel }}<span class="text-muted-foreground">: </span>
      </span>
      <span v-if="isBranch" class="text-muted-foreground">{{ summary }}</span>
      <textarea
        v-else-if="isEditing && isMultiline"
        ref="editor"
        v-model="draft"
        v-bind="editorAttrs"
        :class="['field-sizing-content flex-1 resize-none', EditorClass]"
        @keydown="onEditorKeydown"
        @blur="commitEdit(false)"
      />
      <input
        v-else-if="isEditing"
        ref="editor"
        v-model="draft"
        v-bind="editorAttrs"
        :class="['h-5', EditorClass]"
        @keydown="onEditorKeydown"
        @blur="commitEdit(false)"
      />
      <button
        v-else
        :type="ButtonType.Button"
        tabindex="-1"
        :disabled="control.isDisabled"
        :class="jsonLeafVariants({ type, isInactive: control.isInactive })"
        @click="startEdit"
      >
        {{ leafLabel }}
      </button>
      <button
        :type="ButtonType.Button"
        :aria-label="copyLabel"
        :tabindex="isTabStop ? 0 : -1"
        :class="
          cn(
            JsonRowButtonClass,
            'ms-auto rounded opacity-0 transition-opacity hover:bg-muted active:bg-muted',
            'group-hover:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-100',
          )
        "
        @click="copyPath"
      >
        <Icon :icon="Copy" :size="11" />
      </button>
    </div>
    <ul v-if="isBranch && isOpen" role="group">
      <JsonEditorTreeNode
        v-for="[key, child] in entries"
        :key="String(key)"
        :key-name="key"
        :value="child"
        :path="[...props.path, key]"
        :depth="props.depth + 1"
      />
    </ul>
  </li>
</template>

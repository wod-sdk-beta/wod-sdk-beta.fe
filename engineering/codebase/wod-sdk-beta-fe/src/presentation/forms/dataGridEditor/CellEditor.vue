<script lang="ts">
import { DataGridEditorCellType, DataGridEditorMove, type DataGridEditorOption } from './DataGridEditorTypes';

/** Defines props for the editor of one grid cell. */
export interface CellEditorProps {
  /** The text under edit. */
  readonly modelValue: string;

  /** The accessible name: the column's heading. */
  readonly label: string;

  /** The kind of value, which picks the control. Default `text`. */
  readonly type?: DataGridEditorCellType;

  /** The choices of a `select` cell. */
  readonly options?: ReadonlyArray<DataGridEditorOption>;
}
</script>

<script setup lang="ts">
import { computed, onMounted, useTemplateRef } from 'vue';
import { Key, KeyExtensions } from '../../../foundation/dom';
import { useLocale } from '../../../foundation/i18n';
import { CellEditorClass } from './DataGridEditor.variants';

/** Renders the control that edits the active cell of a `DataGridEditor`, focused as it opens. */
defineOptions({ name: 'CellEditor' });

const props = withDefaults(defineProps<CellEditorProps>(), { type: DataGridEditorCellType.Text, options: undefined });

const emit = defineEmits<{
  /** Fires when the reader types or picks a value, with the text. */
  'update:modelValue': [value: string];
  /** Fires when the edit is done, with where the cursor goes and the fresh text. */
  commit: [move?: DataGridEditorMove, text?: string];
  /** Fires when the reader drops the edit. */
  cancel: [];
}>();

const locale = useLocale();
const el = useTemplateRef<HTMLInputElement | HTMLSelectElement>('el');

/** The choices of a list cell, or `null` for one that is typed. */
const choices = computed<ReadonlyArray<DataGridEditorOption> | null>(() => {
  if (props.type === DataGridEditorCellType.Boolean) {
    return [
      { value: 'true', label: locale.t('CellEditor.true', undefined, 'true') },
      { value: 'false', label: locale.t('CellEditor.false', undefined, 'false') },
    ];
  }
  return props.type === DataGridEditorCellType.Select ? (props.options ?? null) : null;
});

onMounted(() => {
  el.value?.focus();
  if (!choices.value) (el.value as HTMLInputElement | null)?.select();
});

/** Commits a picked choice at once, with its text: the draft of the parent still holds the old one. */
function onPick(event: Event): void {
  const text = (event.target as HTMLSelectElement).value;
  emit('update:modelValue', text);
  emit('commit', DataGridEditorMove.Down, text);
}

function onInput(event: Event): void {
  const input = event.target as HTMLInputElement;
  // A half-typed number, `1e`, reads as an empty text, which would clear the cell.
  if ((event as InputEvent).isComposing || input.validity.badInput) return;
  emit('update:modelValue', input.value);
}

function onKeydown(event: KeyboardEvent): void {
  if (KeyExtensions.isComposing(event) || event.key !== Key.Escape) return;
  event.preventDefault();
  emit('cancel');
}
</script>

<template>
  <select
    v-if="choices"
    ref="el"
    :aria-label="props.label"
    :value="props.modelValue"
    :class="CellEditorClass"
    @change="onPick"
    @blur="emit('commit')"
    @keydown="onKeydown"
  >
    <option v-for="choice in choices" :key="choice.value" :value="String(choice.value)">{{ choice.label }}</option>
  </select>
  <input
    v-else
    ref="el"
    :type="props.type === DataGridEditorCellType.Number ? 'number' : 'text'"
    :aria-label="props.label"
    :value="props.modelValue"
    :class="CellEditorClass"
    @input="onInput"
    @compositionend="onInput"
    @blur="emit('commit')"
    @keydown="onKeydown"
  />
</template>

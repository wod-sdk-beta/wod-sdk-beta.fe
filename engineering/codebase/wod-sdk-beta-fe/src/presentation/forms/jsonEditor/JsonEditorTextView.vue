<script lang="ts">
/** Defines props for the text view of a `JsonEditor`. */
export interface JsonEditorTextViewProps {
  /** The document. */
  readonly value: unknown;

  /** The spaces of one indent level. */
  readonly indent: number;
}
</script>

<script setup lang="ts">
import { computed, nextTick, onActivated, onDeactivated, ref, watch } from 'vue';
import { Key, KeyExtensions } from '../../../foundation/dom';
import { useLocale } from '../../../foundation/i18n';
import { useId } from '../../../foundation/identifiers';
import { joinIds } from '../UseFieldControl';
import { useJsonEditorContext } from './JsonEditorContext';
import { JsonEditorExtensions } from './JsonEditorExtensions';
import { JsonNumberExtensions } from './JsonNumberExtensions';

/** Renders the document as text that is read back when the reader leaves it; Escape drops the edit. */
defineOptions({ name: 'JsonEditorTextView' });

const props = defineProps<JsonEditorTextViewProps>();

const emit = defineEmits<{
  /** Fires when the reader leaves an edited text that is valid JSON. */
  commit: [value: unknown];
}>();

const locale = useLocale();
const { control } = useJsonEditorContext();
const errorId = useId('json-error');

/** The document as text. */
const source = computed(() => JsonEditorExtensions.safeStringify(props.value, props.indent));
const draft = ref(source.value);
const isEdited = ref(false);
const error = ref<string>();

/* Follows the document unless the reader is typing over it. */
watch(source, (next) => {
  if (!isEdited.value) draft.value = next;
});

/* An unfinished text waits while the tree is on show, unless the document changed there meanwhile. */
let leftSource: string | undefined;
onDeactivated(() => {
  leftSource = source.value;
});
onActivated(() => {
  if (leftSource !== undefined && leftSource !== source.value) restore();
});

/** Drops the edit and shows the document again. */
function restore(): void {
  isEdited.value = false;
  error.value = undefined;
  draft.value = source.value;
}

/** Reads the draft, or explains why it cannot be the document. */
function read(): { readonly value: unknown } | { readonly problem: string } {
  try {
    const value: unknown = JSON.parse(draft.value);
    const number = JsonNumberExtensions.findInexact(draft.value);
    if (number === undefined) return { value };
    const text = 'The number {number} would lose digits. Put it in quotes to keep it whole.';
    return { problem: locale.t('JsonEditorTextView.inexactNumber', { number }, text) };
  } catch (cause) {
    const reason = cause instanceof Error ? cause.message : '';
    return { problem: locale.t('JsonEditorTextView.invalid', { reason }, 'Not valid JSON. {reason}') };
  }
}

/** Publishes an edited text, or says what is wrong with it. */
async function commit(): Promise<void> {
  if (!isEdited.value || control.isInactive) return;
  const result = read();
  if ('problem' in result) {
    error.value = result.problem;
    return;
  }
  emit('commit', result.value);
  // The document is on show again, whether its owner took the edit or not.
  await nextTick();
  restore();
}

function onInput(event: Event): void {
  if (control.isInactive || (event as InputEvent).isComposing) return;
  isEdited.value = true;
  draft.value = (event.target as HTMLTextAreaElement).value;
}

/* Escape is prevented while there is an edit to drop, so it leaves the dialog around the editor open. */
function onKeydown(event: KeyboardEvent): void {
  if (KeyExtensions.isComposing(event) || event.key !== Key.Escape || !isEdited.value) return;
  event.preventDefault();
  restore();
}
</script>

<template>
  <div class="flex h-full flex-col">
    <textarea
      dir="ltr"
      :id="control.id"
      :aria-label="control.ariaLabel ?? locale.t('JsonEditorTextView.jsonSource', undefined, 'JSON source')"
      :aria-labelledby="control.labelledBy"
      :aria-invalid="control.isInvalid || Boolean(error) || undefined"
      :aria-describedby="joinIds(control.describedBy, error ? errorId : undefined)"
      :value="draft"
      :disabled="control.isDisabled"
      :readonly="control.isReadOnly"
      :spellcheck="false"
      class="flex-1 resize-none whitespace-pre bg-transparent p-3 font-mono text-sm outline-hidden placeholder:text-subtle-foreground disabled:cursor-not-allowed"
      @input="onInput"
      @compositionend="onInput"
      @blur="commit"
      @keydown="onKeydown"
    />
    <div
      v-if="error"
      :id="errorId"
      role="alert"
      class="border-t border-destructive bg-destructive-soft px-3 py-2 text-xs text-destructive-soft-foreground"
    >
      {{ error }}
    </div>
  </div>
</template>

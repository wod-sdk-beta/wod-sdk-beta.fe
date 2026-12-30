<script lang="ts">
import type { SizeValue } from '../../../foundation/styles';
import type { NativeTextareaAttributes } from '../NativeControlAttributes';

/** Defines props for the source code editor. */
export interface CodeEditorProps extends /* @vue-ignore */ NativeTextareaAttributes {
  /** The source text, controlled. The `v-model` binding target. */
  readonly modelValue?: string;

  /** The initial source text when uncontrolled. */
  readonly defaultValue?: string;

  /** The language of the source, set as `data-language`; the editor does not highlight yet. */
  readonly language?: string;

  /** The spaces of one indent step. Default `2`. */
  readonly tabSize?: number;

  /** Whether an indent step is a tab character instead of `tabSize` spaces. Default `false`. */
  readonly isTabIndented?: boolean;

  /** Whether Tab indents; Escape then Tab leaves the editor. Default `true`. */
  readonly canIndentOnTab?: boolean;

  /** The hint under the editor that says how to leave it. Default English, localized. */
  readonly keyboardExitLabel?: string;

  /** The editor's lowest height, as a CSS length. Default `12rem`. */
  readonly minHeight?: SizeValue;

  /** The invalid state. Falls back to the surrounding field's `isInvalid`. */
  readonly isInvalid?: boolean;

  /** The disabled state. Falls back to the surrounding field's `isDisabled`. */
  readonly isDisabled?: boolean;

  /** Keeps the value but blocks changes. Falls back to the surrounding field's `isReadOnly`. */
  readonly isReadOnly?: boolean;

  /** The required state. Falls back to the surrounding field's `isRequired`. */
  readonly isRequired?: boolean;

  /** The textarea's id. Default the surrounding field's. */
  readonly id?: string;
}
</script>

<script setup lang="ts">
import { computed, ref, useTemplateRef } from 'vue';
import { dataAttr, Key, KeyExtensions } from '../../../foundation/dom';
import { useLocaleDefaults } from '../../../foundation/i18n';
import { useId } from '../../../foundation/identifiers';
import { useControlled } from '../../../foundation/state';
import { cn, CssExtensions, useRootAttrs } from '../../../foundation/styles';
import { editorSurfaceVariants } from '../EditorStyles';
import { TextSelectionExtensions } from '../TextSelection';
import { joinIds, useFieldControl } from '../UseFieldControl';
import { useNativeFormReset } from '../UseNativeFormReset';
import { CodeIndentExtensions } from './CodeIndentExtensions';

/** Renders a source text with line numbers, whose Tab and Shift+Tab indent. */
defineOptions({ name: 'CodeEditor', inheritAttrs: false });

const componentProps = withDefaults(defineProps<CodeEditorProps>(), {
  tabSize: 2,
  isTabIndented: false,
  canIndentOnTab: true,
  minHeight: '12rem',
  modelValue: undefined,
  isInvalid: undefined,
  isDisabled: undefined,
  isReadOnly: undefined,
  isRequired: undefined,
});
const props = useLocaleDefaults(componentProps, 'CodeEditor', {
  keyboardExitLabel: 'Press Escape, then Tab to leave the editor.',
});

const emit = defineEmits<{
  /** Fires when the reader types or indents. The `v-model` half. */
  'update:modelValue': [value: string];
}>();

const exitHintId = useId('code-exit');
const textarea = useTemplateRef<HTMLTextAreaElement>('textarea');

const control = useFieldControl(props, { owned: ['value'] });
const { classes } = useRootAttrs(() =>
  cn(
    editorSurfaceVariants({ isInvalid: control.isInvalid, isDisabled: control.isDisabled }),
    'relative font-mono text-sm focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/40',
    control.isInvalid && 'focus-within:border-destructive focus-within:ring-destructive/40',
    control.isDisabled && 'cursor-not-allowed',
  ),
);

const controlled = useControlled<string>({
  controlled: () => props.modelValue,
  default: () => props.defaultValue ?? '',
  onChange: (next) => {
    emit('update:modelValue', next);
  },
});
/** The text as the box holds it, so a caret read there points at the same place here. */
const source = computed(() => TextSelectionExtensions.toFieldText(controlled.value.value));
useNativeFormReset(textarea, controlled.reset, () => {
  if (textarea.value) textarea.value.value = source.value;
});

const scrollTop = ref(0);

/** Whether Escape was the last key, so the next Tab leaves instead of indenting. */
const isLeaving = ref(false);

const describedBy = computed(() => joinIds(control.describedBy, props.canIndentOnTab ? exitHintId : undefined));
const indent = computed(() => ({ isTab: props.isTabIndented, size: props.tabSize }));

const lineCount = computed(() => source.value.split('\n').length);
/** The line numbers, rebuilt only when their count changes. */
const lineNumbers = computed(() => Array.from({ length: lineCount.value }, (_, index) => index + 1).join('\n'));

/** Indents or outdents the selection. */
function applyIndent(isOutdent: boolean): void {
  if (!textarea.value) return;
  const selection = TextSelectionExtensions.read(textarea.value);
  const next = isOutdent
    ? CodeIndentExtensions.outdent(selection, indent.value)
    : CodeIndentExtensions.indent(selection, indent.value);
  void TextSelectionExtensions.apply(textarea.value, next, controlled.setValue);
}

/* Runs after the caller's own `keydown`, which can keep a key to itself with `preventDefault()`. */
function onKeydown(event: KeyboardEvent): void {
  if (KeyExtensions.isComposing(event) || event.defaultPrevented || control.isInactive || !props.canIndentOnTab) return;
  if (KeyExtensions.isModifier(event)) return;

  if (event.key === Key.Escape) {
    isLeaving.value = true;
    event.preventDefault();
    event.stopPropagation();
    return;
  }

  const canLeave = isLeaving.value;
  isLeaving.value = false;
  if (event.key !== Key.Tab || canLeave) return;

  event.preventDefault();
  applyIndent(event.shiftKey);
}

function onInput(event: Event): void {
  if (control.isInactive || (event as InputEvent).isComposing) return;
  controlled.setValue((event.target as HTMLTextAreaElement).value);
}

/** The rendered `<textarea>`. */
defineExpose({ el: textarea });
</script>

<template>
  <!-- Source reads left to right on every page. -->
  <div
    dir="ltr"
    :data-state="control.state"
    :data-language="props.language || undefined"
    :data-disabled="dataAttr(control.isDisabled)"
    :data-readonly="dataAttr(control.isReadOnly)"
    :class="classes"
    :style="{ minHeight: CssExtensions.toCss(props.minHeight) }"
  >
    <div
      aria-hidden="true"
      class="select-none overflow-hidden border-e border-border bg-muted/40 text-end text-muted-foreground tabular-nums"
    >
      <div class="whitespace-pre px-3 py-2" :style="{ transform: `translateY(${-scrollTop}px)` }">
        {{ lineNumbers }}
      </div>
    </div>
    <textarea
      ref="textarea"
      :value="source"
      :spellcheck="false"
      v-bind="control.inputAttrs"
      :aria-describedby="describedBy"
      class="block flex-1 resize-none whitespace-pre overflow-auto bg-transparent px-3 py-2 outline-hidden placeholder:text-subtle-foreground disabled:cursor-not-allowed"
      @input="onInput"
      @compositionend="onInput"
      @keydown="onKeydown"
      @scroll="scrollTop = ($event.target as HTMLTextAreaElement).scrollTop"
    />
  </div>
  <p v-if="props.canIndentOnTab" :id="exitHintId" class="mt-1 text-xs text-muted-foreground">
    {{ props.keyboardExitLabel }}
  </p>
</template>

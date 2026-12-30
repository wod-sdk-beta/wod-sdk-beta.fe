<script lang="ts">
import type { SizeValue } from '../../../foundation/styles';
import { MarkdownEditorView } from './MarkdownEditorView';
import type { NativeTextareaAttributes } from '../NativeControlAttributes';

/** Defines props for the Markdown editor. */
export interface MarkdownEditorProps extends /* @vue-ignore */ NativeTextareaAttributes {
  /** The Markdown source, controlled. The `v-model` binding target. */
  readonly modelValue?: string;

  /** The initial source when uncontrolled. */
  readonly defaultValue?: string;

  /** The panes on show, controlled. The `v-model:view` binding target. */
  readonly view?: MarkdownEditorView;

  /** The initial panes when uncontrolled. Default `split`. */
  readonly defaultView?: MarkdownEditorView;

  /** Whether the built-in preview renders images; without them it shows their alternative text. Default `true`. */
  readonly showImages?: boolean;

  /** The editor's lowest height, as a CSS length. Default `18rem`. */
  readonly minHeight?: SizeValue;

  /** The invalid state. Falls back to the surrounding field's `isInvalid`. */
  readonly isInvalid?: boolean;

  /** The disabled state. Falls back to the surrounding field's `isDisabled`. */
  readonly isDisabled?: boolean;

  /** Keeps the value but blocks changes. Falls back to the surrounding field's `isReadOnly`. */
  readonly isReadOnly?: boolean;

  /** The required state. Falls back to the surrounding field's `isRequired`. */
  readonly isRequired?: boolean;

  /** The name the form submits the source under, in every view. */
  readonly name?: string;

  /** The textarea's id. Default the surrounding field's. */
  readonly id?: string;
}

/** Contains the views in display order, with their English names. */
const ViewLabels: ReadonlyArray<{ readonly value: MarkdownEditorView; readonly label: string }> = [
  { value: MarkdownEditorView.Edit, label: 'Edit' },
  { value: MarkdownEditorView.Split, label: 'Split' },
  { value: MarkdownEditorView.Preview, label: 'Preview' },
];
</script>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';
import { ButtonType } from '../../../foundation/dom';
import { useLocale } from '../../../foundation/i18n';
import { Icon } from '../../../foundation/icons';
import { RovingFocusGroup } from '../../../foundation/primitives';
import { useControlled } from '../../../foundation/state';
import { cn, CssExtensions, FocusRing, useRootAttrs } from '../../../foundation/styles';
import { ToolbarButton } from '../../actions/toolbar';
import { editorSurfaceVariants, EditorToolbarClass } from '../EditorStyles';
import EditorViewToggleGroup from '../EditorViewToggleGroup.vue';
import HiddenFormInput from '../HiddenFormInput.vue';
import { TextSelectionExtensions } from '../TextSelection';
import { useFieldControl } from '../UseFieldControl';
import { useNativeFormReset, type FormElementHandle } from '../UseNativeFormReset';
import { MarkdownExtensions, type MarkdownAction } from './MarkdownExtensions';

/** Renders a Markdown source with a formatting toolbar and a safe live preview, side by side or one at a time. */
defineOptions({ name: 'MarkdownEditor', inheritAttrs: false });

const props = withDefaults(defineProps<MarkdownEditorProps>(), {
  minHeight: '18rem',
  showImages: true,
  modelValue: undefined,
  view: undefined,
  defaultView: undefined,
  isInvalid: undefined,
  isDisabled: undefined,
  isReadOnly: undefined,
  isRequired: undefined,
});

const emit = defineEmits<{
  /** Fires when the reader edits the source, by typing or from the toolbar. The `v-model` half. */
  'update:modelValue': [value: string];
  /** Fires when the reader picks other panes. The `v-model:view` half. */
  'update:view': [view: MarkdownEditorView];
}>();

const slots = defineSlots<{
  /** Replaces the preview. The caller renders the Markdown and answers for its safety. */
  preview?(props: { markdown: string }): unknown;
}>();

const locale = useLocale();
const textarea = useTemplateRef<HTMLTextAreaElement>('textarea');
const formInput = useTemplateRef<FormElementHandle>('formInput');

const control = useFieldControl(props, { owned: ['value'] });
const { classes } = useRootAttrs(() =>
  cn(editorSurfaceVariants({ isInvalid: control.isInvalid, isDisabled: control.isDisabled }), 'flex-col'),
);

const sourceControl = useControlled<string>({
  controlled: () => props.modelValue,
  default: () => props.defaultValue ?? '',
  onChange: (next) => {
    emit('update:modelValue', next);
  },
});
const viewControl = useControlled<MarkdownEditorView>({
  controlled: () => props.view,
  default: () => props.defaultView ?? MarkdownEditorView.Split,
  onChange: (next) => {
    emit('update:view', next);
  },
});
/** The source as the box holds it, so a caret read there points at the same place here. */
const source = computed(() => TextSelectionExtensions.toFieldText(sourceControl.value.value));
const activeView = viewControl.value;

const formResetRevision = useNativeFormReset(formInput, () => {
  sourceControl.reset();
  viewControl.reset();
});

const showSource = computed(() => activeView.value !== MarkdownEditorView.Preview);
const showPreview = computed(() => activeView.value !== MarkdownEditorView.Edit);
const viewOptions = computed(() =>
  ViewLabels.map(({ value, label }) => ({ value, label: locale.t(`MarkdownEditor.${value}`, undefined, label) })),
);

/** The preview's renderer, kept across edits. */
const renderer = computed(() => MarkdownExtensions.createPreview(props.showImages));
const previewHtml = computed(() => {
  try {
    return renderer.value.parse(source.value, { async: false });
  } catch {
    const failure = locale.t('MarkdownEditor.previewFailed', undefined, 'Failed to render preview.');
    return `<p>${MarkdownExtensions.escapeHtml(failure)}</p>`;
  }
});

/** Formats the selected text, and leaves it selected. */
function applyAction(action: MarkdownAction): void {
  if (!textarea.value || control.isInactive) return;
  const next = action.apply(TextSelectionExtensions.read(textarea.value));
  void TextSelectionExtensions.apply(textarea.value, next, sourceControl.setValue);
}

function onInput(event: Event): void {
  if (control.isInactive || (event as InputEvent).isComposing) return;
  sourceControl.setValue((event.target as HTMLTextAreaElement).value);
}

/** The rendered `<textarea>`, or `null` in the preview view. */
defineExpose({ el: textarea });
</script>

<template>
  <div
    :key="formResetRevision"
    :data-state="control.state"
    :class="classes"
    :style="{ minHeight: CssExtensions.toCss(props.minHeight) }"
  >
    <div :class="EditorToolbarClass">
      <RovingFocusGroup
        role="toolbar"
        :aria-label="locale.t('MarkdownEditor.markdownFormatting', undefined, 'Markdown formatting')"
        class="-m-0.5 flex min-w-0 items-center gap-0.5 overflow-x-auto p-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        <ToolbarButton v-for="action in MarkdownExtensions.Actions" :key="action.key" as-child>
          <button
            :type="ButtonType.Button"
            :aria-label="locale.t(`MarkdownEditor.${action.key}`, undefined, action.label)"
            :disabled="control.isInactive || !showSource"
            :class="[
              'inline-flex h-7 w-7 items-center justify-center rounded-sm text-muted-foreground transition-colors',
              'hover:bg-muted active:bg-muted hover:text-foreground active:text-foreground',
              'disabled:pointer-events-none disabled:opacity-50',
              FocusRing.Ring,
            ]"
            @click="applyAction(action)"
          >
            <Icon :icon="action.icon" :size="14" />
          </button>
        </ToolbarButton>
      </RovingFocusGroup>
      <EditorViewToggleGroup
        class="ms-auto"
        :label="locale.t('MarkdownEditor.viewMode', undefined, 'View mode')"
        :options="viewOptions"
        :model-value="activeView"
        @update:model-value="viewControl.setValue"
      />
    </div>
    <div class="flex min-h-0 flex-1 divide-x divide-border">
      <textarea
        v-if="showSource"
        ref="textarea"
        :value="source"
        :spellcheck="false"
        v-bind="control.inputAttrs"
        class="flex-1 resize-none whitespace-pre-wrap break-words bg-transparent p-3 font-mono text-sm outline-hidden placeholder:text-subtle-foreground disabled:cursor-not-allowed"
        @input="onInput"
        @compositionend="onInput"
      />
      <!-- No live region: it would read the whole document again at every key press. -->
      <div
        v-if="showPreview"
        role="group"
        :aria-label="locale.t('MarkdownEditor.preview', undefined, 'Preview')"
        class="prose prose-sm flex-1 overflow-auto bg-background p-3 text-sm text-foreground"
      >
        <slot v-if="slots.preview" name="preview" :markdown="source" />
        <!-- eslint-disable-next-line vue/no-v-html -- `createPreview` escapes raw HTML and filters every address -->
        <div v-else v-html="previewHtml" />
      </div>
    </div>
    <HiddenFormInput ref="formInput" :control="control" :name="props.name" :value="source" />
  </div>
</template>

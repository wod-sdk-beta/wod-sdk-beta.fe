<script lang="ts">
import type { SizeValue } from '../../../foundation/styles';
import { JsonEditorMode } from './JsonEditorMode';
import type { NativeHostAttributes } from '../NativeControlAttributes';

/** Defines props for the JSON editor. */
export interface JsonEditorProps extends /* @vue-ignore */ NativeHostAttributes {
  /** The document, controlled. The `v-model` binding target. */
  readonly modelValue?: unknown;

  /** The initial document when uncontrolled. Default `{}`. */
  readonly defaultValue?: unknown;

  /** The view on show, controlled. The `v-model:mode` binding target. */
  readonly mode?: JsonEditorMode;

  /** The initial view when uncontrolled. Default `tree`. */
  readonly defaultMode?: JsonEditorMode;

  /** The spaces of one indent level in the text view. Default `2`. */
  readonly indent?: number;

  /** The editor's lowest height, as a CSS length. Default `14rem`. */
  readonly minHeight?: SizeValue;

  /** The invalid state. Falls back to the surrounding field's `isInvalid`. */
  readonly isInvalid?: boolean;

  /** The disabled state. Falls back to the surrounding field's `isDisabled`. */
  readonly isDisabled?: boolean;

  /** Keeps the document but blocks changes. Falls back to the surrounding field's `isReadOnly`. */
  readonly isReadOnly?: boolean;

  /** The name the form submits the document's text under, in both views. */
  readonly name?: string;
}

/** Contains the views in display order, with their English names. */
const ModeLabels: ReadonlyArray<{ readonly value: JsonEditorMode; readonly label: string }> = [
  { value: JsonEditorMode.Tree, label: 'Tree' },
  { value: JsonEditorMode.Text, label: 'Text' },
];
</script>

<script setup lang="ts">
import { computed, provide, useTemplateRef } from 'vue';
import { AriaAttribute } from '../../../foundation/dom';
import { useLocale } from '../../../foundation/i18n';
import { useControlled } from '../../../foundation/state';
import { cn, CssExtensions, useRootAttrs } from '../../../foundation/styles';
import { editorSurfaceVariants, EditorToolbarClass } from '../EditorStyles';
import EditorViewToggleGroup from '../EditorViewToggleGroup.vue';
import HiddenFormInput from '../HiddenFormInput.vue';
import ReadOnlyHint from '../ReadOnlyHint.vue';
import { useFieldControl } from '../UseFieldControl';
import { useNativeFormReset, type FormElementHandle } from '../UseNativeFormReset';
import { JsonEditorKey } from './JsonEditorContext';
import { JsonEditorExtensions, type JsonPath } from './JsonEditorExtensions';
import JsonEditorTextView from './JsonEditorTextView.vue';
import JsonEditorTreeView from './JsonEditorTreeView.vue';

/** Renders a JSON document as a tree edited in place or as text, switched by the reader. */
defineOptions({ name: 'JsonEditor', inheritAttrs: false });

const props = withDefaults(defineProps<JsonEditorProps>(), {
  indent: 2,
  minHeight: '14rem',
  modelValue: undefined,
  defaultValue: undefined,
  mode: undefined,
  defaultMode: undefined,
  isDisabled: undefined,
  isReadOnly: undefined,
  isInvalid: undefined,
});

const emit = defineEmits<{
  /** Fires when the reader changes the document. The `v-model` half. */
  'update:modelValue': [value: unknown];
  /** Fires when the reader picks the other view. The `v-model:mode` half. */
  'update:mode': [mode: JsonEditorMode];
}>();

const locale = useLocale();
const el = useTemplateRef<HTMLDivElement>('el');
const formInput = useTemplateRef<FormElementHandle>('formInput');

const control = useFieldControl(props, {
  owned: ['form', AriaAttribute.Label, AriaAttribute.LabelledBy],
  isHost: true,
  hasReadOnlyHint: true,
});
const { classes } = useRootAttrs(() =>
  cn(editorSurfaceVariants({ isInvalid: control.isInvalid, isDisabled: control.isDisabled }), 'flex-col'),
);

const documentControl = useControlled<unknown>({
  controlled: () => props.modelValue,
  // `null` is a document too.
  default: () => (props.defaultValue === undefined ? {} : props.defaultValue),
  onChange: (next) => {
    emit('update:modelValue', next);
  },
});
const modeControl = useControlled<JsonEditorMode>({
  controlled: () => props.mode,
  default: () => props.defaultMode ?? JsonEditorMode.Tree,
  onChange: (next) => {
    emit('update:mode', next);
  },
});
const value = documentControl.value;
const activeMode = modeControl.value;

const formResetRevision = useNativeFormReset(formInput, () => {
  documentControl.reset();
  modeControl.reset();
});

const modeOptions = computed(() =>
  ModeLabels.map(({ value: mode, label }) => ({
    value: mode,
    label: locale.t(`JsonEditor.${mode}`, undefined, label),
  })),
);

/** Replaces the document, unless the editor is locked. */
function setDocument(next: unknown): void {
  if (!control.isInactive) documentControl.setValue(next);
}

function updateAt(path: JsonPath, next: unknown): void {
  setDocument(JsonEditorExtensions.setAtPath(value.value, path, next));
}

provide(JsonEditorKey, { control, updateAt });

/** The rendered root. */
defineExpose({ el });
</script>

<template>
  <div
    :key="formResetRevision"
    ref="el"
    :data-state="control.state"
    v-bind="control.passthroughAttrs"
    :class="classes"
    :style="{ minHeight: CssExtensions.toCss(props.minHeight) }"
  >
    <div :class="EditorToolbarClass">
      <EditorViewToggleGroup
        :label="locale.t('JsonEditor.jsonMode', undefined, 'JSON mode')"
        :options="modeOptions"
        :model-value="activeMode"
        @update:model-value="modeControl.setValue"
      />
    </div>
    <div class="min-h-0 flex-1 overflow-auto">
      <!-- Kept alive: the open nodes and an unfinished text wait while the other view is on show. -->
      <KeepAlive>
        <JsonEditorTreeView v-if="activeMode === JsonEditorMode.Tree" :value="value" />
        <JsonEditorTextView v-else :value="value" :indent="props.indent" @commit="setDocument" />
      </KeepAlive>
    </div>
    <ReadOnlyHint v-if="control.readOnlyHintId" :id="control.readOnlyHintId" />
    <HiddenFormInput
      ref="formInput"
      :control="control"
      :name="props.name"
      :value="props.name ? JsonEditorExtensions.safeStringify(value, 0) : null"
    />
  </div>
</template>

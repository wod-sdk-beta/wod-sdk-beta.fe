<script lang="ts">
import { ImageEditIssue, type ImageEditRecipe } from '../../../domain/imageEditing';
import { Size } from '../../../foundation/styles';
import { ButtonVariant } from '../../actions/button';
import type { NativeElementAttributes } from '../NativeElementAttributes';

/** Defines props for the image editor; callers own processing, persistence and preview URLs. */
export interface ImageEditorProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The upright original, never a thumbnail. */
  readonly src: string;

  /** The original's width in pixels. */
  readonly naturalWidth: number;

  /** The original's height in pixels. */
  readonly naturalHeight: number;

  /** The original's text alternative. */
  readonly alt?: string;

  /** The edit recipe, controlled. The `v-model` binding target. */
  readonly modelValue?: ImageEditRecipe;

  /** The initial recipe when uncontrolled. */
  readonly defaultValue?: ImageEditRecipe;

  /** The caller's processed result; a new URL acknowledges a new result. */
  readonly previewSrc?: string;

  /** Whether background removal is offered. */
  readonly canRemoveBackground?: boolean;

  /** The longest output side allowed. Default 8192. */
  readonly maxDimension?: number;

  /** The most source and output pixels allowed. Default 50,000,000. */
  readonly maxPixels?: number;

  /** Refuses every edit, preview and apply while the caller processes, and says so. */
  readonly isLoading?: boolean;

  /** The caller's processing failure, announced as an alert. */
  readonly error?: string;

  /** The disabled state. Falls back to the surrounding field's `isDisabled`. */
  readonly isDisabled?: boolean;

  /** Keeps the recipe and refuses changes. Falls back to the surrounding field's `isReadOnly`. */
  readonly isReadOnly?: boolean;
}

/** @internal The message key and English text per recipe issue. */
const IssueText: Readonly<Record<ImageEditIssue, readonly [key: string, text: string]>> = {
  [ImageEditIssue.Source]: ['sourceError', 'Image dimensions exceed the processing limits or are unavailable.'],
  [ImageEditIssue.Crop]: ['cropError', 'Keep the crop inside the original image.'],
  [ImageEditIssue.Rotation]: ['rotationError', 'Choose a quarter-turn rotation.'],
  [ImageEditIssue.Resize]: ['resizeError', 'Choose positive output dimensions within the processing limits.'],
  [ImageEditIssue.Output]: ['outputError', 'Choose PNG, JPEG or WebP and quality from 1 to 100.'],
  [ImageEditIssue.Background]: ['backgroundError', 'Background removal is unavailable. Turn it off to continue.'],
};
</script>

<script setup lang="ts">
import { computed, shallowRef, useTemplateRef, watch } from 'vue';
import { ImageEditRecipeExtensions } from '../../../domain/imageEditing';
import { dataAttr } from '../../../foundation/dom';
import { HistoryPhase } from '../../../foundation/history';
import { useControlled } from '../../../foundation/state';
import { useRootAttrs } from '../../../foundation/styles';
import { Button } from '../../actions/button';
import HiddenFormInput from '../HiddenFormInput.vue';
import ReadOnlyHint from '../ReadOnlyHint.vue';
import { useFieldControl } from '../UseFieldControl';
import { useNativeFormReset, type FormElementHandle } from '../UseNativeFormReset';
import ImageEditCropPanel from './ImageEditCropPanel.vue';
import ImageEditOutputPanel from './ImageEditOutputPanel.vue';
import ImageEditResizePanel from './ImageEditResizePanel.vue';
import ImageEditTransformPanel from './ImageEditTransformPanel.vue';
import { isSameRecipe, useEditHistory } from './UseEditHistory';
import { useImageEditorLabel } from './UseImageEditorLabel';

/** Renders the crop, rotate, resize and output tools of one image and reports the edits as a recipe. */
defineOptions({ name: 'ImageEditor', inheritAttrs: false });

const props = withDefaults(defineProps<ImageEditorProps>(), {
  alt: '',
  modelValue: undefined,
  defaultValue: undefined,
  previewSrc: undefined,
  canRemoveBackground: false,
  maxDimension: 8192,
  maxPixels: 50_000_000,
  isLoading: false,
  error: undefined,
  /* Explicit `undefined`: Vue casts an absent boolean prop to `false`, which would shadow the field's flag. */
  isDisabled: undefined,
  isReadOnly: undefined,
});

const emit = defineEmits<{
  /** Fires on every edit — the `v-model` half. */
  'update:modelValue': [recipe: ImageEditRecipe];

  /** Fires when the reader asks to see the edits applied. */
  preview: [recipe: ImageEditRecipe];

  /** Fires when the reader asks to apply the edits. */
  apply: [recipe: ImageEditRecipe];
}>();

const label = useImageEditorLabel();
/* The section carries the field; its tools are sub-controls and take only its locks. */
const control = useFieldControl(props, { owned: ['aria-label'], isHost: true, hasReadOnlyHint: true });
const isLocked = computed(() => props.isLoading || control.isInactive);

const controlled = useControlled<ImageEditRecipe>({
  controlled: () => props.modelValue,
  default: () => props.defaultValue ?? ImageEditRecipeExtensions.create(),
  onChange: (recipe) => emit('update:modelValue', ImageEditRecipeExtensions.copy(recipe)),
});
const value = controlled.value;
const history = useEditHistory(value, controlled.setValue);
const { canUndo, canRedo } = history;

const ratio = shallowRef<number | undefined>(undefined);
const sourceRevision = shallowRef(0);
const needsSourceReset = shallowRef(false);
const isPreviewStale = shallowRef(false);

const sourceSize = computed(() => ImageEditRecipeExtensions.size(value.value, props.naturalWidth, props.naturalHeight));
const outputSize = computed(() => value.value.resize ?? sourceSize.value);
const crop = computed(() => value.value.crop ?? { x: 0, y: 0, width: props.naturalWidth, height: props.naturalHeight });

const issue = computed(() => ImageEditRecipeExtensions.validate(value.value, props));
const validationMessage = computed(() => {
  if (needsSourceReset.value) return label('sourceChanged', 'The image changed. Reset edits before continuing.');
  return issue.value ? label(...IssueText[issue.value]) : undefined;
});
const isRequestBlocked = computed(() => isLocked.value || Boolean(issue.value) || needsSourceReset.value);

watch(
  value,
  (next) => {
    isPreviewStale.value = true;
    if (isSameRecipe(next, ImageEditRecipeExtensions.create())) needsSourceReset.value = false;
  },
  { flush: 'sync', deep: true },
);
watch(
  () => props.previewSrc,
  () => {
    isPreviewStale.value = false;
  },
);
/* Another source starts from the default recipe; a controlled owner has to take it before processing. */
watch(
  () => [props.src, props.naturalWidth, props.naturalHeight],
  () => {
    sourceRevision.value += 1;
    ratio.value = undefined;
    isPreviewStale.value = true;
    const next = ImageEditRecipeExtensions.create();
    const hasEdits = !isSameRecipe(value.value, next);
    needsSourceReset.value = controlled.isControlled && hasEdits;
    history.restart(next);
    if (hasEdits) controlled.setValue(next);
  },
);

function commit(next: ImageEditRecipe): void {
  if (!isLocked.value) history.commit(next);
}

function patch(next: Partial<ImageEditRecipe>): void {
  commit({ ...value.value, ...next });
}

function travel(direction: HistoryPhase): void {
  if (!isLocked.value && history.travel(direction)) ratio.value = undefined;
}

function reset(): void {
  if (isLocked.value) return;
  ratio.value = undefined;
  commit(ImageEditRecipeExtensions.create());
}

function requestPreview(): void {
  if (!isRequestBlocked.value) emit('preview', ImageEditRecipeExtensions.copy(value.value));
}

function requestApply(): void {
  if (!isRequestBlocked.value) emit('apply', ImageEditRecipeExtensions.copy(value.value));
}

const formInput = useTemplateRef<FormElementHandle>('formInput');
useNativeFormReset(formInput, () => {
  if (isLocked.value) return;
  ratio.value = undefined;
  controlled.reset();
  history.clear();
});

const sectionName = computed(
  () => control.ariaLabel ?? (control.field?.labelledBy ? undefined : label('label', 'Image editor')),
);

const { classes: rootClass } = useRootAttrs(
  () => 'flex min-w-0 flex-col gap-4 rounded-lg border border-border bg-background p-4 text-foreground',
);

const root = useTemplateRef<HTMLElement>('root');

defineExpose({ el: root });
</script>

<template>
  <section
    ref="root"
    :id="control.id"
    :aria-labelledby="control.field?.labelledBy"
    :aria-describedby="control.describedBy"
    :data-invalid="dataAttr(control.isInvalid)"
    v-bind="control.passthroughAttrs"
    :class="rootClass"
    :aria-busy="props.isLoading"
    :aria-label="sectionName"
  >
    <HiddenFormInput ref="formInput" :control="control" :value="null" />
    <ReadOnlyHint v-if="control.readOnlyHintId" :id="control.readOnlyHintId" />
    <div class="flex flex-wrap gap-2" role="group" :aria-label="label('history', 'Edit history')">
      <Button
        type="button"
        :variant="ButtonVariant.Outline"
        :size="Size.Sm"
        :is-disabled="isLocked || !canUndo"
        @click="travel(HistoryPhase.Undo)"
        >{{ label('undo', 'Undo') }}</Button
      >
      <Button
        type="button"
        :variant="ButtonVariant.Outline"
        :size="Size.Sm"
        :is-disabled="isLocked || !canRedo"
        @click="travel(HistoryPhase.Redo)"
        >{{ label('redo', 'Redo') }}</Button
      >
      <Button type="button" :variant="ButtonVariant.Outline" :size="Size.Sm" :is-disabled="isLocked" @click="reset">{{
        label('reset', 'Reset edits')
      }}</Button>
    </div>
    <div class="grid min-w-0 gap-4 lg:grid-cols-2">
      <ImageEditCropPanel
        :key="sourceRevision"
        v-model:ratio="ratio"
        :src="props.src"
        :alt="props.alt"
        :natural-width="props.naturalWidth"
        :natural-height="props.naturalHeight"
        :crop="crop"
        :is-disabled="isLocked"
        @change="patch"
      />
      <div class="min-w-0 space-y-2">
        <p class="text-sm font-medium">{{ label('preview', 'Processed preview') }}</p>
        <img
          v-if="props.previewSrc && !isPreviewStale"
          :src="props.previewSrc"
          :alt="label('previewAlt', 'Preview of the requested image edits')"
          class="max-h-96 max-w-full rounded border border-border object-contain"
        />
        <p v-else class="rounded border border-dashed border-border p-6 text-sm text-muted-foreground">
          {{
            label('previewHint', 'Choose Preview edits to inspect the processed result. The original stays unchanged.')
          }}
        </p>
      </div>
    </div>
    <ImageEditTransformPanel :recipe="value" :size="outputSize" :is-disabled="isLocked" @change="patch" />
    <ImageEditResizePanel
      :key="sourceRevision"
      :source-size="sourceSize"
      :output-size="outputSize"
      :max-dimension="props.maxDimension"
      :max-pixels="props.maxPixels"
      :is-disabled="isLocked"
      @change="patch"
    />
    <ImageEditOutputPanel
      :recipe="value"
      :can-remove-background="props.canRemoveBackground"
      :is-disabled="isLocked"
      @change="patch"
    />
    <p v-if="props.error || validationMessage" role="alert" class="text-sm text-destructive-soft-foreground">
      {{ props.error || validationMessage }}
    </p>
    <p v-if="props.isLoading" role="status" class="text-sm">{{ label('busy', 'Processing image…') }}</p>
    <div class="flex flex-wrap gap-2">
      <Button type="button" :variant="ButtonVariant.Outline" :is-disabled="isRequestBlocked" @click="requestPreview">{{
        label('previewAction', 'Preview edits')
      }}</Button>
      <Button type="button" :is-disabled="isRequestBlocked" @click="requestApply">{{
        label('apply', 'Apply as new image')
      }}</Button>
    </div>
  </section>
</template>

<script lang="ts">
import type { ControlSize } from '../../../foundation/styles';
import type { NativeFileAttributes } from '../NativeControlAttributes';

/** Defines props for the button that picks files. */
export interface FilePickerProps extends /* @vue-ignore */ NativeFileAttributes {
  /** The button's text. Default `"Choose file"`, localized. Fill the `label` slot instead for richer content. */
  readonly label?: string | number;

  /** The text beside the button, such as the file's name. Fill the `preview` slot instead for richer content. */
  readonly preview?: string | number;

  /** The button's size. Default `md`. */
  readonly size?: ControlSize;

  /** The native input's id. Default the surrounding field's. */
  readonly id?: string;

  /** Disables the picker. Falls back to the surrounding field's `isDisabled`. */
  readonly isDisabled?: boolean;

  /** Keeps the button focusable but opens no dialog. Falls back to the surrounding field's `isReadOnly`. */
  readonly isReadOnly?: boolean;

  /** The required state. Falls back to the surrounding field's `isRequired`. */
  readonly isRequired?: boolean;
}
</script>

<script setup lang="ts">
import { computed, useAttrs, useTemplateRef } from 'vue';
import { Upload } from 'lucide-vue-next';
import { AriaAttribute, ButtonType, dataAttr, useHasSlot } from '../../../foundation/dom';
import { useLocale, useLocaleDefaults } from '../../../foundation/i18n';
import { Icon } from '../../../foundation/icons';
import { useId } from '../../../foundation/identifiers';
import { VisuallyHidden } from '../../../foundation/primitives';
import { useRootAttrs } from '../../../foundation/styles';
import { FileDropOverIconLook } from '../FileDropStyles';
import { partitionFiles } from '../fileUploadPicker/FileRejection';
import ReadOnlyHint from '../ReadOnlyHint.vue';
import { joinIds, nameWithContent, useFieldControl } from '../UseFieldControl';
import { DragState, useFileDrop } from '../UseFileDrop';
import { useNativeFormReset } from '../UseNativeFormReset';
import { filePickerButtonVariants } from './FilePicker.variants';

/** Renders a button that opens the system's file dialog through a visually hidden `<input type="file">`. */
defineOptions({ name: 'FilePicker', inheritAttrs: false });

const attrs = useAttrs();
const locale = useLocale();

const componentProps = withDefaults(defineProps<FilePickerProps>(), {
  isDisabled: undefined,
  isReadOnly: undefined,
  isRequired: undefined,
});
const props = useLocaleDefaults(componentProps, 'FilePicker', { label: 'Choose file' });

const emit = defineEmits<{
  /** Fires when the reader picks files in the dialog or drops them, with an empty list once the choice is cleared. */
  'files-change': [files: ReadonlyArray<File>];
}>();

defineSlots<{
  /** Replaces the button's text. */
  label?(): unknown;
  /** Replaces the text beside the button. */
  preview?(): unknown;
}>();

const input = useTemplateRef<HTMLInputElement>('input');
const button = useTemplateRef<HTMLButtonElement>('button');
const hasPreviewSlot = useHasSlot('preview');
const hasPreview = computed(() => Boolean(props.preview) || hasPreviewSlot.value);

/* The button is named and described; the hidden input keeps the field's id, so the label opens the dialog. */
const control = useFieldControl(props, {
  owned: [AriaAttribute.Label, AriaAttribute.LabelledBy],
  hasReadOnlyHint: true,
});
const { classes } = useRootAttrs(() => 'inline-flex items-center gap-3');

const buttonId = useId('file-button');
/** The label's id with the button's own: "Choose file" alone does not tell two pickers apart. */
const buttonLabelledBy = computed(() => nameWithContent(control, buttonId));
/** The id of the description a required button carries, since a button has no `aria-required`. */
const requiredId = useId('required');
/** The id of the text beside the button, which tells what is picked. */
const previewId = useId('file-preview');
const describedBy = computed(() =>
  joinIds(hasPreview.value ? previewId : undefined, control.describedBy, control.isRequired ? requiredId : undefined),
);

/** Whether a form submits the input, which then keeps what was picked. */
const isNamed = computed(() => Boolean(attrs.name));
/** The files the input held when its dialog opened, which a cancelled dialog gets back. */
let held: ReadonlyArray<File> = [];

const { dragState, listeners: dropListeners } = useFileDrop({
  accept: () => input.value?.accept,
  isInactive: () => control.isInactive,
  onDrop: pickDropped,
});
const isOver = computed(() => dragState.value === DragState.Over);

useNativeFormReset(input, () => {
  if (isNamed.value) emit('files-change', []);
});

function openDialog(): void {
  if (!control.isInactive) input.value?.click();
}

/** Refuses a locked input's dialog, else empties the input, so the same file picked again is a change again. */
function onInputClick(event: MouseEvent): void {
  if (control.isInactive) {
    event.preventDefault();
    return;
  }
  const target = event.target as HTMLInputElement;
  held = [...(target.files ?? [])];
  if (held.length) target.value = '';
}

/** Puts files into the input, which reports nothing by itself. */
function fill(target: HTMLInputElement, files: ReadonlyArray<File>): void {
  const transfer = new DataTransfer();
  for (const file of files) transfer.items.add(file);
  target.files = transfer.files;
}

/** Gives a named input back the files it held before the dialog the reader cancelled. */
function onCancel(event: Event): void {
  if (held.length) fill(event.target as HTMLInputElement, held);
}

/** Picks the dropped files the input takes, the first of them alone without `multiple`. */
function pickDropped(files: ReadonlyArray<File>): void {
  const target = input.value;
  if (!target) return;
  const [taken] = partitionFiles(files, { accept: target.accept, maxFiles: target.multiple ? undefined : 1 });
  if (!taken.length) return;
  fill(target, taken);
  /* The events drive this component's `@change` and any `input` or `change` listener of the caller. */
  target.dispatchEvent(new Event('input', { bubbles: true }));
  target.dispatchEvent(new Event('change', { bubbles: true }));
}

function onChange(event: Event): void {
  const target = event.target as HTMLInputElement;
  // Copied, since emptying the input empties its own list too.
  const files = [...(target.files ?? [])];
  // An unnamed input is emptied at once; a named one holds the pick for its form.
  if (!isNamed.value) target.value = '';
  if (!control.isInactive) emit('files-change', files);
}

/** The rendered `<input type="file">`. */
defineExpose({ el: input });
</script>

<template>
  <div :class="classes" v-on="dropListeners">
    <button
      ref="button"
      :type="ButtonType.Button"
      :id="buttonId"
      :disabled="control.isDisabled"
      :aria-label="control.ariaLabel"
      :aria-labelledby="buttonLabelledBy"
      :aria-describedby="describedBy"
      :aria-invalid="control.isInvalid || undefined"
      :data-readonly="dataAttr(Boolean(control.readOnlyHintId))"
      :data-drag-state="dragState"
      :class="filePickerButtonVariants({ size: props.size, isOver, isRefusing: dragState === DragState.Reject })"
      @click="openDialog"
    >
      <Icon :icon="Upload" :size="16" :class="isOver && FileDropOverIconLook" />
      <slot name="label">{{ props.label }}</slot>
    </button>
    <ReadOnlyHint v-if="control.readOnlyHintId" :id="control.readOnlyHintId" />
    <VisuallyHidden v-if="control.isRequired" :id="requiredId">
      {{ locale.t('Field.required', undefined, 'Required') }}
    </VisuallyHidden>
    <!-- Out of the accessibility tree and the tab order: the button speaks for it, and takes a focus it is given.
         A read-only named input stays enabled, or its form would leave the held files out. -->
    <input
      ref="input"
      type="file"
      tabindex="-1"
      :id="control.id"
      :disabled="control.isDisabled || (!isNamed && control.isReadOnly)"
      aria-hidden="true"
      class="sr-only"
      v-bind="control.passthroughAttrs"
      @click="onInputClick"
      @cancel="onCancel"
      @change="onChange"
      @focus="button?.focus()"
    />
    <span v-if="hasPreview" :id="previewId" class="truncate text-sm text-muted-foreground">
      <slot name="preview">{{ props.preview }}</slot>
    </span>
  </div>
</template>

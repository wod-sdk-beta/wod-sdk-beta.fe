<script lang="ts">
import type { FileRejection } from './FileRejection';

/** Defines props for the zone that takes dropped or picked files. */
export interface FileUploadPickerProps {
  /** The accepted types as an `accept` token list, such as `"image/*,.pdf"`. Default any. */
  readonly accept?: string;

  /** Whether the reader may pick more than one file. Default `false`. */
  readonly multiple?: boolean;

  /** The greatest size of one file, in bytes. Default none. */
  readonly maxSize?: number;

  /** The greatest number of files of one pick while `multiple`. Default none. */
  readonly maxFiles?: number;

  /** The invalid state. Falls back to the surrounding field's `isInvalid`. */
  readonly isInvalid?: boolean;

  /** The zone's headline. Default an invitation to drop one file, or files while `multiple`, localized. */
  readonly label?: string | number;

  /** The line under the headline, such as the accepted types. Fill the `helper` slot instead for richer content. */
  readonly helper?: string | number;

  /** Disables the picker. Falls back to the surrounding field's `isDisabled`. */
  readonly isDisabled?: boolean;

  /** Keeps the zone focusable but takes no files. Falls back to the surrounding field's `isReadOnly`. */
  readonly isReadOnly?: boolean;

  /** The required state. Falls back to the surrounding field's `isRequired`. */
  readonly isRequired?: boolean;

  /** The native input's id. Default the surrounding field's. */
  readonly id?: string;
}
</script>

<script setup lang="ts">
import { computed, ref, useTemplateRef, watch } from 'vue';
import { UploadCloud } from 'lucide-vue-next';
import { AriaAttribute, dataAttr, KeyExtensions, useHasSlot } from '../../../foundation/dom';
import { matchesAcceptType } from '../../../foundation/files';
import { useLocale } from '../../../foundation/i18n';
import { Icon } from '../../../foundation/icons';
import { useId } from '../../../foundation/identifiers';
import { VisuallyHidden } from '../../../foundation/primitives';
import { useRootAttrs } from '../../../foundation/styles';
import ReadOnlyHint from '../ReadOnlyHint.vue';
import { joinIds, nameWithContent, useFieldControl } from '../UseFieldControl';
import { partitionFiles } from './FileRejection';
import { DragState, fileUploadPickerVariants } from './FileUploadPicker.variants';

/** Renders a zone that takes dropped files, or opens the file dialog, and splits them into accepted and rejected. */
defineOptions({ name: 'FileUploadPicker', inheritAttrs: false });

const props = withDefaults(defineProps<FileUploadPickerProps>(), {
  multiple: false,
  isInvalid: undefined,
  isDisabled: undefined,
  isReadOnly: undefined,
  isRequired: undefined,
});

const emit = defineEmits<{
  /** Fires when the reader drops or picks files, split into accepted and rejected. */
  'files-change': [accepted: ReadonlyArray<File>, rejected: ReadonlyArray<FileRejection>];
}>();

defineSlots<{
  /** The content under the zone, such as the list of picked files. */
  default?(): unknown;
  /** Replaces the headline. */
  label?(): unknown;
  /** Replaces the line under the headline. */
  helper?(): unknown;
}>();

const locale = useLocale();
const input = useTemplateRef<HTMLInputElement>('input');
const zone = useTemplateRef<HTMLElement>('zone');
const hasHelperSlot = useHasSlot('helper');
const hasHelper = computed(() => Boolean(props.helper) || hasHelperSlot.value);

/* The hidden input keeps the field's id; `name` is dropped, since the input is emptied after each pick. */
const control = useFieldControl(props, {
  owned: ['name', AriaAttribute.Label, AriaAttribute.LabelledBy],
  hasReadOnlyHint: true,
});
const { classes } = useRootAttrs(() => 'flex flex-col gap-3');

const headline = computed(() => {
  if (props.label !== undefined) return props.label;
  return props.multiple
    ? locale.t('FileUploadPicker.label', undefined, 'Drop files here, or click to browse')
    : locale.t('FileUploadPicker.singleLabel', undefined, 'Drop a file here, or click to browse');
});

const zoneId = useId('file-zone');
/** The label's id with the zone's own: its headline alone does not tell two pickers apart. */
const zoneLabelledBy = computed(() => nameWithContent(control, zoneId));
/** The id of the description a required zone carries, since a button has no `aria-required`. */
const requiredId = useId('required');
const describedBy = computed(() => joinIds(control.describedBy, control.isRequired ? requiredId : undefined));

const dragState = ref<DragState>(DragState.Idle);
/** The elements of the zone a drag is over: entering a child fires before leaving its parent. */
let dragDepth = 0;

const isRefusing = computed(() => control.isInvalid || dragState.value === DragState.Reject);
const styles = computed(() =>
  fileUploadPickerVariants({
    isOver: dragState.value === DragState.Over,
    isRefusing: isRefusing.value,
    isDisabled: control.isDisabled,
    isReadOnly: Boolean(control.readOnlyHintId),
  }),
);

watch(
  () => control.isInactive,
  (isInactive) => {
    if (isInactive) endDrag();
  },
);

function endDrag(): void {
  dragDepth = 0;
  dragState.value = DragState.Idle;
}

function openDialog(): void {
  if (!control.isInactive) input.value?.click();
}

/** Reports the files, split by the limits; a picker of one takes the first that fits. */
function take(files: FileList | null | undefined): void {
  if (!files?.length) return;
  const { accept, maxSize } = props;
  emit('files-change', ...partitionFiles(files, { accept, maxSize, maxFiles: props.multiple ? props.maxFiles : 1 }));
}

/** Checks whether a dragged item is a file of a refused type. The browser tells no name or size before the drop. */
function isRefused(item: DataTransferItem): boolean {
  return item.kind === 'file' && Boolean(props.accept) && !matchesAcceptType(item.type, props.accept);
}

/** Checks whether a drag may carry files: dragged text or a link is none, and some browsers list nothing. */
function mayHoldFiles({ dataTransfer }: DragEvent): boolean {
  const items = [...(dataTransfer?.items ?? [])];
  return items.length === 0 || items.some((item) => item.kind === 'file');
}

function onDragEnter(event: DragEvent): void {
  if (control.isInactive || !mayHoldFiles(event)) return;
  event.preventDefault();
  dragDepth += 1;
  dragState.value = [...(event.dataTransfer?.items ?? [])].some(isRefused) ? DragState.Reject : DragState.Over;
}

/* A locked zone refuses the files instead of ignoring them: the browser would open one in place of the page. */
function onDragOver(event: DragEvent): void {
  if (!mayHoldFiles(event)) return;
  event.preventDefault();
  if (event.dataTransfer) event.dataTransfer.dropEffect = control.isInactive ? 'none' : 'copy';
}

function onDragLeave(event: DragEvent): void {
  if (dragDepth === 0) return;
  event.preventDefault();
  dragDepth -= 1;
  if (dragDepth <= 0) endDrag();
}

function onDrop(event: DragEvent): void {
  if (!mayHoldFiles(event)) return;
  event.preventDefault();
  endDrag();
  if (!control.isInactive) take(event.dataTransfer?.files);
}

function onKeyDown(event: KeyboardEvent): void {
  if (KeyExtensions.isComposing(event) || control.isInactive || !KeyExtensions.isActivation(event)) return;
  event.preventDefault();
  openDialog();
}

function onChange(event: Event): void {
  const target = event.target as HTMLInputElement;
  if (!control.isInactive) take(target.files);
  // Emptied, so the same file picked again is a change again.
  target.value = '';
}

/** The rendered `<input type="file">`. */
defineExpose({ el: input });
</script>

<template>
  <div :class="classes">
    <div
      ref="zone"
      role="button"
      :id="zoneId"
      :tabindex="control.isDisabled ? -1 : 0"
      :aria-label="control.ariaLabel"
      :aria-labelledby="zoneLabelledBy"
      :aria-disabled="control.isDisabled || undefined"
      :aria-describedby="describedBy"
      :aria-invalid="control.isInvalid || undefined"
      :data-readonly="dataAttr(Boolean(control.readOnlyHintId))"
      :data-drag-state="dragState"
      :data-invalid="dataAttr(isRefusing)"
      :class="styles.zone()"
      @click="openDialog"
      @keydown="onKeyDown"
      @dragenter="onDragEnter"
      @dragover="onDragOver"
      @dragleave="onDragLeave"
      @drop="onDrop"
    >
      <Icon :icon="UploadCloud" :size="28" :class="styles.icon()" />
      <div :class="styles.label()">
        <slot name="label">{{ headline }}</slot>
      </div>
      <VisuallyHidden v-if="!props.multiple">
        {{ locale.t('FileUploadPicker.oneFile', undefined, 'One file only') }}
      </VisuallyHidden>
      <div v-if="hasHelper" class="text-xs">
        <slot name="helper">{{ props.helper }}</slot>
      </div>
    </div>
    <!-- Out of the accessibility tree and the tab order: the zone speaks for it, and takes a focus it is given. -->
    <input
      ref="input"
      type="file"
      tabindex="-1"
      :id="control.id"
      :accept="props.accept"
      :multiple="props.multiple"
      :disabled="control.isInactive"
      aria-hidden="true"
      class="sr-only"
      v-bind="control.passthroughAttrs"
      @change="onChange"
      @focus="zone?.focus()"
    />
    <ReadOnlyHint v-if="control.readOnlyHintId" :id="control.readOnlyHintId" />
    <VisuallyHidden v-if="control.isRequired" :id="requiredId">
      {{ locale.t('Field.required', undefined, 'Required') }}
    </VisuallyHidden>
    <slot />
  </div>
</template>

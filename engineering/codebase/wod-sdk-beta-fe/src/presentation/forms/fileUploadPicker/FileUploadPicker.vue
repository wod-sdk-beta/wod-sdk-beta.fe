<script lang="ts">
import type { FileRejection } from './FileRejection';
import type { NativeFileAttributes } from '../NativeControlAttributes';

/** Defines props for the zone that takes dropped or picked files. */
export interface FileUploadPickerProps extends /* @vue-ignore */ Omit<NativeFileAttributes, 'name'> {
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
import { computed, useTemplateRef } from 'vue';
import { UploadCloud } from 'lucide-vue-next';
import { AriaAttribute, dataAttr, KeyExtensions, useHasSlot } from '../../../foundation/dom';
import { useLocale } from '../../../foundation/i18n';
import { Icon } from '../../../foundation/icons';
import { useId } from '../../../foundation/identifiers';
import { VisuallyHidden } from '../../../foundation/primitives';
import { useRootAttrs } from '../../../foundation/styles';
import ReadOnlyHint from '../ReadOnlyHint.vue';
import { joinIds, nameWithContent, useFieldControl } from '../UseFieldControl';
import { DragState, useFileDrop } from '../UseFileDrop';
import { partitionFiles } from './FileRejection';
import { fileUploadPickerVariants } from './FileUploadPicker.variants';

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

const { dragState, listeners: dropListeners } = useFileDrop({
  accept: () => props.accept,
  isInactive: () => control.isInactive,
  onDrop: take,
});

const isRefusing = computed(() => control.isInvalid || dragState.value === DragState.Reject);
const styles = computed(() =>
  fileUploadPickerVariants({
    isOver: dragState.value === DragState.Over,
    isRefusing: isRefusing.value,
    isDisabled: control.isDisabled,
    isReadOnly: Boolean(control.readOnlyHintId),
  }),
);

function openDialog(): void {
  if (!control.isInactive) input.value?.click();
}

/** Reports the files, split by the limits; a picker of one takes the first that fits. */
function take(files: FileList | ReadonlyArray<File> | null | undefined): void {
  if (!files?.length) return;
  const { accept, maxSize } = props;
  emit('files-change', ...partitionFiles(files, { accept, maxSize, maxFiles: props.multiple ? props.maxFiles : 1 }));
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
      v-on="dropListeners"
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

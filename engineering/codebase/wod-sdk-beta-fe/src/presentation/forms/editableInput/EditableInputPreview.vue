<script lang="ts">
import type { NativeElementAttributes } from '../NativeElementAttributes';

/** Defines props for the read-mode surface: none, every attribute passes through. */
/* eslint-disable-next-line @typescript-eslint/no-empty-object-type -- consumers import the name. */
export interface EditableInputPreviewProps extends /* @vue-ignore */ NativeElementAttributes {}
</script>

<script setup lang="ts">
import { computed } from 'vue';
import { KeyExtensions } from '../../../foundation/dom';
import { useRootAttrs } from '../../../foundation/styles';
import { editablePreviewVariants } from './EditableInput.variants';
import { useEditableContext } from './EditableInputContext';

/** Renders the read-mode surface; clicking it, or pressing Enter or Space, enters edit mode. */
defineOptions({ name: 'EditableInputPreview', inheritAttrs: false });

defineProps<EditableInputPreviewProps>();

/* A live-getter object: read fields off it, never destructure. */
const context = useEditableContext();

const isInteractive = computed(() => !context.isDisabled && !context.isReadOnly);
const { classes: previewClass, rest } = useRootAttrs(() =>
  editablePreviewVariants({ isEmpty: !context.value, isInteractive: isInteractive.value }),
);

function setRef(node: unknown): void {
  context.previewEl.value = (node ?? null) as HTMLElement | null;
}

/* Runs after any `@click` of the caller, which is bound first. */
function onClick(event: MouseEvent): void {
  if (event.defaultPrevented || !isInteractive.value) return;
  context.setEditing(true);
}

function onKeydown(event: KeyboardEvent): void {
  if (KeyExtensions.isComposing(event) || event.defaultPrevented || !isInteractive.value) return;
  if (KeyExtensions.isActivation(event)) {
    event.preventDefault();
    context.setEditing(true);
  }
}

/** The rendered `<span>`. */
defineExpose({ el: context.previewEl });
</script>

<template>
  <span
    v-if="!context.isEditing"
    :ref="setRef"
    :role="isInteractive ? 'button' : undefined"
    :tabindex="isInteractive ? 0 : -1"
    :aria-disabled="!isInteractive || undefined"
    :class="previewClass"
    v-bind="rest"
    @click="onClick"
    @keydown="onKeydown"
  >
    {{ context.value || context.placeholder }}
  </span>
</template>

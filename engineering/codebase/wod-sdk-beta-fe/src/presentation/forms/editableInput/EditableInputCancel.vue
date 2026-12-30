<script lang="ts">
import type { EditableInputButtonProps } from './EditableInputSubmit.vue';
</script>

<script setup lang="ts">
import { useTemplateRef } from 'vue';
import { X } from 'lucide-vue-next';
import { useLocale } from '../../../foundation/i18n';
import { Icon } from '../../../foundation/icons';
import { Tone, useRootAttrs } from '../../../foundation/styles';
import { editableButtonVariants } from './EditableInput.variants';
import { useEditableContext } from './EditableInputContext';

/** Renders the discard button, shown only while editing, that drops the draft and leaves edit mode. */
defineOptions({ name: 'EditableInputCancel', inheritAttrs: false });

defineProps<EditableInputButtonProps>();

defineSlots<{
  /** The button content, a cross icon by default. */
  default?(): unknown;
}>();

const el = useTemplateRef<HTMLButtonElement>('el');

/* A live-getter object: read fields off it, never destructure. */
const context = useEditableContext();
const locale = useLocale();
const { classes: buttonClass, rest } = useRootAttrs(() => editableButtonVariants({ tone: Tone.Danger }));

/* `mousedown` is prevented so the click fires before the input's blur closes edit mode. */
function onMousedown(event: MouseEvent): void {
  event.preventDefault();
}

/* Runs after any `@click` of the caller, which is bound first. */
function onClick(event: MouseEvent): void {
  if (event.defaultPrevented) return;
  context.cancel();
}

/** The rendered `<button>`. */
defineExpose({ el });
</script>

<template>
  <button
    v-if="context.isEditing"
    ref="el"
    type="button"
    :aria-label="locale.t('EditableInputCancel.cancel', undefined, 'Cancel')"
    :class="buttonClass"
    v-bind="rest"
    @mousedown="onMousedown"
    @click="onClick"
  >
    <slot><Icon :icon="X" :size="14" /></slot>
  </button>
</template>

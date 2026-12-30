<script lang="ts">
import type { NativeButtonAttributes } from '../NativeElementAttributes';

/** Defines props for the commit and discard buttons: none, every attribute passes through. */
/* eslint-disable-next-line @typescript-eslint/no-empty-object-type -- consumers import the name. */
export interface EditableInputButtonProps extends /* @vue-ignore */ NativeButtonAttributes {}
</script>

<script setup lang="ts">
import { useTemplateRef } from 'vue';
import { Check } from 'lucide-vue-next';
import { useLocale } from '../../../foundation/i18n';
import { Icon } from '../../../foundation/icons';
import { Tone, useRootAttrs } from '../../../foundation/styles';
import { editableButtonVariants } from './EditableInput.variants';
import { useEditableContext } from './EditableInputContext';

/** Renders the commit button, shown only while editing, that saves the draft and leaves edit mode. */
defineOptions({ name: 'EditableInputSubmit', inheritAttrs: false });

defineProps<EditableInputButtonProps>();

defineSlots<{
  /** The button content, a check icon by default. */
  default?(): unknown;
}>();

const el = useTemplateRef<HTMLButtonElement>('el');

/* A live-getter object: read fields off it, never destructure. */
const context = useEditableContext();
const locale = useLocale();
const { classes: buttonClass, rest } = useRootAttrs(() => editableButtonVariants({ tone: Tone.Success }));

/* `mousedown` is prevented so the click fires before the input's blur closes edit mode. */
function onMousedown(event: MouseEvent): void {
  event.preventDefault();
}

/* Runs after any `@click` of the caller, which is bound first. */
function onClick(event: MouseEvent): void {
  if (event.defaultPrevented) return;
  context.submit();
}

/** The rendered `<button>`. */
defineExpose({ el });
</script>

<template>
  <button
    v-if="context.isEditing"
    ref="el"
    type="button"
    :aria-label="locale.t('EditableInputSubmit.submit', undefined, 'Submit')"
    :class="buttonClass"
    v-bind="rest"
    @mousedown="onMousedown"
    @click="onClick"
  >
    <slot><Icon :icon="Check" :size="14" /></slot>
  </button>
</template>

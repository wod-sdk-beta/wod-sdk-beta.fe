<script lang="ts">
import type { NativeButtonAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for the dismissing row of an `ActionSheet`. */
// eslint-disable-next-line @typescript-eslint/no-empty-object-type -- the public name of the attributes it takes.
export interface ActionSheetCancelProps extends /* @vue-ignore */ NativeButtonAttributes {}
</script>

<script setup lang="ts">
import { useTemplateRef } from 'vue';
import { ButtonType } from '../../../foundation/dom';
import { useLocale } from '../../../foundation/i18n';
import { useRootAttrs } from '../../../foundation/styles';
import { useActionSheetContext } from './ActionSheet.vue';
import { ActionSheetCancelClass } from './ActionSheet.variants';

/** Renders the separate row that closes an `ActionSheet` without an action. */
defineOptions({ name: 'ActionSheetCancel', inheritAttrs: false });

defineProps<ActionSheetCancelProps>();

/** The row label. Default `"Cancel"`, localized. */
defineSlots<{ default?(): unknown }>();

const locale = useLocale();
const context = useActionSheetContext();
const { classes, rest } = useRootAttrs(() => ActionSheetCancelClass);
const el = useTemplateRef<HTMLButtonElement>('el');

/** Closes the sheet unless the caller's own handler prevented the click. */
function handleClick(event: MouseEvent): void {
  if (event.defaultPrevented) return;
  context.setOpen(false);
}

defineExpose({ el });
</script>

<template>
  <button ref="el" :type="ButtonType.Button" v-bind="rest" :class="classes" @click="handleClick">
    <slot>{{ locale.t('ActionSheetCancel.cancel', undefined, 'Cancel') }}</slot>
  </button>
</template>

<script lang="ts">
import { Tone } from '../../../foundation/styles';
import type { MenuItemTone } from '../../nav/menu/Menu.variants';
import type { NativeButtonAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for one action row of an `ActionSheet`. */
export interface ActionSheetActionProps extends /* @vue-ignore */ NativeButtonAttributes {
  /** The row's tone; `danger` marks a destructive action. Default `neutral`. */
  readonly tone?: MenuItemTone;
}
</script>

<script setup lang="ts">
import { useTemplateRef } from 'vue';
import { ButtonType } from '../../../foundation/dom';
import { useRootAttrs } from '../../../foundation/styles';
import { useActionSheetContext } from './ActionSheet.vue';
import { ActionSheetActionClass, ActionSheetToneClass } from './ActionSheet.variants';

/** Renders one action row of an `ActionSheet`; it fires `select`, then closes the sheet. */
defineOptions({ name: 'ActionSheetAction', inheritAttrs: false });

/** The row label. */
defineSlots<{ default(): unknown }>();

const props = withDefaults(defineProps<ActionSheetActionProps>(), { tone: Tone.Neutral });

const emit = defineEmits<{
  /** Fires when the reader picks the row, just before the sheet closes. */
  select: [];
}>();

const context = useActionSheetContext();
const { classes, rest } = useRootAttrs(() => [ActionSheetActionClass, ActionSheetToneClass[props.tone]]);
const el = useTemplateRef<HTMLButtonElement>('el');

/** Picks the row once: not for a click the caller prevented, nor for one on a sheet that is closing. */
function handleClick(event: MouseEvent): void {
  if (event.defaultPrevented || !context.open.value) return;
  emit('select');
  context.setOpen(false);
}

defineExpose({ el });
</script>

<template>
  <button ref="el" :type="ButtonType.Button" v-bind="rest" :class="classes" @click="handleClick"><slot /></button>
</template>

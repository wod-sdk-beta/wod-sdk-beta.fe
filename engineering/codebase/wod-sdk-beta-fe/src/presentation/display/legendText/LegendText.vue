<script lang="ts">
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for a `LegendText`: the attributes of a `<legend>`. */
// eslint-disable-next-line @typescript-eslint/no-empty-object-type -- the public name of the attributes it takes.
export interface LegendTextProps extends /* @vue-ignore */ NativeElementAttributes {}
</script>

<script setup lang="ts">
import { useTemplateRef } from 'vue';
import { liftFormLock } from '../../../foundation/primitives/formControlContext/FormLockContext';
import { useRootAttrs } from '../../../foundation/styles';

/** Renders a `<legend>` styled as `LabelText`, naming the group of controls a `FieldsetLayout` wraps. */
defineOptions({ name: 'LegendText', inheritAttrs: false });

defineProps<LegendTextProps>();

defineSlots<{
  /** The group's name. */
  default(): unknown;
}>();

const { classes, rest } = useRootAttrs(() => 'mb-2 text-sm font-medium text-foreground');
const root = useTemplateRef<HTMLLegendElement>('root');

/* A browser leaves the controls of a `<legend>` enabled in a disabled fieldset, so a switch there can open it. */
liftFormLock();

defineExpose({ el: root });
</script>

<template>
  <legend ref="root" :class="classes" v-bind="rest">
    <slot />
  </legend>
</template>

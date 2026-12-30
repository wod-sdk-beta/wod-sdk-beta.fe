<script lang="ts">
import type { HTMLAttributes } from 'vue';

/** Defines props for a `LegendText`: the attributes of a `<legend>`. */
export type LegendTextProps = HTMLAttributes;
</script>

<script setup lang="ts">
import { useTemplateRef } from 'vue';
import { liftFormLock } from '../../../foundation/primitives/formControlContext/FormLockContext';
import { useRootAttrs } from '../../../foundation/styles';

/** Renders a `<legend>` styled as `LabelText`, naming the group of controls a `FieldsetLayout` wraps. */
defineOptions({ name: 'LegendText', inheritAttrs: false });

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

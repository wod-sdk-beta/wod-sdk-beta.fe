<script lang="ts">
import type { NativeFieldsetAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for a `FieldsetLayout`; native attributes such as `name` and `form` fall through. */
export interface FieldsetLayoutProps extends /* @vue-ignore */ NativeFieldsetAttributes {
  /** Locks every control inside, native or not; no control or nested fieldset unlocks itself. */
  readonly isDisabled?: boolean;
}
</script>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';
import { provideFormLock } from '../../../foundation/primitives';
import { useRootAttrs } from '../../../foundation/styles';

/** Renders a `<fieldset>` that groups related controls, named by a `LegendText` child. */
defineOptions({ name: 'FieldsetLayout', inheritAttrs: false });

const props = defineProps<FieldsetLayoutProps>();

defineSlots<{
  /** The grouped controls, plus the `LegendText` naming them. */
  default(): unknown;
}>();

const { classes, rest } = useRootAttrs(() => 'min-w-0 border-0 p-0');
const el = useTemplateRef<HTMLFieldSetElement>('el');

/* A native `disabled` that falls through locks as the prop does; a bare attribute arrives as `''`. */
const isLocked = computed(() => props.isDisabled || rest.value.disabled === '' || Boolean(rest.value.disabled));
provideFormLock(isLocked);

defineExpose({ el });
</script>

<template>
  <fieldset ref="el" v-bind="rest" :disabled="isLocked" :class="classes">
    <slot />
  </fieldset>
</template>

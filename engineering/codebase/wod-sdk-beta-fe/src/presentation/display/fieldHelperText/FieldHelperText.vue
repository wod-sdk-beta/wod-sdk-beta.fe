<script lang="ts">
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for a `FieldHelperText`. */
export interface FieldHelperTextProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The node's own id; it detaches the hint from the control's `aria-describedby`. */
  readonly id?: string;
}
</script>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';
import { FormControlChromeKind, useFormControl, useFormControlChrome } from '../../../foundation/primitives';
import { useRootAttrs } from '../../../foundation/styles';
import { useSkeletonState } from '../../feedback/skeletonState/SkeletonStateContext';
import { SkeletonStateLine } from '../../feedback/skeletonState/SkeletonStateLine';

/** Renders the hint text under a form control, registering its id with the control's `aria-describedby`. */
defineOptions({ name: 'FieldHelperText', inheritAttrs: false });

const props = defineProps<FieldHelperTextProps>();

defineSlots<{
  /** The hint's copy. */
  default(): unknown;
}>();

// A live-getter object: read fields off it, never destructure.
const ctx = useFormControl();

// An explicit `id` leaves the context's `helperId` to another node; a getter re-runs the registration on change.
useFormControlChrome(FormControlChromeKind.Helper, () => props.id == null);

const { classes, rest } = useRootAttrs(() => 'text-sm text-muted-foreground');
const skeleton = useSkeletonState();
const root = useTemplateRef<HTMLParagraphElement>('root');

const helperId = computed(() => props.id ?? ctx?.helperId);

defineExpose({ el: root });
</script>

<template>
  <p ref="root" :id="helperId" :data-skeleton="skeleton.isSkeleton.value || undefined" :class="classes" v-bind="rest">
    <SkeletonStateLine :is-skeleton="skeleton.isSkeleton.value"><slot /></SkeletonStateLine>
  </p>
</template>

<script lang="ts">
import { Size, type CompactSize } from '../../../foundation/styles';
import type { NativeLabelAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for a `LabelText`. */
export interface LabelTextProps extends /* @vue-ignore */ NativeLabelAttributes {
  /** Shows the `*` indicator; defaults to the surrounding `FormControl`'s `isRequired`. */
  readonly isRequired?: boolean;

  /** The visual size. Default `md`. */
  readonly size?: CompactSize;

  /** The id of the labelled control; defaults to the surrounding `FormControl`'s id. */
  readonly for?: string;

  /** The label's own id; it detaches the label from the context's naming chrome. */
  readonly id?: string;
}
</script>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';
import { FormControlChromeKind, useFormControl, useFormControlChrome } from '../../../foundation/primitives';
import { cn, useRootAttrs } from '../../../foundation/styles';
import { useSkeletonState } from '../../feedback/skeletonState/SkeletonStateContext';
import { SkeletonStateLine } from '../../feedback/skeletonState/SkeletonStateLine';
import { LabelTextSizeClass } from './LabelText.variants';

/** Renders a `<label>` that takes `for` and `id` from `FormControl`, plus the required asterisk. */
defineOptions({ name: 'LabelText', inheritAttrs: false });

// An absent `isRequired` must not cast to `false`, which would shadow the context.
const props = withDefaults(defineProps<LabelTextProps>(), {
  size: Size.Md,
  isRequired: undefined,
});

defineSlots<{
  /** The label's copy, before the required asterisk. */
  default(): unknown;
}>();

// A live-getter object: read fields off it, never destructure.
const ctx = useFormControl();

// Turns the context's `labelledBy` on while the label exists; an explicit `id` detaches this node from it.
useFormControlChrome(FormControlChromeKind.Label, () => props.id == null);

const { classes, rest } = useRootAttrs(() => [
  LabelTextSizeClass[props.size],
  'font-medium text-foreground',
  ctx?.isDisabled && 'opacity-60',
]);
const skeleton = useSkeletonState();
const root = useTemplateRef<HTMLLabelElement>('root');

const isRequired = computed(() => props.isRequired ?? ctx?.isRequired ?? false);
const labelFor = computed(() => props.for ?? ctx?.id);
const labelId = computed(() => props.id ?? ctx?.labelId);

defineExpose({ el: root });
</script>

<template>
  <label
    ref="root"
    :for="labelFor"
    :id="labelId"
    :data-skeleton="skeleton.isSkeleton.value || undefined"
    :class="classes"
    v-bind="rest"
  >
    <SkeletonStateLine :is-skeleton="skeleton.isSkeleton.value"><slot /></SkeletonStateLine>
    <span
      v-if="isRequired"
      :class="cn('ms-0.5 text-destructive-soft-foreground', skeleton.isSkeleton.value && 'invisible')"
      aria-hidden="true"
      >*</span
    >
  </label>
</template>

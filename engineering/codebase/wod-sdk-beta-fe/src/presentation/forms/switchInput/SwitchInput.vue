<script lang="ts">
import { Size, type ControlSize } from '../../../foundation/styles';
import type { NativeChoiceAttributes } from '../NativeControlAttributes';

/** Defines props for the switch. */
export interface SwitchInputProps extends /* @vue-ignore */ NativeChoiceAttributes {
  /** The track size. Default `md`. */
  readonly size?: ControlSize;

  /** The checked state, controlled: the `v-model` target. */
  readonly modelValue?: boolean;

  /** The initial checked state when uncontrolled. */
  readonly defaultValue?: boolean;

  /** The control's id. Default the surrounding field's. */
  readonly id?: string;

  /** The disabled state. Default the surrounding field's. */
  readonly isDisabled?: boolean;

  /** Whether the value is kept and changes are refused. Default the surrounding field's. */
  readonly isReadOnly?: boolean;

  /** The required state. Default the surrounding field's. */
  readonly isRequired?: boolean;

  /** Whether the track draws as its own placeholder, inert. Default the nearest `DataRegion` first load. */
  readonly isSkeleton?: boolean;
}
</script>

<script setup lang="ts">
import { computed } from 'vue';
import { cn, useRootAttrs } from '../../../foundation/styles';
import { useSkeletonState } from '../../feedback/skeletonState/SkeletonStateContext';
import { CheckedInputClass } from '../CheckedInputStyles';
import { useCheckedInput } from '../UseCheckedInput';
import { useFieldControl } from '../UseFieldControl';
import { SwitchReadOnlyClass, SwitchThumbClass, SwitchTrackClass, SwitchTravelClass } from './SwitchInput.variants';

/** Renders a native checkbox as a track and thumb switch, with no label of its own. */
defineOptions({ name: 'SwitchInput', inheritAttrs: false });

const props = withDefaults(defineProps<SwitchInputProps>(), {
  size: Size.Md,
  /* Explicit `undefined` keeps each flag falling back to the field and the model uncontrolled. */
  modelValue: undefined,
  defaultValue: undefined,
  isDisabled: undefined,
  isReadOnly: undefined,
  isRequired: undefined,
  isSkeleton: undefined,
});

const emit = defineEmits<{
  /** Fires when the reader flips the switch. */
  'update:modelValue': [checked: boolean];
}>();

const control = useFieldControl(props, { owned: ['checked'] });

const { input, isChecked, onChange, onClick } = useCheckedInput(props, {
  control,
  onChange: (next) => emit('update:modelValue', next),
});

/* In skeleton mode the track keeps its pill and size as the placeholder; the checked fill and the thumb hide. */
const skeleton = useSkeletonState(() => props.isSkeleton);

/** The box around the input, which takes the caller's class. */
const { classes: wrapperClass } = useRootAttrs(() => ['relative inline-flex shrink-0', SwitchTrackClass[props.size]]);

const trackClass = computed(() => {
  const base = 'pointer-events-none flex h-full w-full items-center rounded-full px-0.5';
  if (skeleton.isSkeleton.value) return cn(base, skeleton.boxClass.value);
  return cn(
    base,
    'bg-input transition-colors peer-checked:bg-primary',
    SwitchTravelClass[props.size],
    'peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-1',
    'peer-disabled:opacity-50',
    control.isReadOnly && SwitchReadOnlyClass,
  );
});

const thumbClass = computed(() =>
  cn('rounded-full bg-background shadow-sm transition-transform duration-150', SwitchThumbClass[props.size]),
);

/** The rendered `<input>`. */
defineExpose({ el: input });
</script>

<template>
  <span
    :class="wrapperClass"
    :data-skeleton="skeleton.isSkeleton.value || undefined"
    :inert="skeleton.isSkeleton.value || undefined"
  >
    <input
      ref="input"
      type="checkbox"
      role="switch"
      :id="control.id"
      :disabled="control.isDisabled"
      :required="control.isRequired"
      :checked="isChecked"
      :aria-invalid="control.isInvalid || undefined"
      :aria-labelledby="control.ownIdLabel"
      :aria-describedby="control.describedBy"
      :class="CheckedInputClass"
      v-bind="control.passthroughAttrs"
      :aria-readonly="control.isReadOnly || undefined"
      @change="onChange"
      @click="onClick"
    />
    <span aria-hidden="true" :class="trackClass">
      <span :class="thumbClass" />
    </span>
  </span>
</template>

<script lang="ts">
import { Size, Tone, type ColorTone } from '../../../foundation/styles';
import { ButtonVariant } from '../../actions/button';
import type { ChoiceVariant } from '../ChoiceVariant';
import type { NativeChoiceAttributes } from '../NativeControlAttributes';

/** Defines props for the checkbox. */
export interface CheckboxInputProps extends /* @vue-ignore */ NativeChoiceAttributes {
  /** The size step; box and tick scale together. Default `md`. */
  readonly size?: Size;

  /** The visual surface style. Default `solid`. */
  readonly variant?: ChoiceVariant;

  /** The semantic tone palette. Default `primary`. */
  readonly tone?: ColorTone;

  /** Whether the box draws a dash in the checked look, while the input keeps its own checked state. */
  readonly isIndeterminate?: boolean;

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

  /** Whether the box draws as its own placeholder, inert. Default the nearest `DataRegion` first load. */
  readonly isSkeleton?: boolean;
}
</script>

<script setup lang="ts">
import { computed, watch } from 'vue';
import { Check, Minus } from 'lucide-vue-next';
import { cn, useRootAttrs } from '../../../foundation/styles';
import { useSkeletonState } from '../../feedback/skeletonState/SkeletonStateContext';
import { CheckedInputClass } from '../CheckedInputStyles';
import { useCheckedInput } from '../UseCheckedInput';
import { useFieldControl } from '../UseFieldControl';
import {
  CheckboxBoxClass,
  CheckboxIconClass,
  CheckboxMixedClass,
  CheckboxReadOnlyClass,
  checkboxVariants,
} from './CheckboxInput.variants';

/** Renders a native checkbox behind a custom visual, with a mixed state drawn as a dash. */
defineOptions({ name: 'CheckboxInput', inheritAttrs: false });

const props = withDefaults(defineProps<CheckboxInputProps>(), {
  size: Size.Md,
  variant: ButtonVariant.Solid,
  tone: Tone.Primary,
  /* Explicit `undefined` keeps each flag falling back to the field and the model uncontrolled. */
  isIndeterminate: undefined,
  modelValue: undefined,
  defaultValue: undefined,
  isDisabled: undefined,
  isReadOnly: undefined,
  isRequired: undefined,
  isSkeleton: undefined,
});

const emit = defineEmits<{
  /** Fires when the reader ticks or unticks the box. */
  'update:modelValue': [checked: boolean];
}>();

const control = useFieldControl(props, { owned: ['checked'] });

const { input, isChecked, settle, onChange, onClick } = useCheckedInput(props, {
  control,
  onChange: (next) => emit('update:modelValue', next),
  /* `indeterminate` has no attribute, and every press of the box clears it. */
  onSettle: (box) => {
    box.indeterminate = Boolean(props.isIndeterminate);
  },
});

/* In skeleton mode the box keeps its size, radius and border width as the placeholder; the tick hides. */
const skeleton = useSkeletonState(() => props.isSkeleton);

/** The box around the input, which takes the caller's class. */
const { classes: wrapperClass } = useRootAttrs(() => ['relative inline-flex shrink-0', CheckboxBoxClass[props.size]]);

const visualClass = computed(() => {
  if (skeleton.isSkeleton.value) {
    return cn('pointer-events-none grid h-full w-full place-items-center rounded-sm border', skeleton.boxClass.value);
  }
  return cn(
    checkboxVariants({ variant: props.variant, tone: props.tone }),
    /* The opacity gate sits on this peer of the input: `peer-checked:` cannot reach the tick itself. */
    props.isIndeterminate
      ? CheckboxMixedClass[props.variant][props.tone]
      : '[&>svg]:opacity-0 peer-checked:[&>svg]:opacity-100',
    control.isReadOnly && CheckboxReadOnlyClass,
  );
});

watch([input, () => props.isIndeterminate], settle, { immediate: true, flush: 'post' });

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
      :id="control.id"
      :disabled="control.isDisabled"
      :required="control.isRequired"
      :checked="isChecked"
      :aria-checked="props.isIndeterminate ? 'mixed' : undefined"
      :aria-invalid="control.isInvalid || undefined"
      :aria-labelledby="control.ownIdLabel"
      :aria-describedby="control.describedBy"
      :class="CheckedInputClass"
      v-bind="control.passthroughAttrs"
      :aria-readonly="control.isReadOnly || undefined"
      @change="onChange"
      @click="onClick"
    />
    <span aria-hidden="true" :class="visualClass">
      <Minus v-if="props.isIndeterminate" :class="CheckboxIconClass[props.size]" />
      <Check v-else :class="CheckboxIconClass[props.size]" />
    </span>
  </span>
</template>

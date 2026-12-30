<script lang="ts">
import { Size, type ControlSize } from '../../../foundation/styles';
import type { NativeInputAttributes } from '../NativeControlAttributes';

/** Defines props for the one-thumb slider. */
export interface SliderInputProps extends /* @vue-ignore */ NativeInputAttributes {
  /** The track scale. Default `md`. */
  readonly size?: ControlSize;

  /** The value, controlled. The `v-model` binding target. */
  readonly modelValue?: number;

  /** The initial value when uncontrolled. Default `min`. */
  readonly defaultValue?: number;

  /** The lower bound. Default 0. */
  readonly min?: number;

  /** The upper bound. Default 100. */
  readonly max?: number;

  /** The distance between two values the thumb may rest on. Default 1. */
  readonly step?: number;

  /** The control's id. Auto-filled from the surrounding field when omitted. */
  readonly id?: string;

  /** The disabled state. Falls back to the surrounding field's `isDisabled`. */
  readonly isDisabled?: boolean;

  /** Keeps the value and refuses changes. Falls back to the surrounding field's `isReadOnly`. */
  readonly isReadOnly?: boolean;

  /** The required state. Falls back to the surrounding field's `isRequired`. */
  readonly isRequired?: boolean;
}
</script>

<script setup lang="ts">
import { nextTick, useTemplateRef } from 'vue';
import { dataAttr } from '../../../foundation/dom';
import { useControlled } from '../../../foundation/state';
import { useRootAttrs } from '../../../foundation/styles';
import { SliderKeyExtensions } from '../SliderKeyExtensions';
import { useFieldControl } from '../UseFieldControl';
import { useNativeFormReset } from '../UseNativeFormReset';
import { sliderInputVariants } from './SliderInput.variants';

/** Renders one draggable thumb on a horizontal track, as a cross-browser-styled native range input. */
defineOptions({ name: 'SliderInput', inheritAttrs: false });

const props = withDefaults(defineProps<SliderInputProps>(), {
  size: Size.Md,
  min: 0,
  max: 100,
  step: 1,
  /* Explicit `undefined`: Vue casts an absent boolean prop to `false`, which would shadow the field's flag. */
  isDisabled: undefined,
  isReadOnly: undefined,
  isRequired: undefined,
});

const emit = defineEmits<{
  /** Fires when the reader drags the thumb or arrows it along the track — the `v-model` half. */
  'update:modelValue': [value: number];
}>();

const control = useFieldControl(props, { owned: ['value'] });

const controlled = useControlled<number>({
  controlled: () => props.modelValue,
  default: () => props.defaultValue ?? props.min,
  onChange: (next) => emit('update:modelValue', next),
});

const value = controlled.value;

const root = useTemplateRef<HTMLInputElement>('root');

/** Puts the thumb back on the model, which the browser moves it off before the owner answers. */
function settle(): void {
  if (root.value) root.value.value = String(value.value);
}

useNativeFormReset(root, controlled.reset, settle);

function onInput(event: Event): void {
  if (event.defaultPrevented || control.isInactive) {
    settle();
    return;
  }
  controlled.setValue((event.target as HTMLInputElement).valueAsNumber);
  /* Vue skips a binding that did not change, so a move the owner declines is undone here. */
  void nextTick(settle);
}

/** A range input has no `readonly`: a read-only one refuses the presses and keys that move it, and no others. */
function onPointerDown(event: PointerEvent): void {
  if (control.isReadOnly) event.preventDefault();
}

function onKeydown(event: KeyboardEvent): void {
  if (control.isReadOnly && SliderKeyExtensions.moves(event.key)) event.preventDefault();
}

const { classes: rootClass } = useRootAttrs(() =>
  sliderInputVariants({ size: props.size, isReadOnly: control.isReadOnly }),
);

defineExpose({ el: root });
</script>

<template>
  <input
    ref="root"
    type="range"
    :id="control.id"
    :disabled="control.isDisabled"
    :required="control.isRequired"
    :min="props.min"
    :max="props.max"
    :step="props.step"
    :value="value"
    :aria-invalid="control.isInvalid || undefined"
    :aria-readonly="control.isReadOnly || undefined"
    :aria-labelledby="control.labelledBy"
    :aria-describedby="control.describedBy"
    v-bind="control.passthroughAttrs"
    :data-readonly="dataAttr(control.isReadOnly)"
    :class="rootClass"
    @input="onInput"
    @pointerdown="onPointerDown"
    @keydown="onKeydown"
  />
</template>

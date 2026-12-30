<script lang="ts">
import { Size, type ControlSize } from '../../../foundation/styles';
import type { NativeChoiceAttributes } from '../NativeControlAttributes';

/** Defines props for the radio. */
export interface RadioInputProps extends /* @vue-ignore */ NativeChoiceAttributes {
  /** The circle size. Default `md`. */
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

  /** Whether the circle draws as its own placeholder, inert. Default the nearest `DataRegion` first load. */
  readonly isSkeleton?: boolean;
}
</script>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted } from 'vue';
import { dataAttr, DomEvent } from '../../../foundation/dom';
import { cn, useRootAttrs } from '../../../foundation/styles';
import { useSkeletonState } from '../../feedback/skeletonState/SkeletonStateContext';
import ReadOnlyHint from '../ReadOnlyHint.vue';
import { CheckedInputClass } from '../CheckedInputStyles';
import { useCheckedInput } from '../UseCheckedInput';
import { useFieldControl } from '../UseFieldControl';
import { RadioSizeClass, RadioVisualClass } from './RadioInput.variants';

/** Renders a native radio behind a custom visual; radios sharing a `name` form one exclusive group. */
defineOptions({ name: 'RadioInput', inheritAttrs: false });

const props = withDefaults(defineProps<RadioInputProps>(), {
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
  /** Fires when the reader picks this radio. */
  'update:modelValue': [checked: boolean];
}>();

/* A radio has neither `aria-readonly` nor `readonly`, so a hint describes the read-only state. */
const control = useFieldControl(props, { owned: ['checked'], hasReadOnlyHint: true });

/* Set while a sibling's pick clears this radio, which is no pick of its own to report. */
let isYielding = false;

const { input, controlled, isChecked, settle, onChange, onClick } = useCheckedInput(props, {
  control,
  onChange: (next) => {
    if (!isYielding) emit('update:modelValue', next);
  },
});

/* In skeleton mode the circle keeps its size and border width as the placeholder; the dot hides. */
const skeleton = useSkeletonState(() => props.isSkeleton);

/** The box around the input, which takes the caller's class. */
const { classes: wrapperClass } = useRootAttrs(() => ['relative inline-flex shrink-0', RadioSizeClass[props.size]]);

const visualClass = computed(() =>
  skeleton.isSkeleton.value
    ? cn('pointer-events-none grid h-full w-full place-items-center rounded-full border', skeleton.boxClass.value)
    : RadioVisualClass,
);

/** Whether an input is another radio of this one's exclusive group: the same `name` in the same form. */
function isSibling(other: HTMLInputElement): boolean {
  const own = input.value;
  if (!own?.name || other === own) return false;
  return other.type === own.type && other.name === own.name && other.form === own.form;
}

/** Follows the pick of a sibling: the browser clears this radio and reports it to the picked one alone. */
function onSiblingChange(event: Event): void {
  const picked = event.target as HTMLInputElement;
  if (!isSibling(picked)) return;
  void nextTick(() => {
    if (picked.checked && !controlled.isControlled) {
      isYielding = true;
      controlled.setValue(false);
      isYielding = false;
    }
    settle();
  });
}

let scope: Node | undefined;
onMounted(() => {
  scope = input.value?.getRootNode();
  scope?.addEventListener(DomEvent.Change, onSiblingChange);
});
onBeforeUnmount(() => scope?.removeEventListener(DomEvent.Change, onSiblingChange));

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
      type="radio"
      :id="control.id"
      :disabled="control.isDisabled"
      :required="control.isRequired"
      :checked="isChecked"
      :aria-invalid="control.isInvalid || undefined"
      :aria-labelledby="control.ownIdLabel"
      :aria-describedby="control.describedBy"
      :data-readonly="dataAttr(control.isReadOnly)"
      :class="CheckedInputClass"
      v-bind="control.passthroughAttrs"
      @change="onChange"
      @click="onClick"
    />
    <span aria-hidden="true" :class="visualClass">
      <span class="h-2 w-2 rounded-full bg-primary-soft-foreground" />
    </span>
    <ReadOnlyHint v-if="control.readOnlyHintId" :id="control.readOnlyHintId" />
  </span>
</template>

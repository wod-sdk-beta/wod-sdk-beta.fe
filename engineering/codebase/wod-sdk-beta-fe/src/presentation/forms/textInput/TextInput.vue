<script lang="ts">
import type { NativeInputAttributes } from '../NativeControlAttributes';
import type { InputSize, InputBorder, InputRing } from '../InputStyles';

/** Defines props for the single-line text field. */
export interface TextInputProps extends /* @vue-ignore */ NativeInputAttributes {
  /** The control size. */
  readonly size?: InputSize;

  /** The border weight. */
  readonly border?: InputBorder;

  /** The focus-ring weight. */
  readonly ring?: InputRing;

  /** The value, controlled. The `v-model` binding target. */
  readonly modelValue?: string;

  /** The initial value when uncontrolled. */
  readonly defaultValue?: string;

  /** The control's id. Auto-filled from `Field` context when omitted. */
  readonly id?: string;

  /** The disabled state. Falls back to the surrounding field's `isDisabled`. */
  readonly isDisabled?: boolean;

  /** The required state. Falls back to the surrounding field's `isRequired`. */
  readonly isRequired?: boolean;

  /** Keeps the value but blocks changes. Falls back to the surrounding field's `isReadOnly`. */
  readonly isReadOnly?: boolean;

  /** Draws the invalid surface and sets `aria-invalid`. Falls back to the surrounding field's `isInvalid`. */
  readonly isInvalid?: boolean;

  /** Draws the control as its own placeholder, inert; defaults to the nearest `DataRegion` first load. */
  readonly isSkeleton?: boolean;
}
</script>

<script setup lang="ts">
import { computed, useAttrs, useTemplateRef } from 'vue';
import type { ClassValue } from 'clsx';
import { useControlled } from '../../../foundation/state';
import { cn } from '../../../foundation/styles';
import { useSkeletonState } from '../../feedback/skeletonState/SkeletonStateContext';
import { inputBaseVariants } from '../InputStyles';
import { useFieldControl } from '../UseFieldControl';
import { useNativeFormReset } from '../UseNativeFormReset';

/** Renders a single-line text input; email, tel, url, number, password and search have dedicated components. */
defineOptions({ name: 'TextInput', inheritAttrs: false });

const props = withDefaults(defineProps<TextInputProps>(), {
  /* Explicit `undefined`: Vue casts an absent boolean prop to `false`, which would shadow the field's flag. */
  isDisabled: undefined,
  isRequired: undefined,
  isReadOnly: undefined,
  isInvalid: undefined,
  isSkeleton: undefined,
});

const emit = defineEmits<{
  /** Fires when the typed text changes — the `v-model` half. */
  'update:modelValue': [value: string];
}>();

const attrs = useAttrs();
const control = useFieldControl(props, { owned: ['value'] });

const controlled = useControlled<string>({
  controlled: () => props.modelValue,
  default: () => props.defaultValue ?? '',
  onChange: (next) => emit('update:modelValue', next),
});
const value = controlled.value;

/* The control keeps its height, radius and border width; its fill, border colour, value and placeholder are masked. */
const skeleton = useSkeletonState(() => props.isSkeleton);

const root = useTemplateRef<HTMLInputElement>('root');

const rootClass = computed(() =>
  cn(
    inputBaseVariants({ size: props.size, state: control.state, border: props.border, ring: props.ring }),
    attrs.class as ClassValue,
    skeleton.boxClass.value,
  ),
);

useNativeFormReset(root, controlled.reset, () => {
  if (root.value) root.value.value = value.value;
});

function onInput(event: Event): void {
  if ((event as InputEvent).isComposing) return;
  controlled.setValue((event.target as HTMLInputElement).value);
}

/** The rendered `<input>`. */
defineExpose({ el: root });
</script>

<template>
  <input
    ref="root"
    type="text"
    :value="value"
    :data-skeleton="skeleton.isSkeleton.value || undefined"
    :inert="skeleton.isSkeleton.value || undefined"
    v-bind="control.inputAttrs"
    :class="rootClass"
    @input="onInput"
    @compositionend="onInput"
  />
</template>

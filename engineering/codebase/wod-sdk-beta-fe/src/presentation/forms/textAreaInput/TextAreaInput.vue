<script lang="ts">
import type { NativeTextareaAttributes } from '../NativeControlAttributes';
import type { InputSize, InputBorder, InputRing } from '../InputStyles';

/** Defines props for the multi-line textarea. */
export interface TextAreaInputProps extends /* @vue-ignore */ NativeTextareaAttributes {
  /** The control size. */
  readonly size?: InputSize;

  /** The border weight. */
  readonly border?: InputBorder;

  /** The focus-ring weight. */
  readonly ring?: InputRing;

  /** The visible row count. Default 3. */
  readonly rows?: number;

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

/** Renders a fixed-height multi-line textarea on the shared input visual base, sized by `rows`. */
defineOptions({ name: 'TextAreaInput', inheritAttrs: false });

const props = withDefaults(defineProps<TextAreaInputProps>(), {
  rows: 3,
  /* Explicit `undefined`: Vue casts an absent boolean prop to `false`, which would shadow the field's flag. */
  isDisabled: undefined,
  isRequired: undefined,
  isReadOnly: undefined,
  isInvalid: undefined,
  isSkeleton: undefined,
});

const emit = defineEmits<{
  /** Fires when the reader edits the text. */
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

/* The control keeps its rows, radius and border width; its fill, border colour, value and placeholder are masked. */
const skeleton = useSkeletonState(() => props.isSkeleton);

const root = useTemplateRef<HTMLTextAreaElement>('root');

const rootClass = computed(() =>
  cn(
    inputBaseVariants({ size: props.size, state: control.state, border: props.border, ring: props.ring }),
    'h-auto resize-y py-2',
    attrs.class as ClassValue,
    skeleton.boxClass.value,
    skeleton.isSkeleton.value && 'resize-none',
  ),
);

useNativeFormReset(root, controlled.reset, () => {
  if (root.value) root.value.value = value.value;
});

function onInput(event: Event): void {
  if ((event as InputEvent).isComposing) return;
  controlled.setValue((event.target as HTMLTextAreaElement).value);
}

/** The rendered `<textarea>`. */
defineExpose({ el: root });
</script>

<template>
  <textarea
    ref="root"
    :rows="props.rows"
    :value="value"
    :data-skeleton="skeleton.isSkeleton.value || undefined"
    :inert="skeleton.isSkeleton.value || undefined"
    v-bind="control.inputAttrs"
    :class="rootClass"
    @input="onInput"
    @compositionend="onInput"
  />
</template>

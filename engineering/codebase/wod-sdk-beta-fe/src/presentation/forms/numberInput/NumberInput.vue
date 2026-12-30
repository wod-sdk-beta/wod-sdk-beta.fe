<script lang="ts">
import type { NativeInputAttributes } from '../NativeControlAttributes';
import type { InputSize, InputBorder, InputRing } from '../InputStyles';

/** Defines props for the numeric field with stepper buttons. */
export interface NumberInputProps extends /* @vue-ignore */ NativeInputAttributes {
  /** The control size. */
  readonly size?: InputSize;

  /** The border weight. */
  readonly border?: InputBorder;

  /** The focus-ring weight. */
  readonly ring?: InputRing;

  /** Classes for the `<input>` itself; `class` lands on the wrapper that also holds the steppers. */
  readonly inputClass?: string;

  /** The increment granularity of the stepper buttons and arrow keys. Default 1. */
  readonly step?: number;

  /** Accessible text for the increment action. */
  readonly incrementLabel?: string;

  /** Accessible text for the decrement action. */
  readonly decrementLabel?: string;

  /** The value, controlled: a finite number, or `null` when cleared. An invalid draft does not commit. */
  readonly modelValue?: number | null;

  /** The initial value when uncontrolled. */
  readonly defaultValue?: number | null;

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
}
</script>

<script setup lang="ts">
import { computed, ref, useTemplateRef } from 'vue';
import { Minus, Plus } from 'lucide-vue-next';
import { useLocaleDefaults } from '../../../foundation/i18n';
import { Icon } from '../../../foundation/icons';
import { useControlled } from '../../../foundation/state';
import { cn, useRootAttrs } from '../../../foundation/styles';
import { inputBaseVariants } from '../InputStyles';
import { useFieldControl } from '../UseFieldControl';
import { useNativeFormReset } from '../UseNativeFormReset';
import { NumberInputFieldClass, NumberInputStepperClass } from './NumberInput.variants';

/** Renders a numeric input flanked by minus and plus buttons that step the value by `step`. */
/* `inheritAttrs: false`: `class` lands on the wrapper, every other attribute on the inner `<input>`. */
defineOptions({ name: 'NumberInput', inheritAttrs: false });

const inputProps = withDefaults(defineProps<NumberInputProps>(), {
  step: 1,
  /* Explicit `undefined`: Vue casts an absent boolean prop to `false`, which would shadow the field's flag. */
  isDisabled: undefined,
  isRequired: undefined,
  isReadOnly: undefined,
  isInvalid: undefined,
});
const props = useLocaleDefaults(inputProps, 'NumberInput', {
  incrementLabel: 'Increment',
  decrementLabel: 'Decrement',
});

const emit = defineEmits<{
  /** Fires when the reader types or steps the number. */
  'update:modelValue': [value: number | null];
}>();

const control = useFieldControl(props, { owned: ['value'] });
const { classes: wrapperClass } = useRootAttrs(() => 'relative');

const controlled = useControlled<number | null>({
  controlled: () => props.modelValue,
  default: () => props.defaultValue ?? null,
  onChange: (next) => emit('update:modelValue', next),
});
const value = controlled.value;

/** The text being typed. It stays while it reads as the value: `1.0`, on the way to `1.05`, is not rewritten to `1`. */
const typed = ref<string | null>(null);
const shown = computed(() => {
  if (value.value === null) return '';
  return typed.value !== null && Number(typed.value) === value.value ? typed.value : String(value.value);
});

const root = useTemplateRef<HTMLInputElement>('root');

const fieldClass = computed(() =>
  cn(
    inputBaseVariants({ size: props.size, state: control.state, border: props.border, ring: props.ring }),
    NumberInputFieldClass,
    props.inputClass,
  ),
);

useNativeFormReset(root, controlled.reset, () => {
  typed.value = null;
  if (root.value) root.value.value = shown.value;
});

function onInput(event: Event): void {
  if ((event as InputEvent).isComposing) return;
  const input = event.target as HTMLInputElement;
  if (input.validity.badInput) return;
  const next = input.value === '' ? null : input.valueAsNumber;
  if (next !== null && !Number.isFinite(next)) return;
  typed.value = input.value;
  /* `-0`, on the way to `-0.5`, is the number 0. */
  controlled.setValue(next === 0 ? 0 : next);
}

function adjust(direction: 1 | -1): void {
  if (control.isInactive) return;
  const element = root.value;
  if (!element || typeof element.stepUp !== 'function') return;
  const before = element.value;
  /* No argument: `stepUp(n)` steps n times the `step` attribute, which the input already carries. */
  if (direction === 1) element.stepUp();
  else element.stepDown();
  if (element.value === before) return;
  /* The events drive this component's `@input` and any `input` or `change` listener of the caller. */
  element.dispatchEvent(new Event('input', { bubbles: true }));
  element.dispatchEvent(new Event('change', { bubbles: true }));
}

/** The rendered `<input>`. */
defineExpose({ el: root });
</script>

<template>
  <div :class="wrapperClass">
    <input
      ref="root"
      type="number"
      inputmode="decimal"
      :step="props.step"
      :value="shown"
      v-bind="control.inputAttrs"
      :class="fieldClass"
      @input="onInput"
      @compositionend="onInput"
    />
    <div class="absolute end-1 top-1/2 flex -translate-y-1/2 items-center pointer-coarse:gap-5">
      <button
        type="button"
        :disabled="control.isInactive"
        :aria-label="props.decrementLabel"
        tabindex="-1"
        :class="NumberInputStepperClass"
        @click="adjust(-1)"
      >
        <Icon :icon="Minus" :size="14" />
      </button>
      <button
        type="button"
        :disabled="control.isInactive"
        :aria-label="props.incrementLabel"
        tabindex="-1"
        :class="NumberInputStepperClass"
        @click="adjust(1)"
      >
        <Icon :icon="Plus" :size="14" />
      </button>
    </div>
  </div>
</template>

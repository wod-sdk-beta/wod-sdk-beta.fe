<script lang="ts">
import { Size } from '../../../foundation/styles';
import type { NativeInputAttributes } from '../NativeControlAttributes';
import type { InputSize } from '../InputStyles';

/** Defines props for the password field. */
export interface PasswordInputProps extends /* @vue-ignore */ NativeInputAttributes {
  /** The control size. */
  readonly size?: InputSize;

  /** Shows the reveal button. Default `true`. */
  readonly showToggle?: boolean;

  /** The toggle's name while the password is hidden. Default `"Show password"`, localized. */
  readonly revealLabel?: string;

  /** The toggle's name while the password is visible. Default `"Hide password"`, localized. */
  readonly concealLabel?: string;

  /** The value, controlled. The `v-model` binding target. */
  readonly modelValue?: string;

  /** The initial value when uncontrolled. */
  readonly defaultValue?: string;

  /** The autofill hint. Default `current-password`. */
  readonly autocomplete?: string;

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
import { Eye, EyeOff } from 'lucide-vue-next';
import { useLocaleDefaults } from '../../../foundation/i18n';
import { Icon } from '../../../foundation/icons';
import { useControlled } from '../../../foundation/state';
import { cn, useRootAttrs } from '../../../foundation/styles';
import { inputBaseVariants } from '../InputStyles';
import { useFieldControl } from '../UseFieldControl';
import { useNativeFormReset } from '../UseNativeFormReset';
import { passwordInputToggleVariants } from './PasswordInput.variants';

/** Renders a password field with an optional eye button that reveals the typed characters. */
/* `inheritAttrs: false`: `class` lands on the wrapper, every other attribute on the inner `<input>`. */
defineOptions({ name: 'PasswordInput', inheritAttrs: false });

const componentProps = withDefaults(defineProps<PasswordInputProps>(), {
  showToggle: true,
  autocomplete: 'current-password',
  /* Explicit `undefined`: Vue casts an absent boolean prop to `false`, which would shadow the field's flag. */
  isDisabled: undefined,
  isRequired: undefined,
  isReadOnly: undefined,
  isInvalid: undefined,
});

const props = useLocaleDefaults(componentProps, 'PasswordInput', {
  revealLabel: 'Show password',
  concealLabel: 'Hide password',
});

const emit = defineEmits<{
  /** Fires when the reader edits the password. */
  'update:modelValue': [value: string];
}>();

const control = useFieldControl(props, { owned: ['value'] });
const { classes: wrapperClass } = useRootAttrs(() => 'relative');

const controlled = useControlled<string>({
  controlled: () => props.modelValue,
  default: () => props.defaultValue ?? '',
  onChange: (next) => emit('update:modelValue', next),
});
const value = controlled.value;

const input = useTemplateRef<HTMLInputElement>('input');
const isVisible = ref(false);

const inputType = computed(() => (isVisible.value ? 'text' : 'password'));
const toggleLabel = computed(() => (isVisible.value ? props.concealLabel : props.revealLabel));
const toggleIcon = computed(() => (isVisible.value ? EyeOff : Eye));
const toggleClass = computed(() => passwordInputToggleVariants({ hasHitArea: props.size !== Size.Xs }));

/* Under a coarse pointer the text stops short of the toggle's hit area (`pe-11`), except in the `xs` field. */
const inputClass = computed(() =>
  cn(
    inputBaseVariants({ size: props.size, state: control.state }),
    props.showToggle && 'pe-10',
    props.showToggle && props.size !== Size.Xs && 'pointer-coarse:pe-11',
  ),
);

useNativeFormReset(input, controlled.reset, () => {
  if (input.value) input.value.value = value.value;
});

function onInput(event: Event): void {
  if ((event as InputEvent).isComposing) return;
  controlled.setValue((event.target as HTMLInputElement).value);
}

function toggle(): void {
  isVisible.value = !isVisible.value;
}

/** The rendered `<input>`. */
defineExpose({ el: input });
</script>

<template>
  <div :class="wrapperClass">
    <input
      ref="input"
      :type="inputType"
      :autocomplete="props.autocomplete"
      :spellcheck="false"
      :value="value"
      v-bind="control.inputAttrs"
      :class="inputClass"
      @input="onInput"
      @compositionend="onInput"
    />
    <button
      v-if="props.showToggle"
      type="button"
      :disabled="control.isDisabled"
      :aria-label="toggleLabel"
      :aria-pressed="isVisible"
      :class="toggleClass"
      @click="toggle"
    >
      <Icon :icon="toggleIcon" :size="16" />
    </button>
  </div>
</template>

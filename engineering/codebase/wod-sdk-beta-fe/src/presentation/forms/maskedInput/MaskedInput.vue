<script lang="ts">
import type { NativeInputAttributes } from '../NativeControlAttributes';
import type { InputSize } from '../InputStyles';

/** Defines props for the masked text field. */
export interface MaskedInputProps extends /* @vue-ignore */ NativeInputAttributes {
  /** The control size. */
  readonly size?: InputSize;

  /** The mask pattern. `#` = digit, `A` = alpha, `*` = alphanumeric, anything else = literal. */
  readonly mask: string;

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
}

/** @internal The characters each mask token takes; any other character of a mask is a literal. */
const TokenRegex: Readonly<Partial<Record<string, RegExp>>> = {
  '#': /[0-9]/,
  A: /[A-Za-z]/,
  '*': /[A-Za-z0-9]/,
};

/** Formats `raw` against `mask`, dropping the characters the mask rejects. */
export function applyMask(raw: string, mask: string): string {
  /* `mask` is required, but Vue only warns on a missing prop: keystrokes then pass through unmasked. */
  if (!mask) return raw;
  let masked = '';
  let next = 0;
  for (const token of mask) {
    const accepted = TokenRegex[token];
    while (accepted && next < raw.length && !accepted.test(raw[next]!)) next += 1;
    if (next >= raw.length) break;
    masked += accepted ? raw[next] : token;
    if (accepted || raw[next] === token) next += 1;
  }
  return masked;
}
</script>

<script setup lang="ts">
import { useTemplateRef } from 'vue';
import { useControlled } from '../../../foundation/state';
import { useRootAttrs } from '../../../foundation/styles';
import { inputBaseVariants } from '../InputStyles';
import { useFieldControl } from '../UseFieldControl';
import { useNativeFormReset } from '../UseNativeFormReset';

/** Renders a text input that reformats typing against a mask: `#` digit, `A` letter, `*` either, else literal. */
/* `inheritAttrs: false`: `class` merges into the input's classes, every other attribute passes through. */
defineOptions({ name: 'MaskedInput', inheritAttrs: false });

const props = withDefaults(defineProps<MaskedInputProps>(), {
  /* Explicit `undefined`: Vue casts an absent boolean prop to `false`, which would shadow the field's flag. */
  isDisabled: undefined,
  isRequired: undefined,
  isReadOnly: undefined,
  isInvalid: undefined,
});

const emit = defineEmits<{
  /** Fires when the reader types and the masked text changes. */
  'update:modelValue': [value: string];
}>();

const control = useFieldControl(props, { owned: ['value'] });
const { classes: rootClass } = useRootAttrs(() => inputBaseVariants({ size: props.size, state: control.state }));

const controlled = useControlled<string>({
  controlled: () => props.modelValue,
  default: () => props.defaultValue ?? '',
  onChange: (next) => emit('update:modelValue', next),
});
const value = controlled.value;

const root = useTemplateRef<HTMLInputElement>('root');

useNativeFormReset(root, controlled.reset, () => {
  if (root.value) root.value.value = value.value;
});

function onInput(event: Event): void {
  if ((event as InputEvent).isComposing) return;
  const input = event.target as HTMLInputElement;
  const typed = input.value;
  const masked = applyMask(typed, props.mask);
  controlled.setValue(masked);
  /* A rejected character or an inserted literal changes the text; keep the caret after the same typed characters. */
  if (input.value !== masked) {
    const caret = applyMask(typed.slice(0, input.selectionStart ?? typed.length), props.mask).length;
    input.value = masked;
    input.setSelectionRange(caret, caret);
  }
}

/** The rendered `<input>`. */
defineExpose({ el: root });
</script>

<template>
  <input
    ref="root"
    type="text"
    :value="value"
    v-bind="control.inputAttrs"
    :class="rootClass"
    @input="onInput"
    @compositionend="onInput"
  />
</template>

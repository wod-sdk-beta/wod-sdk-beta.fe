<script lang="ts">
import type { NativeInputAttributes } from '../NativeControlAttributes';
import type { InputSize, InputBorder, InputRing } from '../InputStyles';
import { Shape } from '../../../foundation/styles';

/** Defines props for the hex colour field. */
export interface ColorInputProps extends /* @vue-ignore */ NativeInputAttributes {
  /** The control size. */
  readonly size?: InputSize;

  /** The border weight. */
  readonly border?: InputBorder;

  /** The focus-ring weight. */
  readonly ring?: InputRing;

  /** The committed hex, controlled. The `v-model` binding target. */
  readonly modelValue?: string | null;

  /** The initial hex when uncontrolled. */
  readonly defaultValue?: string | null;

  /** The swatch outline shape shown inside the field. Default `square`. */
  readonly swatchShape?: Extract<Shape, typeof Shape.Square | typeof Shape.Circle>;

  /** Whether a committed hex keeps its alpha channel (`#RRGGBBAA`). */
  readonly hasAlpha?: boolean;

  /** The control's id. Auto-filled from the surrounding field when omitted. */
  readonly id?: string;

  /** The disabled state. Falls back to the surrounding field's `isDisabled`. */
  readonly isDisabled?: boolean;

  /** Keeps the value and refuses changes. Falls back to the surrounding field's `isReadOnly`. */
  readonly isReadOnly?: boolean;

  /** The required state. Falls back to the surrounding field's `isRequired`. */
  readonly isRequired?: boolean;

  /** Draws the invalid surface and sets `aria-invalid`. Falls back to the surrounding field's `isInvalid`. */
  readonly isInvalid?: boolean;
}

/** @internal The swatch of a field that holds no colour. */
const Transparent = '#00000000';
</script>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';
import { ColorExtensions } from '../../../domain/color';
import { useControlled } from '../../../foundation/state';
import { Size, useRootAttrs } from '../../../foundation/styles';
import ColorSwatchPreview from '../../display/colorSwatchPreview/ColorSwatchPreview.vue';
import { inputBaseVariants } from '../InputStyles';
import { useDraftValue } from '../UseDraftValue';
import { useFieldControl } from '../UseFieldControl';
import { useNativeFormReset } from '../UseNativeFormReset';

/** Renders a hex text field with a live swatch, committing on blur or Enter and reverting an unparseable draft. */
defineOptions({ name: 'ColorInput', inheritAttrs: false });

const props = withDefaults(defineProps<ColorInputProps>(), {
  swatchShape: Shape.Square,
  hasAlpha: false,
  /* Explicit `undefined`: Vue casts an absent boolean prop to `false`, which would shadow the field's flag. */
  isDisabled: undefined,
  isReadOnly: undefined,
  isRequired: undefined,
  isInvalid: undefined,
});

const emit = defineEmits<{
  /** Fires when the reader commits a new hex on blur or Enter — the `v-model` half. */
  'update:modelValue': [value: string | null];
}>();

const control = useFieldControl(props, { owned: ['value'] });

const controlled = useControlled<string | null>({
  /* `null` is a committed value ("no colour"): only `undefined` means "not controlled". */
  controlled: () => props.modelValue,
  default: () => props.defaultValue ?? null,
  onChange: (next) => emit('update:modelValue', next),
});

const draft = useDraftValue<string>({
  controlled,
  format: (hex) => hex ?? '',
  parse: (text) => ColorExtensions.formatHex(ColorExtensions.parseHex(text), { hasAlpha: props.hasAlpha }) || null,
  isInactive: () => control.isInactive,
  /* Text that is no hex gives way to the committed one. */
  onInvalid: () => draft.restore(),
});

const swatchColor = computed(() => controlled.value.value ?? Transparent);

/* The field is left to right in every page, swatch and all: right to left a hex would trail its hash. */
const { classes: inputClass } = useRootAttrs(() => [
  inputBaseVariants({ size: props.size, state: control.state, border: props.border, ring: props.ring }),
  'pl-9 font-mono uppercase',
]);

const root = useTemplateRef<HTMLInputElement>('root');

useNativeFormReset(root, draft.reset, () => {
  if (root.value) root.value.value = draft.text;
});

defineExpose({ el: root });
</script>

<template>
  <div dir="ltr" class="relative inline-flex w-full items-stretch">
    <span class="pointer-events-none absolute inset-y-0 left-2 flex items-center">
      <ColorSwatchPreview :color="swatchColor" :size="Size.Sm" :shape="props.swatchShape" />
    </span>
    <input
      ref="root"
      type="text"
      :spellcheck="false"
      autocapitalize="none"
      autocorrect="off"
      :value="draft.text"
      :class="inputClass"
      v-bind="control.inputAttrs"
      @input="draft.onInput"
      @blur="draft.onBlur"
      @keydown="draft.onKeydown"
    />
  </div>
</template>

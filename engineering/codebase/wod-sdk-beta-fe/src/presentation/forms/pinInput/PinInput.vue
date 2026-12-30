<script lang="ts">
import { Size, type ControlSize } from '../../../foundation/styles';
import type { NativeHostAttributes } from '../NativeControlAttributes';

/** Defines the character set a pin-input cell accepts. */
export const PinInputType = {
  /** Refers to digits only (`0-9`). */
  Numeric: 'numeric',
  /** Refers to any single alphanumeric character. */
  Alphanumeric: 'alphanumeric',
} as const;

export type PinInputType = (typeof PinInputType)[keyof typeof PinInputType];

/** Defines props for the row of PIN cells. */
export interface PinInputProps extends /* @vue-ignore */ NativeHostAttributes {
  /** The number of digit cells. Default 6. */
  readonly length?: number;

  /** The value, controlled (full string). The `v-model` binding target. */
  readonly modelValue?: string;

  /** The uncontrolled initial value. */
  readonly defaultValue?: string;

  /** The allowed characters: digits (`numeric`) or any letter or digit (`alphanumeric`). Default `numeric`. */
  readonly type?: PinInputType;

  /** The cell visual size. Default `md`. */
  readonly size?: ControlSize;

  /** The masked mode, which renders each cell as `*` (good for verification codes). */
  readonly isMasked?: boolean;

  /** The first cell's id. Auto-filled from `Field` context when omitted. */
  readonly id?: string;

  /** The hidden input name; the hidden input submits the full string. */
  readonly name?: string;

  /** The disabled state. Falls back to the surrounding field's `isDisabled`. */
  readonly isDisabled?: boolean;

  /** Keeps the value but blocks changes. Falls back to the surrounding field's `isReadOnly`. */
  readonly isReadOnly?: boolean;

  /** Marks the first cell required. Falls back to the surrounding field's `isRequired`. */
  readonly isRequired?: boolean;

  /** Draws the invalid surface and sets `aria-invalid`. Falls back to the surrounding field's `isInvalid`. */
  readonly isInvalid?: boolean;
}

/** @internal Matches one digit. */
const DigitRegex = /^[0-9]$/;

/** @internal Matches one ASCII letter or digit. */
const AlphanumericRegex = /^[A-Za-z0-9]$/;
</script>

<script setup lang="ts">
import { computed, shallowRef, useTemplateRef } from 'vue';
import { isRightToLeft, Key, KeyExtensions } from '../../../foundation/dom';
import { useLocale } from '../../../foundation/i18n';
import { useControlled } from '../../../foundation/state';
import { cn, useRootAttrs } from '../../../foundation/styles';
import HiddenFormInput from '../HiddenFormInput.vue';
import { inputBaseVariants } from '../InputStyles';
import { useFieldControl } from '../UseFieldControl';
import { useNativeFormReset, type FormElementHandle } from '../UseNativeFormReset';
import { PinInputCellSizeClass } from './PinInput.variants';

/** Renders a row of single-character PIN cells with auto-advance, paste-spread and backspace-to-previous. */
/* `inheritAttrs: false`: `class` and every other attribute land on the wrapper, `aria-describedby` on a cell. */
defineOptions({ name: 'PinInput', inheritAttrs: false });

const props = withDefaults(defineProps<PinInputProps>(), {
  length: 6,
  type: PinInputType.Numeric,
  size: Size.Md,
  /* Explicit `undefined`: Vue casts an absent boolean prop to `false`, which would shadow the field's flag. */
  isMasked: undefined,
  isDisabled: undefined,
  isReadOnly: undefined,
  isRequired: undefined,
  isInvalid: undefined,
});

const emit = defineEmits<{
  /** Fires when the reader types, pastes or deletes a character. */
  'update:modelValue': [value: string];
  /** Fires when the reader fills the final cell, carrying the complete code. */
  complete: [value: string];
}>();

const locale = useLocale();
const control = useFieldControl(props, { owned: ['form'] });
const { classes: rootClass } = useRootAttrs(() => 'inline-flex gap-2');

const controlled = useControlled<string>({
  controlled: () => props.modelValue,
  default: () => props.defaultValue ?? '',
  onChange: (next) => emit('update:modelValue', next),
});
const code = controlled.value;

/** The cells as the reader left them: the code alone would move the characters behind an emptied cell forward. */
const typed = shallowRef<ReadonlyArray<string>>([]);
const cells = computed(() => toCells(typed.value.join('') === code.value ? typed.value : code.value));

const root = useTemplateRef<HTMLDivElement>('root');
const formInput = useTemplateRef<FormElementHandle>('formInput');
const formResetRevision = useNativeFormReset(formInput, () => {
  typed.value = [];
  controlled.reset();
});

/** @internal The cell elements by position, filled by the template ref. */
const inputs: Array<HTMLInputElement | null> = [];

const cellClass = computed(() =>
  cn(inputBaseVariants({ state: control.state }), 'text-center font-medium', PinInputCellSizeClass[props.size]),
);
const cellType = computed(() => (props.isMasked ? 'password' : 'text'));
const inputMode = computed(() => (props.type === PinInputType.Numeric ? 'numeric' : 'text'));

/** Lays characters over the cells, an empty one for each cell without any. */
function toCells(value: string | ReadonlyArray<string>): ReadonlyArray<string> {
  return Array.from({ length: props.length }, (_, index) => value[index] ?? '');
}

function setCellRef(element: unknown, index: number): void {
  inputs[index] = element instanceof HTMLInputElement ? element : null;
}

function isAllowed(character: string): boolean {
  return (props.type === PinInputType.Numeric ? DigitRegex : AlphanumericRegex).test(character);
}

function update(next: ReadonlyArray<string>): void {
  if (control.isInactive) return;
  const nextCode = next.join('');
  typed.value = next;
  controlled.setValue(nextCode);
  if (next.every(Boolean)) emit('complete', nextCode);
}

/** Spreads a whole code over the cells, from the first: what a paste does, and what an autofill does to one cell. */
function spread(text: string): boolean {
  const filtered = text.replace(/\s+/g, '').split('').filter(isAllowed).join('');
  if (!filtered) return false;
  update(toCells(filtered));
  inputs[Math.min(filtered.length, props.length - 1)]?.focus();
  return true;
}

function onCellInput(index: number, event: Event): void {
  const cell = event.target as HTMLInputElement;
  if (control.isInactive) {
    cell.value = cells.value[index] ?? '';
    return;
  }
  /* A cell holds one character (`maxlength`), so a longer value is a one-time code an autofill dropped in. */
  if (cell.value.length > 1) {
    if (!spread(cell.value)) cell.value = cells.value[index] ?? '';
    return;
  }
  const character = cell.value;
  if (character && !isAllowed(character)) {
    /* The rejected character stays out of the cell, so the screen shows what the model holds. */
    cell.value = cells.value[index] ?? '';
    return;
  }
  const next = cells.value.slice();
  next[index] = character;
  update(next);
  if (character && index < props.length - 1) inputs[index + 1]?.focus();
}

function onCellKeydown(index: number, event: KeyboardEvent): void {
  if (event.defaultPrevented) return;
  const { next, previous } = KeyExtensions.inlineKeys(isRightToLeft(root.value));
  if (event.key === Key.Backspace && !cells.value[index] && index > 0) {
    inputs[index - 1]?.focus();
  } else if (event.key === previous && index > 0) {
    event.preventDefault();
    inputs[index - 1]?.focus();
  } else if (event.key === next && index < props.length - 1) {
    event.preventDefault();
    inputs[index + 1]?.focus();
  }
}

function onPaste(event: ClipboardEvent): void {
  if (event.defaultPrevented || control.isInactive) return;
  if (spread(event.clipboardData?.getData('text') ?? '')) event.preventDefault();
}

/* Each cell is named by its position, so a reader hears which digit it is; the `Field` label names the group. */
function cellLabel(index: number): string {
  return props.type === PinInputType.Numeric
    ? locale.t('PinInput.digit', { index: index + 1, length: props.length }, 'Digit {index} of {length}')
    : locale.t('PinInput.character', { index: index + 1, length: props.length }, 'Character {index} of {length}');
}

/** The rendered wrapper. */
defineExpose({ el: root });
</script>

<template>
  <div
    :key="formResetRevision"
    ref="root"
    role="group"
    :aria-labelledby="control.labelledBy"
    :class="rootClass"
    v-bind="control.passthroughAttrs"
  >
    <!-- Keyed on the position: the cells never reorder, and a PIN repeats characters freely. -->
    <input
      v-for="(character, index) in cells"
      :key="index"
      :ref="(element) => setCellRef(element, index)"
      :type="cellType"
      :inputmode="inputMode"
      :aria-label="cellLabel(index)"
      :id="index === 0 ? control.id : undefined"
      :aria-describedby="index === 0 ? control.describedBy : undefined"
      :aria-required="index === 0 ? control.isRequired || undefined : undefined"
      :aria-invalid="control.isInvalid || undefined"
      autocomplete="one-time-code"
      :maxlength="1"
      :disabled="control.isDisabled"
      :readonly="control.isReadOnly"
      :value="character"
      :class="cellClass"
      @input="onCellInput(index, $event)"
      @keydown="onCellKeydown(index, $event)"
      @paste="onPaste"
    />
    <HiddenFormInput ref="formInput" :control="control" :name="props.name" :value="code" />
  </div>
</template>

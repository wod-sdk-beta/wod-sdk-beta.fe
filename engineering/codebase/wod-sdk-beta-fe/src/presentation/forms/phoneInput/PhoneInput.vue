<script lang="ts">
import type { NativeInputAttributes } from '../NativeControlAttributes';

/** Defines props for the phone field with a country select. */
export interface PhoneInputProps extends /* @vue-ignore */ NativeInputAttributes {
  /** The E.164 value, controlled. The `v-model` binding target. */
  readonly modelValue?: string;

  /** The initial E.164 value when uncontrolled. */
  readonly defaultValue?: string;

  /** The ISO code selected before the value carries a recognisable dial prefix. Default `US`. */
  readonly defaultCountry?: string;

  /** The ISO codes the reader may pick, in display order; unknown codes are ignored. Default every known country. */
  readonly countries?: ReadonlyArray<string>;

  /** The number field's id. Auto-filled from `Field` context when omitted. */
  readonly id?: string;

  /** The disabled state. Falls back to the surrounding field's `isDisabled`. */
  readonly isDisabled?: boolean;

  /** The read-only state. Falls back to the surrounding field's `isReadOnly`. */
  readonly isReadOnly?: boolean;

  /** Marks the number field required. Falls back to the surrounding field's `isRequired`. */
  readonly isRequired?: boolean;

  /** Draws the invalid surface and sets `aria-invalid`. Falls back to the surrounding field's `isInvalid`. */
  readonly isInvalid?: boolean;

  /** The national-number placeholder. Default the country's mask with zeros (`00 000 00 00`), none without a mask. */
  readonly placeholder?: string;

  /** The hidden input name; the hidden input emits the full E.164 value. */
  readonly name?: string;
}

/** @internal The input types that may replace the text with a full `+…` number (autofill, drop, paste). */
const ReplacementInputTypes: ReadonlySet<string | undefined> = new Set([
  undefined,
  'insertReplacementText',
  'insertFromDrop',
  'insertFromPaste',
]);
</script>

<script setup lang="ts">
import { computed, ref, useTemplateRef } from 'vue';
import { AriaAttribute } from '../../../foundation/dom';
import { useLocale } from '../../../foundation/i18n';
import { PhoneFormats, PhoneNumberExtensions } from '../../../foundation/phone';
import { useControlled } from '../../../foundation/state';
import { useRootAttrs } from '../../../foundation/styles';
import { frameRingVariants } from '../FrameRingStyles';
import HiddenFormInput from '../HiddenFormInput.vue';
import { useFieldControl } from '../UseFieldControl';
import { useNativeFormReset, type FormElementHandle } from '../UseNativeFormReset';
import {
  PhoneInputFieldClass,
  phoneInputCountryVariants,
  phoneInputFrameVariants,
  phoneInputPrefixVariants,
} from './PhoneInput.variants';

/** Renders a country dial-code select beside a national-number field, emitting one E.164 string. */
/* `inheritAttrs: false`: `class` and attributes land on the frame, a caller's name and description on the field. */
defineOptions({ name: 'PhoneInput', inheritAttrs: false });

const props = withDefaults(defineProps<PhoneInputProps>(), {
  defaultCountry: 'US',
  placeholder: undefined,
  /* Explicit `undefined`: `useControlled` keys on it, and Vue casts an absent boolean prop to `false`. */
  modelValue: undefined,
  isDisabled: undefined,
  isReadOnly: undefined,
  isRequired: undefined,
  isInvalid: undefined,
});

const emit = defineEmits<{
  /** Fires when the reader edits the number or switches country. */
  'update:modelValue': [e164: string];
  /** Fires when focus enters the control from outside it — the country select or the number field. */
  focus: [event: FocusEvent];
  /** Fires when focus leaves the whole control; moving between the country select and the number field stays inside. */
  blur: [event: FocusEvent];
}>();

const locale = useLocale();
const control = useFieldControl(props, { owned: ['form', AriaAttribute.Label, AriaAttribute.LabelledBy] });

const controlled = useControlled<string>({
  controlled: () => props.modelValue,
  default: () => props.defaultValue ?? '',
  onChange: (next) => emit('update:modelValue', next),
});
const e164 = controlled.value;

const allowed = computed(() => PhoneNumberExtensions.resolveCountries(props.countries));
/* The fallback must be selectable: a `defaultCountry` outside the list gives way to the first allowed country. */
const fallbackIso = computed(
  () => allowed.value.find((c) => c.iso === props.defaultCountry)?.iso ?? allowed.value[0]!.iso,
);

/* The ISO code is state: a shared dial code (+1 US / CA) cannot be read back from the value alone. */
const selectedIso = ref(fallbackIso.value);

/* A value whose dial prefix is outside the list matches no allowed country: its digits stay, under the fallback. */
const split = computed(() => {
  const selected = allowed.value.find((c) => c.iso === selectedIso.value);
  if (selected && (!e164.value || e164.value.startsWith(selected.dial))) {
    return {
      iso: selected.iso,
      national: PhoneNumberExtensions.digitsOf(e164.value.slice(selected.dial.length)),
    };
  }
  return PhoneNumberExtensions.split(e164.value, allowed.value, fallbackIso.value);
});

const iso = computed(() => split.value.iso);
const national = computed(() => split.value.national);
const country = computed(() => allowed.value.find((c) => c.iso === iso.value) ?? allowed.value[0]!);
const format = computed(() => PhoneNumberExtensions.formatOf(country.value));
/* A value under a dial code outside `countries` shows bare digits: the country's mask would misread them. */
const isForeign = computed(() => e164.value !== '' && !e164.value.startsWith(country.value.dial));
const displayed = computed(() =>
  isForeign.value ? national.value : PhoneNumberExtensions.formatNational(national.value, format.value),
);
const placeholderText = computed(() => {
  if (props.placeholder !== undefined) return props.placeholder;
  const mask = PhoneFormats[country.value.iso]?.mask;
  return mask ? mask.replace(/X/g, '0') : undefined;
});

/* A dial code alone is no number: with no national digits the value is empty; `selectedIso` keeps the country. */
function e164For(dial: string, digits: string): string {
  return digits ? `${dial}${digits}` : '';
}

function setCountry(event: Event): void {
  const nextIso = (event.target as HTMLSelectElement).value;
  const next = allowed.value.find((c) => c.iso === nextIso) ?? country.value;
  selectedIso.value = next.iso;
  const nextValue = e164For(next.dial, national.value);
  if (nextValue !== e164.value) controlled.setValue(nextValue);
}

function setDigits(digits: string): void {
  /* Deriving the country before the write keeps a shared dial code (+1 US / CA) on the reader's pick. */
  selectedIso.value = country.value.iso;
  const nextValue = e164For(country.value.dial, digits);
  if (nextValue !== e164.value) controlled.setValue(nextValue);
}

/* A `+…` number replaces the whole field; its text is computed here, ahead of a controlled parent's render. */
function setInternational(text: string): string {
  const parsed = PhoneNumberExtensions.parseInternational(text, allowed.value, country.value.iso);
  if (parsed.country) {
    const max = PhoneNumberExtensions.lengthOf(parsed.country).max;
    const digits = parsed.e164.slice(parsed.country.dial.length, parsed.country.dial.length + max);
    selectedIso.value = parsed.country.iso;
    const nextValue = e164For(parsed.country.dial, digits);
    if (nextValue !== e164.value) controlled.setValue(nextValue);
    return PhoneNumberExtensions.formatNational(digits, PhoneNumberExtensions.formatOf(parsed.country));
  }

  const nextValue = parsed.e164.length > 1 ? parsed.e164 : '';
  if (nextValue !== e164.value) controlled.setValue(nextValue);
  return nextValue.slice(1);
}

/* Rewritten in place, since a rejected character changes no state; the caret goes back after its digit. */
function setNational(event: Event): void {
  const field = event.target as HTMLInputElement;
  const inputEvent = event as InputEvent;
  if (inputEvent.isComposing) return;

  if (ReplacementInputTypes.has(inputEvent.inputType) && field.value.trimStart().startsWith('+')) {
    field.value = setInternational(field.value);
    placeCaret(field, field.value.length);
    return;
  }

  const edit = PhoneNumberExtensions.editNational({
    text: field.value,
    caret: field.selectionStart ?? field.value.length,
    previousDigits: national.value,
    inputType: inputEvent.inputType,
    format: format.value,
  });
  field.value = edit.text;
  placeCaret(field, edit.caret);
  setDigits(edit.digits);
}

/* A `+…` paste is international; a pasted dial code and full number loses the code; any other inserts digits. */
function pasteNational(event: ClipboardEvent): void {
  const text = event.clipboardData?.getData('text') ?? '';
  const field = event.target as HTMLInputElement;
  if (text.trimStart().startsWith('+')) {
    event.preventDefault();
    field.value = setInternational(text);
    placeCaret(field, field.value.length);
    return;
  }

  const digits = PhoneNumberExtensions.digitsOf(text);
  const stripped = PhoneNumberExtensions.withoutDialCode(digits, country.value);
  if (stripped === digits) return;
  event.preventDefault();
  setDigits(stripped);
  field.value = PhoneNumberExtensions.formatNational(stripped, format.value);
  placeCaret(field, field.value.length);
}

function placeCaret(field: HTMLInputElement, caret: number): void {
  if (field.ownerDocument.activeElement === field) field.setSelectionRange(caret, caret);
}

/* The composite has one focus: a move between its parts is skipped, and a `null` target counts as outside. */
function isInside(event: FocusEvent): boolean {
  const root = event.currentTarget as HTMLElement;
  return event.relatedTarget instanceof Node && root.contains(event.relatedTarget);
}

function onFocusin(event: FocusEvent): void {
  if (!isInside(event)) emit('focus', event);
}

function onFocusout(event: FocusEvent): void {
  if (!isInside(event)) emit('blur', event);
}

const { classes: frameClass } = useRootAttrs(() => [
  phoneInputFrameVariants({
    isInvalid: control.isInvalid,
    isDisabled: control.isDisabled,
    isReadOnly: control.isReadOnly,
  }),
  frameRingVariants({ isInvalid: control.isInvalid, isReadOnly: control.isReadOnly }),
]);
const countryClass = computed(() => phoneInputCountryVariants({ isReadOnly: control.isReadOnly }));
/* One allowed country leaves nothing to pick: its flag and dial code sit in the select's place as plain text. */
const prefixClass = computed(() => phoneInputPrefixVariants({ isReadOnly: control.isReadOnly }));

const input = useTemplateRef<HTMLInputElement>('input');
const formInput = useTemplateRef<FormElementHandle>('formInput');
const formResetRevision = useNativeFormReset(formInput, () => {
  selectedIso.value = fallbackIso.value;
  controlled.reset();
});

/** The rendered number field. */
defineExpose({ el: input });
</script>

<template>
  <div
    :key="formResetRevision"
    :data-readonly="control.isReadOnly || undefined"
    :class="frameClass"
    v-bind="control.passthroughAttrs"
    @focusin="onFocusin"
    @focusout="onFocusout"
  >
    <span v-if="allowed.length === 1" :class="prefixClass">{{ country.flag }} {{ country.dial }}</span>
    <select
      v-else
      :aria-label="locale.t('PhoneInput.country', undefined, 'Country')"
      :value="iso"
      :disabled="control.isInactive"
      :class="countryClass"
      :style="{ minWidth: '90px' }"
      @change="setCountry"
    >
      <option v-for="c in allowed" :key="c.iso" :value="c.iso">{{ c.flag }} {{ c.dial }}</option>
    </select>
    <input
      ref="input"
      type="tel"
      inputmode="tel"
      autocomplete="tel-national"
      dir="ltr"
      :id="control.id"
      :value="displayed"
      :placeholder="placeholderText"
      :disabled="control.isDisabled"
      :readonly="control.isReadOnly"
      :aria-label="control.ariaLabel"
      :aria-labelledby="control.labelledBy"
      :aria-invalid="control.isInvalid || undefined"
      :aria-describedby="control.describedBy"
      :aria-required="control.isRequired || undefined"
      :class="PhoneInputFieldClass"
      @input="setNational"
      @paste="pasteNational"
    />
    <HiddenFormInput ref="formInput" :control="control" :name="props.name" :value="e164" />
  </div>
</template>

<script lang="ts">
import type { Hsv } from '../../../domain/color';
import { Size } from '../../../foundation/styles';
import type { NativeTriggerAttributes } from '../NativeElementAttributes';

/** Defines which built-in trigger a color picker renders. */
export const ColorPickerTriggerVariant = {
  /** Refers to a swatch plus hex-value text in a framed button. */
  Full: 'full',
  /** Refers to a bare interactive swatch, no text. */
  Swatch: 'swatch',
  /** Refers to hex-value text only, no swatch. */
  Value: 'value',
} as const;

export type ColorPickerTriggerVariant = (typeof ColorPickerTriggerVariant)[keyof typeof ColorPickerTriggerVariant];

/** Defines props for the colour picker. */
export interface ColorPickerProps extends /* @vue-ignore */ NativeTriggerAttributes {
  /** The selected hex, controlled. The `v-model` binding target. */
  readonly modelValue?: string | null;

  /** The initial hex when uncontrolled. Default `#3b82f6`. */
  readonly defaultValue?: string | null;

  /** Whether the committed hex keeps its alpha channel, and the alpha slider renders. */
  readonly hasAlpha?: boolean;

  /** The preset palette rendered under the panel; omitted or empty hides the row. */
  readonly presets?: ReadonlyArray<string>;

  /** The size step the built-in trigger's swatch renders at. Default `md`. */
  readonly triggerSize?: Exclude<Size, typeof Size.Xl>;

  /** The built-in trigger to render, ignored when the `trigger` slot is filled. Default `full`. */
  readonly triggerVariant?: ColorPickerTriggerVariant;

  /** The disabled state. Falls back to the surrounding field's `isDisabled`. */
  readonly isDisabled?: boolean;

  /** Keeps the colour and refuses changes. Falls back to the surrounding field's `isReadOnly`. */
  readonly isReadOnly?: boolean;

  /** The hidden input's name, which submits the hex. */
  readonly name?: string;

  /** The trigger's id. Auto-filled from the surrounding field when omitted. */
  readonly id?: string;
}

/** @internal The panel's geometry while no parseable colour is committed. */
const FallbackHsv: Hsv = { h: 217, s: 0.91, v: 0.96, a: 1 };
</script>

<script setup lang="ts">
import { computed, nextTick, shallowRef, useTemplateRef, watch } from 'vue';
import { ColorExtensions } from '../../../domain/color';
import { dataAttr, useHasSlot } from '../../../foundation/dom';
import { useLocale } from '../../../foundation/i18n';
import { useControlled } from '../../../foundation/state';
import { useRootAttrs } from '../../../foundation/styles';
import ColorSwatchPreview from '../../display/colorSwatchPreview/ColorSwatchPreview.vue';
import { Popover, PopoverContent, PopoverTrigger } from '../../overlays';
import ColorArea from '../colorArea/ColorArea.vue';
import ColorInput from '../colorInput/ColorInput.vue';
import { ColorChannel } from '../colorSliderInput/ColorChannel';
import ColorSliderInput from '../colorSliderInput/ColorSliderInput.vue';
import ColorSwatchPicker from '../colorSwatchPicker/ColorSwatchPicker.vue';
import HiddenFormInput from '../HiddenFormInput.vue';
import PickerTrigger from '../PickerTrigger.vue';
import ReadOnlyHint from '../ReadOnlyHint.vue';
import { useFieldControl } from '../UseFieldControl';
import { isolateFieldWiring } from '../UseFieldWiring';
import { useNativeFormReset, type FormElementHandle } from '../UseNativeFormReset';
import { colorPickerVariants } from './ColorPicker.variants';

/** Renders a trigger opening a panel with a saturation/value area, hue and alpha sliders, a hex field and presets. */
defineOptions({ name: 'ColorPicker', inheritAttrs: false });

const props = withDefaults(defineProps<ColorPickerProps>(), {
  defaultValue: '#3b82f6',
  hasAlpha: false,
  triggerSize: Size.Md,
  triggerVariant: ColorPickerTriggerVariant.Full,
  /* Explicit `undefined`: Vue casts an absent boolean prop to `false`, which would shadow the field's flag. */
  isDisabled: undefined,
  isReadOnly: undefined,
});

const emit = defineEmits<{
  /** Fires when the reader commits a colour from the panel or the preset row — the `v-model` half. */
  'update:modelValue': [value: string | null];
}>();

defineSlots<{
  /** A custom trigger: one focusable element, which takes the popover wiring and the read-only marks only. */
  trigger?(): unknown;
}>();

const locale = useLocale();
const control = useFieldControl(props, { owned: ['form'], hasReadOnlyHint: true });
/* The trigger is the field's control; the panel's widgets are its parts and take only its locks. */
isolateFieldWiring(control);

/** The name of a built-in trigger nothing else names. */
const fallbackName = computed(() =>
  control.ariaLabel || control.labelledBy
    ? {}
    : { 'aria-label': locale.t('ColorPicker.pickAColor', undefined, 'Pick a color') },
);

const controlled = useControlled<string | null>({
  /* `null` is a committed value ("no colour"): only `undefined` means "not controlled". */
  controlled: () => props.modelValue,
  default: () => props.defaultValue ?? null,
  onChange: (next) => emit('update:modelValue', next),
});

const hex = controlled.value;

/* The panel keeps its own HSV beside the hex, so hue survives a pass through a grey. */
const hsv = shallowRef<Hsv>(ColorExtensions.parseColorToHsv(hex.value) ?? FallbackHsv);

/* A cleared colour leaves the panel where it was, so the reader can go on from there. */
watch([hex, () => props.hasAlpha], () => {
  if (hex.value !== null) settle();
});

/** Writes a colour the way the picker commits it. */
function toHex(color: Hsv): string {
  return ColorExtensions.hsvToHex(color, { hasAlpha: props.hasAlpha });
}

/** Brings the panel onto the held colour, unless it already draws it; a grey, which has no hue, keeps the panel's. */
function settle(): void {
  const held = ColorExtensions.parseColorToHsv(hex.value) ?? FallbackHsv;
  if (toHex(held) !== toHex(hsv.value)) hsv.value = held.s === 0 ? { ...held, h: hsv.value.h } : held;
}

function updateHsv(patch: Partial<Hsv>): void {
  if (control.isInactive) return;
  const before = toHex(hsv.value);
  hsv.value = { ...hsv.value, ...patch };
  const next = toHex(hsv.value);
  if (next !== before || hex.value === null) controlled.setValue(next);
  /* An owner that declines the colour renders no change, so the panel is put back by hand. */
  void nextTick(settle);
}

function pick(next: string | null): void {
  if (!control.isInactive) controlled.setValue(next);
}

/* `ColorSwatchPreview` renders a `<button>` only with a click listener; the popover's own is merged onto it. */
function noop(): void {}

/** A read-only custom trigger stays focusable: `PopoverTrigger` skips a click its caller prevented. */
function onTriggerClick(event: MouseEvent): void {
  if (control.isReadOnly) event.preventDefault();
}

const hasCustomTrigger = useHasSlot('trigger');
const swatchColor = computed(() => hex.value ?? '#00000000');

const styles = colorPickerVariants();
const { classes: framedClass } = useRootAttrs(() => styles.framedTrigger());
const { classes: swatchClass } = useRootAttrs(() => styles.swatchTrigger());

const trigger = useTemplateRef<{ el: HTMLElement | null }>('trigger');

const formInput = useTemplateRef<FormElementHandle>('formInput');
const formResetRevision = useNativeFormReset(formInput, controlled.reset);

defineExpose({ el: computed(() => trigger.value?.el ?? null) });
</script>

<template>
  <Popover :key="formResetRevision">
    <template v-if="hasCustomTrigger">
      <PopoverTrigger
        ref="trigger"
        as-child
        :disabled="control.isDisabled"
        :data-readonly="dataAttr(Boolean(control.readOnlyHintId))"
        :aria-describedby="control.readOnlyHintId"
        @click="onTriggerClick"
      >
        <slot name="trigger" />
      </PopoverTrigger>
      <ReadOnlyHint v-if="control.readOnlyHintId" :id="control.readOnlyHintId" />
    </template>

    <PickerTrigger v-else ref="trigger" :control="control" as-child v-bind="fallbackName">
      <ColorSwatchPreview
        v-if="props.triggerVariant === ColorPickerTriggerVariant.Swatch"
        :color="swatchColor"
        :size="props.triggerSize"
        :is-disabled="control.isDisabled"
        :class="swatchClass"
        @click="noop"
      />
      <button v-else type="button" :class="framedClass">
        <ColorSwatchPreview
          v-if="props.triggerVariant === ColorPickerTriggerVariant.Full"
          :color="swatchColor"
          :size="props.triggerSize"
        />
        <span dir="ltr" class="font-mono uppercase">{{ hex ?? '—' }}</span>
      </button>
    </PickerTrigger>

    <PopoverContent
      :aria-label="locale.t('ColorPicker.colorPicker', undefined, 'Color picker')"
      :class="styles.panel()"
    >
      <ColorArea
        :hue="hsv.h"
        :saturation="hsv.s"
        :value="hsv.v"
        @update:saturation="(s) => updateHsv({ s })"
        @update:value="(v) => updateHsv({ v })"
      />
      <ColorSliderInput
        :channel="ColorChannel.Hue"
        :model-value="hsv.h"
        :aria-label="locale.t('ColorPicker.hue', undefined, 'Hue')"
        @update:model-value="(h) => updateHsv({ h })"
      />
      <ColorSliderInput
        v-if="props.hasAlpha"
        :channel="ColorChannel.Alpha"
        :model-value="hsv.a ?? 1"
        :color="hsv"
        :aria-label="locale.t('ColorPicker.alpha', undefined, 'Alpha')"
        @update:model-value="(a) => updateHsv({ a })"
      />
      <ColorInput
        :aria-label="locale.t('ColorPicker.hexColor', undefined, 'Hex color')"
        :model-value="hex"
        :has-alpha="props.hasAlpha"
        @update:model-value="pick"
      />
      <ColorSwatchPicker
        v-if="props.presets?.length"
        :colors="props.presets"
        :model-value="hex"
        :swatch-size="Size.Sm"
        @update:model-value="pick"
      />
    </PopoverContent>

    <HiddenFormInput ref="formInput" :control="control" :name="props.name" :value="hex ?? ''" />
  </Popover>
</template>

<script lang="ts">
import { ColorExtensions } from '../../../domain/color';
import { ColorChannel } from '../colorSliderInput/ColorChannel';
import type { NativeHostAttributes } from '../NativeControlAttributes';

/** Defines props for the saturation and brightness square. */
export interface ColorAreaProps extends /* @vue-ignore */ NativeHostAttributes {
  /** The hue the square is tinted with, 0–360. Default 0. */
  readonly hue?: number;

  /** The saturation, controlled, 0–1. The `v-model:saturation` binding target. */
  readonly saturation?: number;

  /** The initial saturation when uncontrolled. Default 1. */
  readonly defaultSaturation?: number;

  /** The brightness, controlled, 0–1. The `v-model:value` binding target. */
  readonly value?: number;

  /** The initial brightness when uncontrolled. Default 1. */
  readonly defaultValue?: number;

  /** The arrow-key step; Shift and the Page keys move ten times as far. Default 0.01. */
  readonly step?: number;

  /** The control's id. Auto-filled from the surrounding field when omitted. */
  readonly id?: string;

  /** The disabled state. Falls back to the surrounding field's `isDisabled`. */
  readonly isDisabled?: boolean;

  /** Keeps both values and refuses changes. Falls back to the surrounding field's `isReadOnly`. */
  readonly isReadOnly?: boolean;

  /** The hidden inputs' shared name, which submits the saturation, then the brightness. */
  readonly name?: string;
}

/** @internal The step that stands in for one that is no positive number. */
const DefaultStep = 0.01;

/** @internal How many steps Shift and the Page keys move. */
const PageStepFactor = 10;

/** @internal One axis of the square. */
type AreaAxis = Extract<ColorChannel, typeof ColorChannel.Saturation | typeof ColorChannel.Value>;
</script>

<script setup lang="ts">
import { computed, useTemplateRef, type StyleValue } from 'vue';
import { dataAttr, KeyExtensions } from '../../../foundation/dom';
import { useLocale } from '../../../foundation/i18n';
import { NumberExtensions } from '../../../foundation/numbers/NumberExtensions';
import { useControlled } from '../../../foundation/state';
import { useRootAttrs } from '../../../foundation/styles';
import HiddenFormInput from '../HiddenFormInput.vue';
import { SliderKeyExtensions } from '../SliderKeyExtensions';
import { useFieldControl } from '../UseFieldControl';
import { useNativeFormReset, type FormElementHandle } from '../UseNativeFormReset';
import { useTrackDrag } from '../UseTrackDrag';
import { colorAreaVariants } from './ColorArea.variants';

/** Renders a saturation and brightness square, dragged or stepped as one slider per axis. */
defineOptions({ name: 'ColorArea', inheritAttrs: false });

const props = withDefaults(defineProps<ColorAreaProps>(), {
  hue: 0,
  step: DefaultStep,
  saturation: undefined,
  value: undefined,
  /* Explicit `undefined`: Vue casts an absent boolean prop to `false`, which would shadow the field's flag. */
  isDisabled: undefined,
  isReadOnly: undefined,
});

const emit = defineEmits<{
  /** Fires when a drag or a key moves the saturation — the `v-model:saturation` half. */
  'update:saturation': [value: number];

  /** Fires when a drag or a key moves the brightness — the `v-model:value` half. */
  'update:value': [value: number];
}>();

const locale = useLocale();
const control = useFieldControl(props, { owned: ['form', 'aria-label', 'aria-labelledby'] });

const saturationState = useControlled<number>({
  controlled: () => props.saturation,
  default: () => props.defaultSaturation ?? 1,
  onChange: (next) => emit('update:saturation', next),
});
const brightnessState = useControlled<number>({
  controlled: () => props.value,
  default: () => props.defaultValue ?? 1,
  onChange: (next) => emit('update:value', next),
});

const shownSaturation = computed(() => NumberExtensions.clampFraction(saturationState.value.value));
const shownBrightness = computed(() => NumberExtensions.clampFraction(brightnessState.value.value));

const square = useTemplateRef<HTMLDivElement>('square');

const drag = useTrackDrag({
  el: square,
  isInactive: () => control.isInactive,
  onStart: () => square.value?.querySelector<HTMLElement>('[role=slider]')?.focus({ preventScroll: true }),
  /* An axis that stays where it was is not reported. */
  onMove: ({ x, y }) => {
    saturationState.setValue(NumberExtensions.clampFraction(x));
    brightnessState.setValue(NumberExtensions.clampFraction(1 - y));
  },
});

function onAxisKeydown(event: KeyboardEvent, axis: AreaAxis): void {
  if (control.isInactive || KeyExtensions.isComposing(event) || event.defaultPrevented) return;
  const isSaturation = axis === ColorChannel.Saturation;
  const step = Number.isFinite(props.step) && props.step > 0 ? props.step : DefaultStep;
  const next = SliderKeyExtensions.next(event.key, {
    value: isSaturation ? shownSaturation.value : shownBrightness.value,
    min: 0,
    max: 1,
    step,
    largeStep: step * PageStepFactor,
    isShift: event.shiftKey,
  });
  if (next === null) return;
  event.preventDefault();
  (isSaturation ? saturationState : brightnessState).setValue(NumberExtensions.clampFraction(next));
}

const styles = computed(() => colorAreaVariants({ isDisabled: control.isDisabled, isReadOnly: control.isReadOnly }));

const { classes: rootClass } = useRootAttrs(() => styles.value.root());

const squareStyle = computed<StyleValue>(() => ({
  backgroundImage: 'linear-gradient(to bottom, transparent, #000), linear-gradient(to right, #fff, transparent)',
  backgroundColor: `hsl(${props.hue}, 100%, 50%)`,
}));

const handleStyle = computed<StyleValue>(() => ({
  left: `${shownSaturation.value * 100}%`,
  top: `${(1 - shownBrightness.value) * 100}%`,
  backgroundColor: ColorExtensions.hsvToHex({ h: props.hue, s: shownSaturation.value, v: shownBrightness.value }),
}));

/** One entry per hidden slider, the saturation first. */
const axes = computed(() => [
  {
    axis: ColorChannel.Saturation,
    percent: Math.round(shownSaturation.value * 100),
    name: locale.t('ColorArea.saturation', undefined, 'Saturation'),
  },
  {
    axis: ColorChannel.Value,
    percent: Math.round(shownBrightness.value * 100),
    name: locale.t('ColorArea.value', undefined, 'Brightness'),
  },
]);

/** The caller's name, else none while the field's label names the square. */
const ariaLabel = computed(
  () =>
    control.ariaLabel ??
    (control.labelledBy ? undefined : locale.t('ColorArea.label', undefined, 'Saturation and value')),
);

const formInput = useTemplateRef<FormElementHandle>('formInput');
const formResetRevision = useNativeFormReset(formInput, () => {
  saturationState.reset();
  brightnessState.reset();
});

defineExpose({ el: square });
</script>

<template>
  <div
    :key="formResetRevision"
    ref="square"
    role="group"
    :id="control.id"
    :aria-label="ariaLabel"
    :aria-labelledby="control.labelledBy"
    :aria-describedby="control.describedBy"
    :data-invalid="control.isInvalid || undefined"
    :aria-disabled="control.isDisabled || undefined"
    :data-disabled="dataAttr(control.isDisabled)"
    :data-readonly="dataAttr(control.isReadOnly)"
    :data-dragging="dataAttr(drag.isDragging.value)"
    :class="rootClass"
    v-bind="control.passthroughAttrs"
    :style="squareStyle"
    v-on="drag.listeners"
  >
    <div aria-hidden="true" :class="styles.thumb()" :style="handleStyle" />
    <span
      v-for="entry in axes"
      :key="entry.axis"
      role="slider"
      class="sr-only"
      :tabindex="control.isDisabled ? -1 : 0"
      :aria-label="entry.name"
      :aria-valuemin="0"
      :aria-valuemax="100"
      :aria-valuenow="entry.percent"
      :aria-valuetext="`${entry.percent}%`"
      :aria-invalid="control.isInvalid || undefined"
      :aria-disabled="control.isDisabled || undefined"
      :aria-readonly="control.isReadOnly || undefined"
      @keydown="onAxisKeydown($event, entry.axis)"
    />
    <HiddenFormInput
      ref="formInput"
      :control="control"
      :name="props.name"
      :value="[String(shownSaturation), String(shownBrightness)]"
    />
  </div>
</template>

<script lang="ts">
import type { CSSProperties } from 'vue';
import { ColorExtensions, type Hsv } from '../../../domain/color';
import { Key } from '../../../foundation/dom';
import { ColorChannel } from './ColorChannel';
import type { NativeHostAttributes } from '../NativeControlAttributes';

/** Defines props for the one-channel colour slider. */
export interface ColorSliderInputProps extends /* @vue-ignore */ NativeHostAttributes {
  /** The channel the track drives. Default `hue`. */
  readonly channel?: ColorChannel;

  /** The channel value, controlled. The `v-model` binding target. */
  readonly modelValue?: number;

  /** The initial value when uncontrolled. Default 0. */
  readonly defaultValue?: number;

  /** The colour the saturation, value and alpha gradients are built from. */
  readonly color?: Hsv;

  /** The arrow-key step; Shift and the Page keys move ten times as far. Default 1 for hue, else 0.01. */
  readonly step?: number;

  /** The control's id. Auto-filled from the surrounding field when omitted. */
  readonly id?: string;

  /** The disabled state. Falls back to the surrounding field's `isDisabled`. */
  readonly isDisabled?: boolean;

  /** Keeps the value and refuses changes. Falls back to the surrounding field's `isReadOnly`. */
  readonly isReadOnly?: boolean;

  /** The hidden input's name, which submits the channel value. */
  readonly name?: string;
}

/** @internal How many steps Shift and the Page keys move. */
const PageStepFactor = 10;

/** @internal The keys that go to an end of the track, which a hue does not wrap. */
const EndKeys: ReadonlySet<string> = new Set([Key.Home, Key.End]);

/** @internal The hue track: the six primaries and secondaries, back to red. */
const HueGradient =
  'linear-gradient(to right, hsl(0,100%,50%), hsl(60,100%,50%), hsl(120,100%,50%), hsl(180,100%,50%), hsl(240,100%,50%), hsl(300,100%,50%), hsl(360,100%,50%))';

/** @internal The colour the other channels read while the caller names none. */
const DefaultColor: Hsv = { h: 0, s: 1, v: 1 };

/** @internal The pattern under a translucent track. */
const CheckerboardBackground: CSSProperties = {
  backgroundImage:
    'linear-gradient(45deg, #ddd 25%, transparent 25%), linear-gradient(-45deg, #ddd 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #ddd 75%), linear-gradient(-45deg, transparent 75%, #ddd 75%)',
  backgroundSize: '8px 8px',
  backgroundPosition: '0 0, 0 4px, 4px -4px, -4px 0px',
};

/** The gradient a channel's track draws. */
function gradientOf(channel: ColorChannel, color: Hsv): string {
  if (channel === ColorChannel.Hue) return HueGradient;
  const { h, s, v } = color;
  if (channel === ColorChannel.Saturation) {
    const grey = ColorExtensions.hsvToHex({ h, s: 0, v });
    const full = ColorExtensions.hsvToHex({ h, s: 1, v });
    return `linear-gradient(to right, ${grey}, ${full})`;
  }
  if (channel === ColorChannel.Value) {
    return `linear-gradient(to right, #000000, ${ColorExtensions.hsvToHex({ h, s, v: 1 })})`;
  }
  return `linear-gradient(to right, transparent, ${ColorExtensions.hsvToHex({ h, s, v })})`;
}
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
import { colorSliderInputVariants } from './ColorSliderInput.variants';

/** Renders a track for one hue, saturation, value or alpha channel, dragged or stepped as a slider. */
defineOptions({ name: 'ColorSliderInput', inheritAttrs: false });

const props = withDefaults(defineProps<ColorSliderInputProps>(), {
  channel: ColorChannel.Hue,
  modelValue: undefined,
  /* Explicit `undefined`: Vue casts an absent boolean prop to `false`, which would shadow the field's flag. */
  isDisabled: undefined,
  isReadOnly: undefined,
});

const emit = defineEmits<{
  /** Fires when a drag or a key lands the handle on a new channel value — the `v-model` half. */
  'update:modelValue': [value: number];
}>();

const locale = useLocale();
/* The `slider` is the track, not the box that takes the passthrough, so its name is bound on it. */
const control = useFieldControl(props, { owned: ['form', 'aria-label', 'aria-labelledby'] });

const isHue = computed(() => props.channel === ColorChannel.Hue);
const max = computed(() => (isHue.value ? 360 : 1));
const step = computed(() => {
  const asked = props.step;
  if (asked !== undefined && Number.isFinite(asked) && asked > 0) return asked;
  return isHue.value ? 1 : 0.01;
});

const controlled = useControlled<number>({
  controlled: () => props.modelValue,
  default: () => props.defaultValue ?? 0,
  onChange: (next) => emit('update:modelValue', next),
});

/** The value on the track. A hue of 360 stays at the far end rather than wrapping to the near one. */
const value = computed(() => {
  const model = controlled.value.value;
  if (!isHue.value) return NumberExtensions.clampFraction(model);
  return model >= max.value ? max.value : ColorExtensions.clampHue(model);
});

const root = useTemplateRef<HTMLDivElement>('root');
const track = useTemplateRef<HTMLDivElement>('track');

const drag = useTrackDrag({
  el: track,
  isInactive: () => control.isInactive,
  onStart: () => track.value?.focus({ preventScroll: true }),
  onMove: ({ x }) => commit(NumberExtensions.clampFraction(x) * max.value),
});

/** Requests a channel value. */
function commit(next: number): void {
  if (!control.isInactive && Number.isFinite(next)) controlled.setValue(next);
}

/** Brings a stepped value back onto the channel: a hue goes round, a fraction stops at its end. */
function onChannel(next: number): number {
  return isHue.value ? ColorExtensions.clampHue(next) : NumberExtensions.clampFraction(next);
}

function onKeydown(event: KeyboardEvent): void {
  if (control.isInactive || KeyExtensions.isComposing(event) || event.defaultPrevented) return;
  const next = SliderKeyExtensions.next(event.key, {
    value: value.value,
    min: 0,
    max: max.value,
    step: step.value,
    largeStep: step.value * PageStepFactor,
    isShift: event.shiftKey,
  });
  if (next === null) return;
  event.preventDefault();
  commit(EndKeys.has(event.key) ? next : onChannel(next));
}

const styles = computed(() =>
  colorSliderInputVariants({ isDisabled: control.isDisabled, isReadOnly: control.isReadOnly }),
);

const { classes: rootClass } = useRootAttrs(() => styles.value.root());

const trackStyle = computed<StyleValue>(() => ({
  backgroundImage: gradientOf(props.channel, props.color ?? DefaultColor),
}));

const channelName = computed(() => {
  switch (props.channel) {
    case ColorChannel.Saturation:
      return locale.t('ColorSliderInput.saturation', undefined, 'Saturation');
    case ColorChannel.Value:
      return locale.t('ColorSliderInput.value', undefined, 'Brightness');
    case ColorChannel.Alpha:
      return locale.t('ColorSliderInput.alpha', undefined, 'Alpha');
    default:
      return locale.t('ColorSliderInput.hue', undefined, 'Hue');
  }
});

/** The value in the channel's own unit: degrees of hue, else a percentage. */
const valueText = computed(() => (isHue.value ? `${Math.round(value.value)}°` : `${Math.round(value.value * 100)}%`));

/** The caller's name, else none while the field's label names the slider. */
const ariaLabel = computed(() => control.ariaLabel ?? (control.labelledBy ? undefined : channelName.value));

const formInput = useTemplateRef<FormElementHandle>('formInput');
const formResetRevision = useNativeFormReset(formInput, controlled.reset);

defineExpose({ el: root });
</script>

<template>
  <div :key="formResetRevision" ref="root" :class="rootClass" v-bind="control.passthroughAttrs">
    <div
      v-if="props.channel === ColorChannel.Alpha"
      aria-hidden="true"
      class="absolute inset-0 rounded-full"
      :style="CheckerboardBackground"
    />
    <div
      ref="track"
      role="slider"
      :id="control.id"
      :tabindex="control.isDisabled ? -1 : 0"
      :aria-label="ariaLabel"
      :aria-labelledby="control.labelledBy"
      :aria-describedby="control.describedBy"
      :aria-valuemin="0"
      :aria-valuemax="max"
      :aria-valuenow="NumberExtensions.round(value, 2)"
      :aria-valuetext="valueText"
      :aria-invalid="control.isInvalid || undefined"
      :aria-disabled="control.isDisabled || undefined"
      :aria-readonly="control.isReadOnly || undefined"
      aria-orientation="horizontal"
      :data-disabled="dataAttr(control.isDisabled)"
      :data-readonly="dataAttr(control.isReadOnly)"
      :data-dragging="dataAttr(drag.isDragging.value)"
      :style="trackStyle"
      :class="styles.track()"
      v-on="drag.listeners"
      @keydown="onKeydown"
    >
      <div aria-hidden="true" :class="styles.thumb()" :style="{ left: `${(value / max) * 100}%` }" />
    </div>
    <HiddenFormInput ref="formInput" :control="control" :name="props.name" :value="String(value)" />
  </div>
</template>

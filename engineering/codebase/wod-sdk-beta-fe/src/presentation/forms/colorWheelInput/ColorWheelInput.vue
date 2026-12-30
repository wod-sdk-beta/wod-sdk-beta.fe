<script lang="ts">
import { ColorExtensions } from '../../../domain/color';
import type { NativeHostAttributes } from '../NativeControlAttributes';

/** Defines props for the circular hue input. */
export interface ColorWheelInputProps extends /* @vue-ignore */ NativeHostAttributes {
  /** The hue in degrees, controlled. The `v-model` binding target. */
  readonly modelValue?: number;

  /** The initial hue when uncontrolled. Default 0. */
  readonly defaultValue?: number;

  /** The outer diameter in pixels. Default 200. */
  readonly size?: number;

  /** The ring's thickness in pixels. Default 30. */
  readonly thickness?: number;

  /** The arrow-key step in degrees; Shift and the Page keys move ten times as far. Default 1. */
  readonly step?: number;

  /** The control's id. Auto-filled from the surrounding field when omitted. */
  readonly id?: string;

  /** The disabled state. Falls back to the surrounding field's `isDisabled`. */
  readonly isDisabled?: boolean;

  /** Keeps the hue and refuses changes. Falls back to the surrounding field's `isReadOnly`. */
  readonly isReadOnly?: boolean;

  /** The hidden input's name, which submits the hue. */
  readonly name?: string;
}

/** @internal The step that stands in for one that is no positive number. */
const DefaultStep = 1;

/** @internal How many steps Shift and the Page keys move. */
const PageStepFactor = 10;

/** @internal The highest hue a key jumps to: 360 is the same colour as 0. */
const LastHue = 359;

/** @internal The ring's colours, clockwise from the top. */
const RingGradient =
  'conic-gradient(from 0deg, hsl(0,100%,50%), hsl(60,100%,50%), hsl(120,100%,50%), hsl(180,100%,50%), hsl(240,100%,50%), hsl(300,100%,50%), hsl(360,100%,50%))';
</script>

<script setup lang="ts">
import { computed, useTemplateRef, type StyleValue } from 'vue';
import { dataAttr, KeyExtensions } from '../../../foundation/dom';
import { useLocale } from '../../../foundation/i18n';
import { useControlled } from '../../../foundation/state';
import { useRootAttrs } from '../../../foundation/styles';
import HiddenFormInput from '../HiddenFormInput.vue';
import { SliderKeyExtensions } from '../SliderKeyExtensions';
import { useFieldControl } from '../UseFieldControl';
import { useNativeFormReset, type FormElementHandle } from '../UseNativeFormReset';
import { useTrackDrag, type TrackPoint } from '../UseTrackDrag';
import { colorWheelInputVariants } from './ColorWheelInput.variants';

/** Renders a hue ring whose handle is dragged around it or stepped as a slider. */
defineOptions({ name: 'ColorWheelInput', inheritAttrs: false });

const props = withDefaults(defineProps<ColorWheelInputProps>(), {
  size: 200,
  thickness: 30,
  step: DefaultStep,
  modelValue: undefined,
  /* Explicit `undefined`: Vue casts an absent boolean prop to `false`, which would shadow the field's flag. */
  isDisabled: undefined,
  isReadOnly: undefined,
});

const emit = defineEmits<{
  /** Fires when a drag or a key lands the handle on a new hue — the `v-model` half. */
  'update:modelValue': [hue: number];
}>();

const locale = useLocale();
const control = useFieldControl(props, { owned: ['form', 'aria-label', 'aria-labelledby'] });

const controlled = useControlled<number>({
  controlled: () => props.modelValue,
  default: () => props.defaultValue ?? 0,
  onChange: (next) => emit('update:modelValue', next),
});

/** The hue the handle sits at, taken round the circle. */
const hue = computed(() => ColorExtensions.clampHue(controlled.value.value));

/** The hue in whole degrees, as a screen reader hears it. */
const degrees = computed(() => Math.round(hue.value) % 360);

const wheel = useTemplateRef<HTMLDivElement>('wheel');

const drag = useTrackDrag({
  el: wheel,
  isInactive: () => control.isInactive,
  onStart: () => wheel.value?.focus({ preventScroll: true }),
  onMove: (point) => commit(hueAt(point)),
});

/** The hue at a place on the square around the ring: its angle from the centre, clockwise from the top. */
function hueAt({ x, y }: TrackPoint): number {
  return (Math.atan2(x - 0.5, 0.5 - y) * 180) / Math.PI;
}

/** Requests a hue, taken round the circle. */
function commit(next: number): void {
  if (!control.isInactive && Number.isFinite(next)) controlled.setValue(ColorExtensions.clampHue(next));
}

function onKeydown(event: KeyboardEvent): void {
  if (control.isInactive || KeyExtensions.isComposing(event) || event.defaultPrevented) return;
  const step = Number.isFinite(props.step) && props.step > 0 ? props.step : DefaultStep;
  const next = SliderKeyExtensions.next(event.key, {
    value: hue.value,
    min: 0,
    max: LastHue,
    step,
    largeStep: step * PageStepFactor,
    isShift: event.shiftKey,
  });
  if (next === null) return;
  event.preventDefault();
  commit(next);
}

const styles = computed(() =>
  colorWheelInputVariants({ isDisabled: control.isDisabled, isReadOnly: control.isReadOnly }),
);

const { classes: rootClass } = useRootAttrs(() => styles.value.root());

const boxStyle = computed<StyleValue>(() => ({ width: `${props.size}px`, height: `${props.size}px` }));

/* The mask cuts the ring out of its own layer: on the root it would cut off the focus ring too. */
const ringStyle = computed<StyleValue>(() => {
  const outer = props.size / 2;
  const inner = outer - props.thickness;
  const mask = `radial-gradient(circle, transparent ${inner}px, black ${inner + 1}px, black ${outer}px, transparent ${outer + 1}px)`;
  return { background: RingGradient, WebkitMaskImage: mask, maskImage: mask };
});

const handleStyle = computed<StyleValue>(() => {
  const radians = (hue.value * Math.PI) / 180;
  const radius = (props.size - props.thickness) / 2;
  return {
    left: `${props.size / 2 + radius * Math.sin(radians)}px`,
    top: `${props.size / 2 - radius * Math.cos(radians)}px`,
    backgroundColor: `hsl(${hue.value}, 100%, 50%)`,
  };
});

/** The caller's name, else none while the field's label names the wheel. */
const ariaLabel = computed(
  () => control.ariaLabel ?? (control.labelledBy ? undefined : locale.t('ColorWheelInput.label', undefined, 'Hue')),
);

const formInput = useTemplateRef<FormElementHandle>('formInput');
const formResetRevision = useNativeFormReset(formInput, controlled.reset);

defineExpose({ el: wheel });
</script>

<template>
  <div
    :key="formResetRevision"
    ref="wheel"
    role="slider"
    :id="control.id"
    :tabindex="control.isDisabled ? -1 : 0"
    :aria-label="ariaLabel"
    :aria-labelledby="control.labelledBy"
    :aria-describedby="control.describedBy"
    :aria-valuemin="0"
    :aria-valuemax="360"
    :aria-valuenow="degrees"
    :aria-valuetext="`${degrees}°`"
    :aria-invalid="control.isInvalid || undefined"
    :aria-disabled="control.isDisabled || undefined"
    :aria-readonly="control.isReadOnly || undefined"
    :data-disabled="dataAttr(control.isDisabled)"
    :data-readonly="dataAttr(control.isReadOnly)"
    :data-dragging="dataAttr(drag.isDragging.value)"
    :class="rootClass"
    v-bind="control.passthroughAttrs"
    :style="boxStyle"
    v-on="drag.listeners"
    @keydown="onKeydown"
  >
    <div aria-hidden="true" class="absolute inset-0 rounded-full" :style="ringStyle" />
    <div aria-hidden="true" :class="styles.thumb()" :style="handleStyle" />
    <HiddenFormInput ref="formInput" :control="control" :name="props.name" :value="String(hue)" />
  </div>
</template>

<script lang="ts">
import { Tone, type ColorTone } from '../../../foundation/styles';
import type { NativeHostAttributes } from '../NativeControlAttributes';

/** Defines props for the rotary knob. */
export interface KnobInputProps extends /* @vue-ignore */ NativeHostAttributes {
  /** The value, controlled. The `v-model` binding target. */
  readonly modelValue?: number;

  /** The initial value when uncontrolled. Default `min`. */
  readonly defaultValue?: number;

  /** The lower bound. Default 0. */
  readonly min?: number;

  /** The upper bound. Default 1. */
  readonly max?: number;

  /** The arrow, wheel and snapping step. Default 0.01. */
  readonly step?: number;

  /** The Page Up / Page Down and Shift+arrow step. Default a tenth of the span, snapped to `step`. */
  readonly largeStep?: number;

  /** The knob's diameter in pixels. Default 64. */
  readonly size?: number;

  /** The sweep of the value arc in degrees. Default 270. */
  readonly arcDegrees?: number;

  /** The tone of the arc and the pointer. Default `primary`. */
  readonly tone?: ColorTone;

  /** The text of a value, in the readout and for screen readers. Default two decimals. */
  readonly format?: (value: number) => string | number;

  /** Whether the readout renders in the centre. Default `true`. */
  readonly showValue?: boolean;

  /** The disabled state. Falls back to the surrounding field's `isDisabled`. */
  readonly isDisabled?: boolean;

  /** Keeps the value and refuses changes. Falls back to the surrounding field's `isReadOnly`. */
  readonly isReadOnly?: boolean;

  /** The hidden input's name, which submits the number. */
  readonly name?: string;

  /** The control's id. Auto-filled from the surrounding field when omitted. */
  readonly id?: string;
}

/** @internal The step that stands in for one that is no positive number. */
const DefaultStep = 0.01;

/** @internal How many pixels of vertical drag cover the whole span. */
const DragSpanPx = 200;

/** @internal The inset of the arc from the knob's edge, in pixels. */
const ArcInsetPx = 4;

/** @internal The longest arc in degrees: SVG draws nothing between two equal ends, so a full turn stops short. */
const MaxSweep = 359.99;
</script>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';
import { dataAttr, KeyExtensions, useEventListener } from '../../../foundation/dom';
import { useLocale } from '../../../foundation/i18n';
import { NumberExtensions } from '../../../foundation/numbers/NumberExtensions';
import { useControlled } from '../../../foundation/state';
import { useRootAttrs } from '../../../foundation/styles';
import HiddenFormInput from '../HiddenFormInput.vue';
import { SliderKeyExtensions } from '../SliderKeyExtensions';
import { useFieldControl } from '../UseFieldControl';
import { useNativeFormReset, type FormElementHandle } from '../UseNativeFormReset';
import { useTrackDrag } from '../UseTrackDrag';
import { knobInputVariants } from './KnobInput.variants';

/** Renders a rotary dial whose arc, pointer and readout track one value, turned by drag, wheel or keys. */
defineOptions({ name: 'KnobInput', inheritAttrs: false });

const props = withDefaults(defineProps<KnobInputProps>(), {
  min: 0,
  max: 1,
  step: DefaultStep,
  size: 64,
  arcDegrees: 270,
  tone: Tone.Primary,
  format: (value: number) => value.toFixed(2),
  showValue: true,
  modelValue: undefined,
  defaultValue: undefined,
  /* Explicit `undefined`: Vue casts an absent boolean prop to `false`, which would shadow the field's flag. */
  isDisabled: undefined,
  isReadOnly: undefined,
});

const emit = defineEmits<{
  /** Fires when the reader turns the dial by drag, wheel or key — the `v-model` half. */
  'update:modelValue': [value: number];
}>();

const locale = useLocale();
const control = useFieldControl(props, { owned: ['form', 'aria-label', 'aria-labelledby'] });

/** The grid every value sits on: finite bounds and a positive step. */
const grid = computed(() => {
  const min = Number.isFinite(props.min) ? props.min : 0;
  const max = Number.isFinite(props.max) && props.max > min ? props.max : min;
  const step = Number.isFinite(props.step) && props.step > 0 ? props.step : DefaultStep;
  return { min, max, step };
});

const controlled = useControlled<number>({
  controlled: () => props.modelValue,
  default: () => props.defaultValue ?? props.min,
  onChange: (next) => emit('update:modelValue', next),
});

/** The value the dial draws — the model, kept inside the bounds. */
const value = computed(() => {
  const { min, max } = grid.value;
  const model = controlled.value.value;
  return Number.isFinite(model) ? NumberExtensions.clamp(model, min, max) : min;
});

const container = useTemplateRef<HTMLDivElement>('container');

/** @internal Where the running drag started, and the value it started from. */
let origin = { y: 0, value: 0 };

const drag = useTrackDrag({
  el: container,
  isInactive: () => control.isInactive,
  onStart: (_point, event) => {
    origin = { y: event.clientY, value: value.value };
    /* The accepted press is prevented, so the focus it would have given is set here. */
    container.value?.focus({ preventScroll: true });
  },
  onMove: (_point, event) => {
    /* The press itself turns nothing: a dial picks no value by where it is touched. */
    if (event.type === 'pointerdown') return;
    const { min, max } = grid.value;
    commit(origin.value + ((origin.y - event.clientY) * (max - min)) / DragSpanPx);
  },
});

/** Requests a value on the grid. */
function commit(next: number): void {
  if (!control.isInactive) controlled.setValue(NumberExtensions.snap(next, grid.value));
}

/* A listener of its own: an `@wheel` binding is passive on some engines, where the page would scroll as well. */
useEventListener(
  'wheel',
  (event) => {
    const { deltaY } = event as WheelEvent;
    if (control.isInactive || deltaY === 0) return;
    event.preventDefault();
    commit(value.value - Math.sign(deltaY) * grid.value.step);
  },
  container,
  { passive: false },
);

function onKeydown(event: KeyboardEvent): void {
  if (control.isInactive || KeyExtensions.isComposing(event) || event.defaultPrevented) return;
  const next = SliderKeyExtensions.next(event.key, {
    value: value.value,
    ...grid.value,
    largeStep: SliderKeyExtensions.largeStepOf(grid.value, props.largeStep),
    isShift: event.shiftKey,
  });
  if (next === null) return;
  event.preventDefault();
  commit(next);
}

const radius = computed(() => props.size / 2 - ArcInsetPx);
const center = computed(() => props.size / 2);

/** The angle of the arc's start; -90 turns zero degrees to the top. */
const startAngle = computed(() => -props.arcDegrees / 2 - 90);

/** How far along the arc the value sits, 0 to 1. */
const fraction = computed(() => {
  const { min, max } = grid.value;
  return max === min ? 0 : (value.value - min) / (max - min);
});

/** The point at an angle and a distance from the centre. */
function polar(degrees: number, distance: number): readonly [x: number, y: number] {
  const radians = (degrees * Math.PI) / 180;
  return [center.value + distance * Math.cos(radians), center.value + distance * Math.sin(radians)];
}

/** The arc from the start angle over a sweep of degrees. */
function arcPath(sweep: number): string {
  const [fromX, fromY] = polar(startAngle.value, radius.value);
  const [toX, toY] = polar(startAngle.value + Math.min(sweep, MaxSweep), radius.value);
  return `M ${fromX} ${fromY} A ${radius.value} ${radius.value} 0 ${sweep > 180 ? 1 : 0} 1 ${toX} ${toY}`;
}

const trackPath = computed(() => arcPath(props.arcDegrees));
const valuePath = computed(() => arcPath(fraction.value * props.arcDegrees));
const pointerAngle = computed(() => startAngle.value + fraction.value * props.arcDegrees);
const pointerInner = computed(() => polar(pointerAngle.value, radius.value * 0.45));
const pointerOuter = computed(() => polar(pointerAngle.value, radius.value * 0.85));

const styles = computed(() =>
  knobInputVariants({
    tone: props.tone,
    isDisabled: control.isDisabled,
    isReadOnly: control.isReadOnly && !control.isDisabled,
  }),
);

const { classes: rootClass } = useRootAttrs(() => styles.value.root());

const rootStyle = computed(() => ({
  width: `${props.size}px`,
  height: `${props.size}px`,
  touchAction: 'none',
}));

/** The value as text: the readout in the centre, and what a screen reader hears. */
const readout = computed(() => String(props.format(value.value)));

/** The caller's name, else none while the field's label names the knob. */
const ariaLabel = computed(
  () => control.ariaLabel ?? (control.labelledBy ? undefined : locale.t('KnobInput.label', undefined, 'Knob')),
);

const formInput = useTemplateRef<FormElementHandle>('formInput');
const formResetRevision = useNativeFormReset(formInput, controlled.reset);

defineExpose({ el: container });
</script>

<template>
  <div
    :key="formResetRevision"
    ref="container"
    role="slider"
    :id="control.id"
    :aria-label="ariaLabel"
    :aria-labelledby="control.labelledBy"
    :aria-describedby="control.describedBy"
    :aria-valuenow="value"
    :aria-valuemin="grid.min"
    :aria-valuemax="grid.max"
    :aria-valuetext="readout"
    aria-orientation="vertical"
    :aria-invalid="control.isInvalid || undefined"
    :aria-disabled="control.isDisabled || undefined"
    :aria-readonly="control.isReadOnly || undefined"
    :data-disabled="dataAttr(control.isDisabled)"
    :data-readonly="dataAttr(control.isReadOnly)"
    :data-dragging="dataAttr(drag.isDragging.value)"
    :tabindex="control.isDisabled ? -1 : 0"
    :style="rootStyle"
    :class="rootClass"
    v-bind="control.passthroughAttrs"
    v-on="drag.listeners"
    @keydown="onKeydown"
  >
    <svg :width="props.size" :height="props.size" class="overflow-visible">
      <path
        :d="trackPath"
        fill="none"
        stroke="currentColor"
        :stroke-width="4"
        stroke-linecap="round"
        class="opacity-20"
      />
      <path :d="valuePath" fill="none" stroke="currentColor" :stroke-width="4" stroke-linecap="round" />
      <line
        :x1="pointerInner[0]"
        :y1="pointerInner[1]"
        :x2="pointerOuter[0]"
        :y2="pointerOuter[1]"
        stroke="currentColor"
        :stroke-width="2.5"
        stroke-linecap="round"
      />
    </svg>
    <span v-if="props.showValue" aria-hidden="true" :class="styles.readout()">
      {{ readout }}
    </span>
    <HiddenFormInput ref="formInput" :control="control" :name="props.name" :value="String(value)" />
  </div>
</template>

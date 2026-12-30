<script lang="ts">
import { Key } from '../../../foundation/dom';
import type { NativeHostAttributes } from '../NativeControlAttributes';

/** Defines a point as two fractions of a surface, measured from its top-left corner. */
export interface PointInputValue {
  /** The distance from the left edge, 0–1. */
  readonly x: number;

  /** The distance from the top edge, 0–1. */
  readonly y: number;
}

/** Defines props for the two-axis point input. */
export interface PointInputProps extends /* @vue-ignore */ NativeHostAttributes {
  /** The point, controlled. The `v-model` binding target. */
  readonly modelValue?: PointInputValue;

  /** The initial point when uncontrolled. Default the centre. */
  readonly defaultValue?: PointInputValue;

  /** The distance an arrow key moves; Shift and the Page keys move ten times as far. Default 0.01. */
  readonly step?: number;

  /** The URL of the image drawn behind the point. */
  readonly backgroundImage?: string;

  /** The control's id. Auto-filled from the surrounding field when omitted. */
  readonly id?: string;

  /** The disabled state. Falls back to the surrounding field's `isDisabled`. */
  readonly isDisabled?: boolean;

  /** Keeps the point and refuses changes. Falls back to the surrounding field's `isReadOnly`. */
  readonly isReadOnly?: boolean;

  /** The hidden inputs' shared name, which submits `x`, then `y`. */
  readonly name?: string;
}

/** @internal The arrow step that stands in for one that is no positive number. */
const DefaultStep = 0.01;

/** @internal How many steps Shift and the Page keys move. */
const LargeStepFactor = 10;

/** @internal The keys that move the point along the horizontal axis. */
const HorizontalKeys: ReadonlySet<string> = new Set([Key.ArrowLeft, Key.ArrowRight]);
</script>

<script setup lang="ts">
import { computed, useAttrs, useTemplateRef, type StyleValue } from 'vue';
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
import { pointInputVariants } from './PointInput.variants';

/** Renders a surface with a handle that picks a point on two axes, dragged or stepped with the keyboard. */
defineOptions({ name: 'PointInput', inheritAttrs: false });

const props = withDefaults(defineProps<PointInputProps>(), {
  modelValue: undefined,
  defaultValue: () => ({ x: 0.5, y: 0.5 }),
  step: DefaultStep,
  /* Explicit `undefined`: Vue casts an absent boolean prop to `false`, which would shadow the field's flag. */
  isDisabled: undefined,
  isReadOnly: undefined,
});

const emit = defineEmits<{
  /** Fires when the point changes — the `v-model` half. */
  'update:modelValue': [value: PointInputValue];

  /** Fires when a drag or a held key starts a gesture. */
  'interaction-start': [];

  /** Fires when that gesture ends. */
  'interaction-end': [];
}>();

const attrs = useAttrs();
const locale = useLocale();
const control = useFieldControl(props, { owned: ['form', 'style', 'aria-label', 'aria-labelledby'] });

const point = useControlled<PointInputValue>({
  controlled: () => props.modelValue,
  default: () => props.defaultValue,
  onChange: (next) => emit('update:modelValue', next),
});

/** The point on screen, kept on the surface. */
const shown = computed(() => onSurface(point.value.value));

/** @internal Whether a gesture was announced and has yet to end. */
let isGesturing = false;

const root = useTemplateRef<HTMLDivElement>('root');

const drag = useTrackDrag({
  el: root,
  isInactive: () => control.isInactive,
  onStart: () => {
    /* The accepted press is prevented, so the focus it would have given is set here. */
    root.value?.focus({ preventScroll: true });
    startGesture();
  },
  onMove: ({ x, y }) => update({ x, y }),
  onEnd: (_event, release) => {
    if (release) update(release);
    endGesture();
  },
});

const styles = computed(() => pointInputVariants({ isDisabled: control.isDisabled, isReadOnly: control.isReadOnly }));

const { classes: rootClass } = useRootAttrs(() => styles.value.root());

const rootStyle = computed<StyleValue>(() => [
  attrs.style as StyleValue,
  props.backgroundImage ? { backgroundImage: `url(${JSON.stringify(props.backgroundImage)})` } : undefined,
]);

const valueText = computed(() => `x ${Math.round(shown.value.x * 100)}%, y ${Math.round(shown.value.y * 100)}%`);

/** The caller's name, else none while the field's label names the control. */
const ariaLabel = computed(
  () => control.ariaLabel ?? (control.labelledBy ? undefined : locale.t('PointInput.label', undefined, 'Point')),
);

/** Keeps both axes on the surface. */
function onSurface({ x, y }: PointInputValue): PointInputValue {
  return { x: NumberExtensions.clampFraction(x), y: NumberExtensions.clampFraction(y) };
}

/** Requests a point; one that stays where it is shown is not reported. */
function update(next: PointInputValue): void {
  const { x, y } = onSurface(next);
  if (!control.isInactive && (x !== shown.value.x || y !== shown.value.y)) point.setValue({ x, y });
}

function startGesture(): void {
  if (isGesturing) return;
  isGesturing = true;
  emit('interaction-start');
}

function endGesture(): void {
  if (!isGesturing) return;
  isGesturing = false;
  emit('interaction-end');
}

/** The point a key leads to, or `null` for a key that moves nothing: Home and End take opposite corners. */
function pointAfter({ key, shiftKey }: KeyboardEvent): PointInputValue | null {
  if (key === Key.Home) return { x: 0, y: 0 };
  if (key === Key.End) return { x: 1, y: 1 };
  const step = Number.isFinite(props.step) && props.step > 0 ? props.step : DefaultStep;
  const delta = SliderKeyExtensions.next(key, {
    value: 0,
    min: 0,
    max: 1,
    step,
    largeStep: step * LargeStepFactor,
    isShift: shiftKey,
  });
  if (delta === null) return null;
  const { x, y } = shown.value;
  /* A key that raises a slider moves the point right or up, and up is a smaller `y`. */
  return HorizontalKeys.has(key) ? { x: x + delta, y } : { x, y: y - delta };
}

function onKeydown(event: KeyboardEvent): void {
  if (control.isInactive || KeyExtensions.isComposing(event) || event.defaultPrevented) return;
  const next = pointAfter(event);
  if (!next) return;
  event.preventDefault();
  startGesture();
  update(next);
}

/* A running drag is one gesture until its release, whatever a key or the focus does meanwhile. */
function onKeyup(event: KeyboardEvent): void {
  if (!drag.isDragging.value && pointAfter(event)) endGesture();
}

function onBlur(): void {
  if (!drag.isDragging.value) endGesture();
}

const formInput = useTemplateRef<FormElementHandle>('formInput');
useNativeFormReset(formInput, point.reset);

defineExpose({ el: root });
</script>

<template>
  <div
    ref="root"
    v-bind="control.passthroughAttrs"
    role="slider"
    :id="control.id"
    :tabindex="control.isDisabled ? -1 : 0"
    :aria-label="ariaLabel"
    :aria-labelledby="control.labelledBy"
    :aria-describedby="control.describedBy"
    :aria-invalid="control.isInvalid || undefined"
    aria-valuemin="0"
    aria-valuemax="100"
    :aria-valuenow="Math.round(shown.x * 100)"
    :aria-valuetext="valueText"
    :aria-disabled="control.isDisabled || undefined"
    :aria-readonly="control.isReadOnly || undefined"
    :data-disabled="dataAttr(control.isDisabled)"
    :data-readonly="dataAttr(control.isReadOnly)"
    :data-dragging="dataAttr(drag.isDragging.value)"
    :class="rootClass"
    :style="rootStyle"
    v-on="drag.listeners"
    @keydown="onKeydown"
    @keyup="onKeyup"
    @blur="onBlur"
  >
    <span aria-hidden="true" :class="styles.thumb()" :style="{ left: `${shown.x * 100}%`, top: `${shown.y * 100}%` }" />
    <HiddenFormInput
      ref="formInput"
      :control="control"
      :name="props.name"
      :value="[String(shown.x), String(shown.y)]"
    />
  </div>
</template>

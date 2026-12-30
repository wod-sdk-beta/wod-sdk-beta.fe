<script lang="ts">
import { Size, type ControlSize } from '../../../foundation/styles';
import type { NativeHostAttributes } from '../NativeControlAttributes';

/** Defines a range value — the start and the end, start never above end. */
export type RangeSliderValue = readonly [start: number, end: number];

/** Defines props for the two-thumb range slider. */
export interface RangeSliderInputProps extends /* @vue-ignore */ NativeHostAttributes {
  /** The range, controlled. The `v-model` binding target. */
  readonly modelValue?: RangeSliderValue;

  /** The initial range when uncontrolled. Default the full `[min, max]`. */
  readonly defaultValue?: RangeSliderValue;

  /** The lower bound. Default 0. */
  readonly min?: number;

  /** The upper bound. Default 100. */
  readonly max?: number;

  /** The arrow-key and snapping step. Default 1. */
  readonly step?: number;

  /** The Page Up / Page Down and Shift+arrow step. Default a tenth of the span, snapped to `step`. */
  readonly largeStep?: number;

  /** The smallest gap kept between the two thumbs. Default 0. */
  readonly minDistance?: number;

  /** The track and thumb scale. Default `md`. */
  readonly size?: ControlSize;

  /** The accessible text for a thumb's value. Default the plain number. */
  readonly formatValue?: (value: number) => string;

  /** The start thumb's accessible name. Default `"Minimum"`, localized. */
  readonly startLabel?: string;

  /** The end thumb's accessible name. Default `"Maximum"`, localized. */
  readonly endLabel?: string;

  /** The hidden inputs' shared `name`; the form receives the start and then the end value. */
  readonly name?: string;

  /** The group's id. Auto-filled from `FormControl` context when omitted. */
  readonly id?: string;

  /** The disabled state. Falls back to the surrounding form control's `isDisabled`. */
  readonly isDisabled?: boolean;

  /** Prevents changes while keeping the value in form submission. Falls back to the form control. */
  readonly isReadOnly?: boolean;
}

/** @internal The thumb diameter per size, in rem, which also offsets the thumb onto its value. */
const ThumbRem: Record<ControlSize, number> = { sm: 0.875, md: 1, lg: 1.25 };

/** @internal The thumb index for each end of the range. */
const ThumbIndex = { Start: 0, End: 1 } as const;

type ThumbIndex = (typeof ThumbIndex)[keyof typeof ThumbIndex];
</script>

<script setup lang="ts">
import { computed, shallowRef, useTemplateRef } from 'vue';
import { dataAttr, isRightToLeft, KeyExtensions } from '../../../foundation/dom';
import { useLocaleDefaults } from '../../../foundation/i18n';
import { NumberExtensions } from '../../../foundation/numbers/NumberExtensions';
import { useControlled } from '../../../foundation/state';
import { useRootAttrs } from '../../../foundation/styles';
import HiddenFormInput from '../HiddenFormInput.vue';
import { SliderKeyExtensions } from '../SliderKeyExtensions';
import { useFieldControl } from '../UseFieldControl';
import { useNativeFormReset, type FormElementHandle } from '../UseNativeFormReset';
import { useTrackDrag, type TrackPoint } from '../UseTrackDrag';
import { rangeSliderInputVariants } from './RangeSliderInput.variants';

/** Renders a track with two thumbs that edit one numeric range, dragged or stepped with the keyboard. */
defineOptions({ name: 'RangeSliderInput', inheritAttrs: false });

const componentProps = withDefaults(defineProps<RangeSliderInputProps>(), {
  min: 0,
  max: 100,
  step: 1,
  minDistance: 0,
  size: Size.Md,
  /* Explicit `undefined`: Vue casts an absent boolean prop to `false`, which would shadow the field's flag. */
  isDisabled: undefined,
  isReadOnly: undefined,
});
const props = useLocaleDefaults(componentProps, 'RangeSliderInput', { startLabel: 'Minimum', endLabel: 'Maximum' });

const emit = defineEmits<{
  /** Fires on every change while a thumb moves — the `v-model` half. */
  'update:modelValue': [value: RangeSliderValue];

  /** Fires once a drag or a key changed the range, with the settled range. */
  commit: [value: RangeSliderValue];
}>();

const control = useFieldControl(props, { owned: ['form'] });

/** The grid every value sits on: the bounds, ordered and finite, and a step that falls back to 1. */
const grid = computed(() => {
  const low = Number.isFinite(props.min) ? props.min : 0;
  const high = Number.isFinite(props.max) ? props.max : low;
  const step = Number.isFinite(props.step) && props.step > 0 ? props.step : 1;
  return { min: Math.min(low, high), max: Math.max(low, high), step };
});

/** The Page Up / Page Down step. */
const pageStep = computed(() => SliderKeyExtensions.largeStepOf(grid.value, props.largeStep));

/** The smallest gap between the thumbs, kept within the span. */
const gap = computed(() => {
  const { min, max } = grid.value;
  return NumberExtensions.clamp(Number.isFinite(props.minDistance) ? props.minDistance : 0, 0, max - min);
});

const controlled = useControlled<RangeSliderValue>({
  controlled: () => props.modelValue,
  default: () => normalize(props.defaultValue ?? [props.min, props.max]),
  onChange: (next) => emit('update:modelValue', next),
});

/** The range the thumbs draw — the model, kept inside the bounds and ordered. */
const range = computed(() => normalize(controlled.value.value));

/** Each thumb: its value, how far it may go, and its name. */
const thumbs = computed(() => {
  const [start, end] = range.value;
  const { min, max } = grid.value;
  const decimals = Math.max(...[start, end, gap.value].map(NumberExtensions.decimalsOf));
  return [
    { value: start, min, max: NumberExtensions.round(end - gap.value, decimals), label: props.startLabel },
    { value: end, min: NumberExtensions.round(start + gap.value, decimals), max, label: props.endLabel },
  ] as const;
});

/** The thumb a pointer is dragging, or `null`. */
const dragged = shallowRef<ThumbIndex | null>(null);

/** @internal The last range the running drag requested; a controlled caller may not have applied it yet. */
let requested: RangeSliderValue | null = null;

const root = useTemplateRef<HTMLDivElement>('root');
const track = useTemplateRef<HTMLDivElement>('track');
const thumbElements = useTemplateRef<ReadonlyArray<HTMLDivElement>>('thumbElements');

const drag = useTrackDrag({
  el: track,
  isInactive: () => control.isInactive,
  onStart: (point) => {
    dragged.value = nearestThumb(valueAt(point));
    thumbElements.value?.[dragged.value]?.focus({ preventScroll: true });
  },
  onMove: (point) => {
    if (dragged.value === null) return;
    /* A thumb dragged back to the shown range asks for that range again, once the drag has asked for another. */
    requested = moveThumb(dragged.value, valueAt(point)) ?? (requested && range.value);
  },
  onEnd: () => {
    dragged.value = null;
    if (requested) emit('commit', requested);
    requested = null;
  },
});

const styles = computed(() =>
  rangeSliderInputVariants({ size: props.size, isDisabled: control.isDisabled, isReadOnly: control.isReadOnly }),
);

const { classes: rootClass } = useRootAttrs(() => styles.value.root());

/** Keeps a range inside the bounds, on the step grid and ordered; an end that is no number takes its bound. */
function normalize([first, second]: RangeSliderValue): RangeSliderValue {
  const start = NumberExtensions.snap(Number.isFinite(first) ? first : grid.value.min, grid.value);
  const end = NumberExtensions.snap(Number.isFinite(second) ? second : grid.value.max, grid.value);
  return start <= end ? [start, end] : [end, start];
}

/** The position of a value along the track, 0 to 100. */
function percentOf(value: number): number {
  const { min, max } = grid.value;
  return max === min ? 0 : ((value - min) / (max - min)) * 100;
}

/** The inline-start offset that centres a thumb on its value. */
function thumbStyle(value: number): Record<string, string> {
  const rem = ThumbRem[props.size];
  return {
    insetInlineStart: `calc(${percentOf(value)}% - ${rem / 2}rem)`,
    width: `${rem}rem`,
    height: `${rem}rem`,
  };
}

/** Requests one thumb's move, kept on its side of the other; returns the asked range, or `null` for no change. */
function moveThumb(index: ThumbIndex, raw: number): RangeSliderValue | null {
  const { min, max } = thumbs.value[index];
  const [start, end] = range.value;
  const value = NumberExtensions.clamp(NumberExtensions.snap(raw, grid.value), min, max);
  const next = normalize(index === ThumbIndex.Start ? [value, end] : [start, value]);
  if (next[0] === start && next[1] === end) return null;
  controlled.setValue(next);
  return next;
}

/** The value under a point of the track, measured from its inline start. */
function valueAt({ x }: TrackPoint): number {
  const { min, max } = grid.value;
  return min + (isRightToLeft(root.value) ? 1 - x : x) * (max - min);
}

/** Picks the thumb a press moves: the nearer one, or of two at one value the one on the side of the press. */
function nearestThumb(value: number): ThumbIndex {
  const [start, end] = range.value;
  if (start === end) {
    /* At an end of the track only one of the two can move, whichever side was pressed. */
    const isEndFree = end === grid.value.min || (value > end && end < grid.value.max);
    return isEndFree ? ThumbIndex.End : ThumbIndex.Start;
  }
  return Math.abs(value - start) <= Math.abs(value - end) ? ThumbIndex.Start : ThumbIndex.End;
}

function onThumbKeydown(event: KeyboardEvent, index: ThumbIndex): void {
  if (control.isInactive || KeyExtensions.isComposing(event) || event.defaultPrevented) return;
  const next = SliderKeyExtensions.next(event.key, {
    ...thumbs.value[index],
    step: grid.value.step,
    largeStep: pageStep.value,
    isShift: event.shiftKey,
    isRtl: isRightToLeft(root.value),
  });
  if (next === null) return;
  event.preventDefault();
  const settled = moveThumb(index, next);
  if (settled) emit('commit', settled);
}

const formInput = useTemplateRef<FormElementHandle>('formInput');
const formResetRevision = useNativeFormReset(formInput, controlled.reset);

defineExpose({ el: root });
</script>

<template>
  <div
    ref="root"
    :key="formResetRevision"
    role="group"
    :id="control.id"
    :aria-labelledby="control.labelledBy"
    :aria-describedby="control.describedBy"
    :aria-disabled="control.isDisabled || undefined"
    :data-invalid="control.isInvalid || undefined"
    :data-disabled="dataAttr(control.isDisabled)"
    :data-readonly="dataAttr(control.isReadOnly)"
    :class="rootClass"
    v-bind="control.passthroughAttrs"
    v-on="drag.listeners"
  >
    <div ref="track" :class="styles.track()">
      <div
        :class="styles.fill()"
        :style="{ insetInlineStart: `${percentOf(range[0])}%`, insetInlineEnd: `${100 - percentOf(range[1])}%` }"
      />
    </div>
    <div
      v-for="(thumb, index) in thumbs"
      :key="index"
      ref="thumbElements"
      role="slider"
      :tabindex="control.isDisabled ? -1 : 0"
      :aria-label="thumb.label"
      :aria-valuemin="thumb.min"
      :aria-valuemax="thumb.max"
      :aria-valuenow="thumb.value"
      :aria-valuetext="props.formatValue?.(thumb.value)"
      aria-orientation="horizontal"
      :aria-invalid="control.isInvalid || undefined"
      :aria-disabled="control.isDisabled || undefined"
      :aria-readonly="control.isReadOnly || undefined"
      :data-dragging="dataAttr(dragged === index)"
      :class="styles.thumb()"
      :style="thumbStyle(thumb.value)"
      @keydown="onThumbKeydown($event, index as ThumbIndex)"
    />
    <HiddenFormInput ref="formInput" :control="control" :name="props.name" :value="range.map(String)" />
  </div>
</template>

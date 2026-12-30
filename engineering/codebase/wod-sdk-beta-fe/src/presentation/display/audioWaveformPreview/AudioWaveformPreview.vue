<script lang="ts">
import { MarkTone } from '../../../foundation/styles';
import type { NativeSvgAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for the waveform. */
export interface AudioWaveformPreviewProps extends /* @vue-ignore */ NativeSvgAttributes {
  /** The per-bin amplitudes in 0..1. */
  readonly peaks: ReadonlyArray<number>;

  /** The played fraction in 0..1. Default `0`. */
  readonly progress?: number;

  /** The SVG width in px. Default `320`. */
  readonly width?: number;

  /** The SVG height in px. Default `48`. */
  readonly height?: number;

  /** The width of a single bar in px. Default `2`. */
  readonly barWidth?: number;

  /** The gap between bars in px. Default `1`. */
  readonly gap?: number;

  /** The color tone. Default `primary`. */
  readonly tone?: MarkTone;

  /** The interactive state. Defaults to whether `@seek` is bound. */
  readonly isInteractive?: boolean;
}

/** @internal The geometry used where a given dimension is not a positive number. */
const Fallback = { Width: 320, Height: 48, BarWidth: 2, Gap: 1 } as const;

/** @internal How far an arrow key seeks, as a fraction of the whole. */
const SeekStep = 0.05;

/** Resamples `peaks` to exactly `count` bars by max-pooling consecutive runs. */
function sampleTo(peaks: ReadonlyArray<number>, count: number): ReadonlyArray<number> {
  if (peaks.length === 0) return new Array<number>(count).fill(0);
  if (peaks.length === count) return peaks;
  const out: Array<number> = new Array<number>(count);
  const ratio = peaks.length / count;
  for (let i = 0; i < count; i++) {
    const start = Math.floor(i * ratio);
    const end = Math.max(start + 1, Math.floor((i + 1) * ratio));
    let max = 0;
    for (let j = start; j < end && j < peaks.length; j++) {
      const value = Math.abs(peaks[j]!);
      if (value > max) max = value;
    }
    out[i] = max;
  }
  return out;
}

/** Represents one drawn bar. */
interface Bar {
  readonly index: number;
  readonly x: number;
  readonly y: number;
  readonly height: number;
}
</script>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';
import { Key, KeyExtensions, useHasListener } from '../../../foundation/dom';
import { useLocale } from '../../../foundation/i18n';
import { NumberExtensions } from '../../../foundation/numbers/NumberExtensions';
import { MarkToneClass, useRootAttrs } from '../../../foundation/styles';
import { AudioWaveformPreviewClass } from './AudioWaveformPreview.variants';

/** Renders an SVG bar waveform of `peaks`, seekable by click and keys while `@seek` is bound. */
defineOptions({ name: 'AudioWaveformPreview', inheritAttrs: false });

const props = withDefaults(defineProps<AudioWaveformPreviewProps>(), {
  // A default keeps a transiently missing value out of `sampleTo`; the prop stays required, so Vue still warns.
  peaks: () => [],
  progress: 0,
  width: 320,
  height: 48,
  barWidth: 2,
  gap: 1,
  tone: MarkTone.Primary,
  // `undefined` follows whether `@seek` is bound; an absent Boolean would be cast to `false`.
  isInteractive: undefined,
});

const emit = defineEmits<{
  /** Fires with the seeked progress in 0..1; a bound `@seek` makes the waveform a slider. */
  seek: [progress: number];
}>();

const locale = useLocale();
const el = useTemplateRef<SVGSVGElement>('el');
const hasSeek = useHasListener('seek');

const positive = (value: number, fallback: number): number => (Number.isFinite(value) && value > 0 ? value : fallback);
const resolvedWidth = computed(() => positive(props.width, Fallback.Width));
const resolvedHeight = computed(() => positive(props.height, Fallback.Height));
const resolvedBarWidth = computed(() => positive(props.barWidth, Fallback.BarWidth));
const stepX = computed(
  () => resolvedBarWidth.value + (Number.isFinite(props.gap) && props.gap >= 0 ? props.gap : Fallback.Gap),
);
// No invented amplitude samples, and no more bars than horizontal pixels.
const barCount = computed(() =>
  Math.max(1, Math.min(props.peaks.length || 1, Math.floor(resolvedWidth.value / Math.max(1, stepX.value)))),
);
const resolvedProgress = computed(() =>
  Number.isFinite(props.progress) ? NumberExtensions.clampFraction(props.progress) : 0,
);
const playedBars = computed(() => Math.round(resolvedProgress.value * barCount.value));
const resolvedInteractive = computed(() => props.isInteractive ?? hasSeek.value);

/* Independent of the progress, so a playing waveform samples its peaks once. */
const bars = computed<ReadonlyArray<Bar>>(() =>
  sampleTo(props.peaks, barCount.value).map((amplitude, index) => {
    const share = Number.isFinite(amplitude) ? NumberExtensions.clampFraction(Math.abs(amplitude)) : 0;
    const height = Math.max(1, share * resolvedHeight.value);
    return {
      index,
      x: index * (resolvedWidth.value / barCount.value),
      y: (resolvedHeight.value - height) / 2,
      height,
    };
  }),
);

function seekFromX(clientX: number, rect: DOMRect): void {
  if (!Number.isFinite(clientX) || !Number.isFinite(rect.width) || rect.width <= 0) return;
  emit('seek', NumberExtensions.clamp(clientX - rect.left, 0, rect.width) / rect.width);
}

function onClick(event: MouseEvent): void {
  if (!resolvedInteractive.value || event.defaultPrevented) return;
  const rect = el.value?.getBoundingClientRect();
  if (rect) seekFromX(event.clientX, rect);
}

/** Returns the progress a key asks for, past an end too, or nothing for a key the slider leaves alone. */
function targetOf(key: string): number | undefined {
  if (key === Key.ArrowRight || key === Key.ArrowUp) return resolvedProgress.value + SeekStep;
  if (key === Key.ArrowLeft || key === Key.ArrowDown) return resolvedProgress.value - SeekStep;
  if (key === Key.Home) return 0;
  if (key === Key.End) return 1;
  return undefined;
}

function onKeydown(event: KeyboardEvent): void {
  if (!hasSeek.value || !resolvedInteractive.value || event.defaultPrevented || KeyExtensions.isComposing(event))
    return;
  const asked = targetOf(event.key);
  if (asked === undefined) return;
  event.preventDefault();
  const target = NumberExtensions.clampFraction(asked);
  if (target !== resolvedProgress.value) emit('seek', target);
}

const { classes, rest } = useRootAttrs(() => [
  AudioWaveformPreviewClass.Root,
  resolvedInteractive.value && AudioWaveformPreviewClass.Seekable,
  MarkToneClass[props.tone],
]);

defineExpose({ el });
</script>

<template>
  <svg
    ref="el"
    :role="resolvedInteractive ? 'slider' : 'img'"
    :aria-label="locale.t('AudioWaveformPreview.audioWaveform', undefined, 'Audio waveform')"
    :aria-valuenow="resolvedInteractive ? Math.round(resolvedProgress * 100) : undefined"
    :aria-valuemin="resolvedInteractive ? 0 : undefined"
    :aria-valuemax="resolvedInteractive ? 100 : undefined"
    :tabindex="resolvedInteractive ? 0 : -1"
    :width="resolvedWidth"
    :height="resolvedHeight"
    :viewBox="`0 0 ${resolvedWidth} ${resolvedHeight}`"
    preserveAspectRatio="none"
    v-bind="rest"
    :class="classes"
    @click="onClick"
    @keydown="onKeydown"
  >
    <rect
      v-for="bar in bars"
      :key="bar.index"
      :x="bar.x"
      :y="bar.y"
      :width="resolvedBarWidth"
      :height="bar.height"
      :rx="1"
      :class="bar.index < playedBars ? AudioWaveformPreviewClass.Played : AudioWaveformPreviewClass.Unplayed"
    />
  </svg>
</template>

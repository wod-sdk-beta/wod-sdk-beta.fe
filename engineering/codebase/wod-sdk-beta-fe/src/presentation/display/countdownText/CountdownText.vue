<script lang="ts">
import type { Temporal } from 'temporal-polyfill';
import {
  MillisecondsPerSecond,
  SecondsPerDay,
  SecondsPerHour,
  SecondsPerMinute,
  TimeFieldWidth,
} from '../../../foundation/datetime/TimeUnits';
import type { NativeTimeAttributes } from '../../forms/NativeElementAttributes';

/** Defines the time left until a countdown's target, split into whole units. */
export interface CountdownParts {
  /** The whole days left. */
  readonly days: number;

  /** The hours left after the days, 0–23. */
  readonly hours: number;

  /** The minutes left after the hours, 0–59. */
  readonly minutes: number;

  /** The seconds left after the minutes, 0–59, rounded up so the text reaches zero with the target. */
  readonly seconds: number;

  /** The whole time left in ms, never negative. */
  readonly totalMs: number;
}

/** Defines props for the ticking countdown. */
export interface CountdownTextProps extends /* @vue-ignore */ NativeTimeAttributes {
  /** The moment the countdown reaches zero — a `Temporal.Instant` or epoch milliseconds. */
  readonly to: Temporal.Instant | number;

  /** Pauses ticking; the text holds until resumed, or until a new target. */
  readonly isPaused?: boolean;

  /** The text for the time left. Default a clock — `1:02:03`, `02:03`, or `2d 01:02:03` with days. */
  readonly format?: (parts: CountdownParts) => string;
}

/** @internal Splits a remaining duration into display units, rounding seconds up. */
function toParts(totalMs: number): CountdownParts {
  const clamped = Math.max(0, totalMs);
  let rest = Math.ceil(clamped / MillisecondsPerSecond);
  const days = Math.floor(rest / SecondsPerDay);
  rest -= days * SecondsPerDay;
  const hours = Math.floor(rest / SecondsPerHour);
  rest -= hours * SecondsPerHour;
  const minutes = Math.floor(rest / SecondsPerMinute);
  return { days, hours, minutes, seconds: rest - minutes * SecondsPerMinute, totalMs: clamped };
}

/** @internal Pads a unit to two digits. */
function pad(value: number): string {
  return String(value).padStart(TimeFieldWidth, '0');
}

/** @internal The ISO 8601 duration a `<time>` element carries. */
function isoDuration(parts: CountdownParts): string {
  const time = `T${parts.hours}H${parts.minutes}M${parts.seconds}S`;
  return parts.days > 0 ? `P${parts.days}D${time}` : `P${time}`;
}
</script>

<script setup lang="ts">
import { computed, onMounted, onScopeDispose, shallowRef, watch } from 'vue';
import { dataAttr } from '../../../foundation/dom';
import { useLocale } from '../../../foundation/i18n';
import { useRootAttrs } from '../../../foundation/styles';

/** Renders the time left until a target instant as ticking text, and reports when it reaches zero. */
defineOptions({ name: 'CountdownText', inheritAttrs: false });

defineSlots<{
  /** Replaces the text; receives the split time left and the formatted text. */
  default?(props: { parts: CountdownParts; text: string }): unknown;
}>();

const props = withDefaults(defineProps<CountdownTextProps>(), {
  isPaused: false,
  format: undefined,
});

const emit = defineEmits<{
  /** Fires once when the countdown reaches zero, or on mount when the target has already passed. */
  complete: [];
}>();

const { classes, rest } = useRootAttrs(() => 'tabular-nums');
const locale = useLocale();

/** The clock reading the text is computed from; it advances only while ticking. */
const now = shallowRef(Date.now());

/** @internal The pending tick. */
let timer: ReturnType<typeof setTimeout> | null = null;

/** @internal The target that already reported `complete`, so each target completes once. */
let completedTarget: number | null = null;

/** The target in epoch milliseconds; a non-finite target counts as already reached. */
const targetMs = computed(() => {
  const value = typeof props.to === 'number' ? props.to : props.to.epochMilliseconds;
  return Number.isFinite(value) ? value : Number.NEGATIVE_INFINITY;
});

const parts = computed(() => toParts(targetMs.value - now.value));

const text = computed(() => {
  if (props.format) return props.format(parts.value);
  const { days, hours, minutes, seconds } = parts.value;
  const clock =
    hours > 0 || days > 0
      ? `${days > 0 ? pad(hours) : hours}:${pad(minutes)}:${pad(seconds)}`
      : `${pad(minutes)}:${pad(seconds)}`;
  return days > 0 ? `${locale.t('CountdownText.days', { days }, '{days}d')} ${clock}` : clock;
});

/** Restarts ticking when the target or the pause state changes; a new target reads the clock even while paused. */
watch([targetMs, () => props.isPaused], ([target], [previousTarget]) => {
  if (target !== previousTarget) now.value = Date.now();
  restart();
});

onMounted(restart);
onScopeDispose(stop);

/** Cancels the pending tick. */
function stop(): void {
  if (timer === null) return;
  clearTimeout(timer);
  timer = null;
}

/** Reads the clock, reports completion once per target, and schedules the next second boundary. */
function tick(): void {
  timer = null;
  now.value = Date.now();
  const remaining = targetMs.value - now.value;
  if (remaining <= 0) {
    if (completedTarget !== targetMs.value) {
      completedTarget = targetMs.value;
      emit('complete');
    }
    return;
  }
  if (props.isPaused) return;
  timer = setTimeout(tick, remaining % MillisecondsPerSecond || MillisecondsPerSecond);
}

/** Starts ticking from the current clock, unless paused. */
function restart(): void {
  stop();
  if (props.isPaused) return;
  tick();
}
</script>

<template>
  <time
    role="timer"
    aria-atomic="true"
    :datetime="isoDuration(parts)"
    v-bind="rest"
    :class="classes"
    :data-complete="dataAttr(parts.totalMs === 0)"
  >
    <slot :parts="parts" :text="text">{{ text }}</slot>
  </time>
</template>

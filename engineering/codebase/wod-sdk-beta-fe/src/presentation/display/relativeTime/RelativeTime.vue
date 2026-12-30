<script lang="ts">
import { MillisecondsPerDay, MillisecondsPerHour, MillisecondsPerMinute } from '../../../foundation/datetime/TimeUnits';
import { DateNameStyle, RelativeNumeric } from '../../../foundation/i18n';
import type { NativeTimeAttributes } from '../../forms/NativeElementAttributes';

/** Represents the prop surface of `RelativeTime`. */
export interface RelativeTimeProps extends /* @vue-ignore */ NativeTimeAttributes {
  /** The instant — a `Date`, epoch milliseconds or an ISO-8601 string. */
  readonly value: Date | number | string;

  /** Re-renders as time passes, at a pace matched to the distance. Default `false`. */
  readonly isLive?: boolean;

  /** The instant the distance is measured from. Default now: the clock at each new value and live tick. */
  readonly now?: Date | number;

  /** `auto` words near distances ("yesterday", "now"); `always` keeps numbers. Default `auto`. */
  readonly numeric?: RelativeNumeric;

  /** The unit wording length. Default `long`. */
  readonly unitDisplay?: DateNameStyle;

  /** The tooltip's absolute-time format. Default medium date and short time. */
  readonly absoluteFormat?: Intl.DateTimeFormatOptions;

  /** Shows the absolute time in a tooltip on hover. Default `true`. */
  readonly showTooltip?: boolean;
}

const DefaultAbsoluteFormat: Intl.DateTimeFormatOptions = { dateStyle: 'medium', timeStyle: 'short' };

/** How often a live label re-renders: often while it counts seconds, rarely once it counts days. */
function tickMs(distanceMs: number): number {
  const distance = Math.abs(distanceMs);
  if (distance < MillisecondsPerMinute) return 5_000;
  if (distance < MillisecondsPerHour) return 30_000;
  if (distance < MillisecondsPerDay) return 300_000;
  return MillisecondsPerHour;
}
</script>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, shallowRef, watch } from 'vue';
import { formatRelativeTime, toEpochMs, toRelativeTimeParts, useLocale } from '../../../foundation/i18n';
import { writeDate } from '../../../foundation/i18n/IntlFormatters';
import { useRootAttrs } from '../../../foundation/styles';
import Tooltip from '../../overlays/tooltip/Tooltip.vue';

/** Renders a `<time>` reading as a relative distance, its absolute time in a tooltip, optionally ticking. */
defineOptions({ name: 'RelativeTime', inheritAttrs: false });

const props = withDefaults(defineProps<RelativeTimeProps>(), {
  isLive: false,
  now: undefined,
  numeric: RelativeNumeric.Auto,
  unitDisplay: DateNameStyle.Long,
  absoluteFormat: undefined,
  showTooltip: true,
});

const { classes, rest } = useRootAttrs(() => 'tabular-nums');
const { locale } = useLocale();

/** The time at the last new value or live tick; the `now` prop replaces it. */
const clock = shallowRef(Date.now());
const reference = computed(() => (props.now === undefined ? clock.value : toEpochMs(props.now)));

const instant = computed(() => toEpochMs(props.value));
const isValid = computed(() => Number.isFinite(instant.value));
const iso = computed(() => (isValid.value ? new Date(instant.value).toISOString() : undefined));

const relative = computed(() => {
  const parts = toRelativeTimeParts(instant.value, reference.value);
  if (!parts) return '';
  return formatRelativeTime(parts.value, parts.unit, locale.value, {
    numeric: props.numeric,
    style: props.unitDisplay,
  });
});

const absolute = computed(() =>
  isValid.value ? writeDate(instant.value, locale.value, props.absoluteFormat ?? DefaultAbsoluteFormat) : '',
);

let timer: ReturnType<typeof setTimeout> | undefined;

function stop(): void {
  if (timer !== undefined) clearTimeout(timer);
  timer = undefined;
}

/* A timeout chain rather than an interval, so the pace follows the distance as it grows. */
function schedule(): void {
  stop();
  if (!props.isLive || props.now !== undefined || !isValid.value) return;
  timer = setTimeout(refresh, tickMs(instant.value - clock.value));
}

/** Reads the clock and plans the next live tick. */
function refresh(): void {
  clock.value = Date.now();
  schedule();
}

onMounted(refresh);
watch(() => [props.isLive, props.now, props.value], refresh);
onBeforeUnmount(stop);
</script>

<template>
  <Tooltip v-if="props.showTooltip && isValid" :content="absolute">
    <time v-bind="rest" :datetime="iso" :class="classes">{{ relative }}</time>
  </Tooltip>
  <time v-else v-bind="rest" :datetime="iso" :class="classes">{{ relative }}</time>
</template>

<script lang="ts">
import { NumberStyle } from '../../../foundation/i18n';
import { cn, Size, useRootAttrs, type ControlSize } from '../../../foundation/styles';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** The shares of `max` the zones change at when no `thresholds` are given. */
const DefaultThresholdShares = { warn: 0.7, critical: 0.9 } as const;

/** The percentage options of the readout. */
const WholePercent = { style: NumberStyle.Percent, maximumFractionDigits: 0 } as const;

/** Defines props for the threshold meter. */
export interface MeterBarProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The current value, from 0 to `max`. */
  readonly value: number;

  /** The top of the scale. Default 100. */
  readonly max?: number;

  /** `[good, warn]`: up to `good` is success, up to `warn` warning, past it destructive. Default 70% and 90%. */
  readonly thresholds?: readonly [number, number];

  /** The bar thickness. Default `md`. */
  readonly size?: ControlSize;

  /** The meter's accessible name; drawn above the bar with `showLabel`. */
  readonly label?: string;

  /** Draws `label` above the bar with the readout on its right. Default `false`. */
  readonly showLabel?: boolean;

  /** The readout beside a visible label, e.g. `6.2 of 10 GB`. Default the rounded percentage. */
  readonly valueLabel?: string;

  /** Pulses the track with no fill and turns the texts into bars. Defaults to the `DataRegion` first load. */
  readonly isLoading?: boolean;
}
</script>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';

import { useLocale } from '../../../foundation/i18n';
import { writeNumber } from '../../../foundation/i18n/IntlFormatters';
import { useId } from '../../../foundation/identifiers';
import { placeOnScale } from '../PlaceOnScale';
import { useSkeletonState } from '../skeletonState/SkeletonStateContext';
import { SkeletonStateLine } from '../skeletonState/SkeletonStateLine';
import { MeterTrackClass, MeterZone, MeterZoneClass } from './MeterBar.variants';

/** Renders a gauge whose fill changes colour across threshold zones; `ProgressBar` covers plain progress. */
defineOptions({ name: 'MeterBar', inheritAttrs: false });

const props = withDefaults(defineProps<MeterBarProps>(), {
  max: 100,
  size: Size.Md,
  showLabel: false,
  isLoading: undefined,
});

const el = useTemplateRef<HTMLDivElement>('el');

/* An absent `isLoading` follows the nearest `DataRegion` first load; the track keeps its size as the placeholder. */
const skeleton = useSkeletonState(() => props.isLoading);
const loading = computed(() => skeleton.isSkeleton.value);

const locale = useLocale();

const zone = computed<MeterZone>(() => {
  const [good, warn] = props.thresholds ?? [
    props.max * DefaultThresholdShares.warn,
    props.max * DefaultThresholdShares.critical,
  ];
  if (props.value <= good) return MeterZone.Good;
  return props.value <= warn ? MeterZone.Warn : MeterZone.Critical;
});

const pct = computed(() => placeOnScale(props.value, props.max)?.percent ?? 0);

/* The zone is otherwise carried by color alone (WCAG 1.4.1), so the spoken value names it. */
const ZoneLabel: Readonly<Record<MeterZone, () => string>> = {
  [MeterZone.Good]: () => locale.t('MeterBar.zoneGood', undefined, 'normal'),
  [MeterZone.Warn]: () => locale.t('MeterBar.zoneWarn', undefined, 'high'),
  [MeterZone.Critical]: () => locale.t('MeterBar.zoneCritical', undefined, 'critical'),
};
const valueText = computed(() =>
  loading.value
    ? locale.t('MeterBar.loading', undefined, 'Loading')
    : locale.t(
        'MeterBar.valueText',
        { percent: Math.round(pct.value), zone: ZoneLabel[zone.value]() },
        '{percent}%, {zone}',
      ),
);

const readout = computed(() => props.valueLabel ?? writeNumber(pct.value / 100, locale.locale.value, WholePercent));
const labelId = useId();

const trackClasses = computed(() =>
  cn('w-full overflow-hidden rounded-full bg-muted', MeterTrackClass[props.size], skeleton.paintClass.value),
);

/* Without a visible label the bar is the root; with one, a column holds the label row and the bar. */
const { classes, rest } = useRootAttrs(() => (props.showLabel ? 'flex w-full flex-col gap-1.5' : trackClasses.value));

const fillClasses = computed(() =>
  cn('h-full rounded-full transition-[width] duration-300', MeterZoneClass[zone.value]),
);

defineExpose({ el });
</script>

<template>
  <div v-if="props.showLabel" ref="el" v-bind="rest" :class="classes">
    <div class="flex items-center justify-between gap-3 text-xs">
      <span :id="labelId" class="min-w-0 truncate text-muted-foreground"
        ><SkeletonStateLine :is-skeleton="loading">{{ props.label }}</SkeletonStateLine></span
      >
      <span class="shrink-0 font-medium tabular-nums"
        ><SkeletonStateLine :is-skeleton="loading">{{ readout }}</SkeletonStateLine></span
      >
    </div>
    <div
      role="meter"
      :aria-labelledby="labelId"
      :aria-valuemin="0"
      :aria-valuemax="props.max"
      :aria-valuenow="props.value"
      :aria-valuetext="valueText"
      :aria-busy="loading || undefined"
      :data-zone="loading ? undefined : zone"
      :class="trackClasses"
    >
      <div v-if="!loading" :class="fillClasses" :style="{ width: `${pct}%` }" />
    </div>
  </div>
  <div
    v-else
    ref="el"
    role="meter"
    :aria-label="props.label"
    :aria-valuemin="0"
    :aria-valuemax="props.max"
    :aria-valuenow="props.value"
    :aria-valuetext="valueText"
    :aria-busy="loading || undefined"
    :data-zone="loading ? undefined : zone"
    v-bind="rest"
    :class="classes"
  >
    <div v-if="!loading" :class="fillClasses" :style="{ width: `${pct}%` }" />
  </div>
</template>

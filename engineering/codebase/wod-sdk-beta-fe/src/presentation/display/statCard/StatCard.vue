<script lang="ts">
import { Size, type ControlSize } from '../../../foundation/styles';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines the trend readout: the sign picks the arrow, the sign and `isLowerBetter` the colour. */
export interface StatCardTrend {
  /** The signed change — a percentage unless `text` replaces the readout. Zero reads as neutral. */
  readonly value: number;

  /** The readout shown instead of the signed percentage, e.g. `+3 deploys` or `−12 ms`. */
  readonly text?: string | number;

  /** The muted caption rendered after the readout, e.g. `vs prior 30 days`. */
  readonly label?: string | number;
}

/** Defines props for the KPI tile. */
export interface StatCardProps extends /* @vue-ignore */ Omit<NativeElementAttributes, 'onClick'> {
  /** The label above the value. Rich content goes through the `label` slot. */
  readonly label: string | number;

  /** The primary value (large). Rich content goes through the `value` slot. */
  readonly value: string | number;

  /** The optional trend — a rise reads green and a fall red, flipped by `isLowerBetter`. */
  readonly trend?: StatCardTrend;

  /** A falling value is the good direction (latency, errors): the trend's colours flip. Default `false`. */
  readonly isLowerBetter?: boolean;

  /** The optional helper / supporting text below the trend. Rich content goes through the `helper` slot. */
  readonly helper?: string | number;

  /** The visual size. Default `md`. */
  readonly size?: ControlSize;

  /** Makes the tile a link to this URL; the label is the link text and the whole tile is its target. */
  readonly href?: string;

  /** Keeps the tile's size and masks the label, value, trend and helper; defaults to the nearest `DataRegion`. */
  readonly isSkeleton?: boolean;
}
</script>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';
import { Minus, TrendingDown, TrendingUp } from 'lucide-vue-next';
import { ButtonType, HtmlElement, UrlExtensions, useHasListener } from '../../../foundation/dom';
import { cn, FontWeight, useRootAttrs } from '../../../foundation/styles';
import { useId } from '../../../foundation/identifiers';
import { Icon } from '../../../foundation/icons';
import Heading from '../heading/Heading.vue';
import Text from '../text/Text.vue';
import { TextTone } from '../text/Text.variants';
import { provideSkeletonState, useSkeletonState } from '../../feedback/skeletonState/SkeletonStateContext';
import { SkeletonStateLine } from '../../feedback/skeletonState/SkeletonStateLine';
import { StatCardControlClass, StatCardInteractiveClass, StatCardValueSize } from './StatCard.variants';

/** Renders a KPI tile — label, big value, optional trend and helper — for dashboard grids. */
defineOptions({ name: 'StatCard', inheritAttrs: false });

const slots = defineSlots<{
  /** The rich override for the `label` prop. */
  label?(): unknown;
  /** The rich override for the `value` prop. */
  value?(): unknown;
  /** The rich override for the `helper` prop. */
  helper?(): unknown;
}>();

const props = withDefaults(defineProps<StatCardProps>(), {
  trend: undefined,
  isLowerBetter: false,
  helper: undefined,
  size: Size.Md,
  href: undefined,
  isSkeleton: undefined,
});

/* The label, value and helper `Text` / `Heading` draw their own bars from this flag; the trend is masked here. */
const skeleton = useSkeletonState(() => props.isSkeleton);
provideSkeletonState(skeleton);

/** A value that has not arrived yet draws a short bar rather than the heading's long empty-line default. */
const valueSkeletonWidth = computed(() => (props.value === '' ? '4ch' : undefined));

const emit = defineEmits<{
  /** Fires when the tile is clicked; a bound `@click` makes the tile a button named by its label. */
  click: [event: MouseEvent];
}>();

const hasClick = useHasListener('click');
const el = useTemplateRef<HTMLDivElement>('el');
const detailId = useId();

const valueSize = computed(() => StatCardValueSize[props.size]);

/* The arrow follows the sign; the colour follows whether that direction is good. */
const direction = computed(() => Math.sign(props.trend?.value ?? 0));
const trendIcon = computed(() => (direction.value > 0 ? TrendingUp : direction.value < 0 ? TrendingDown : Minus));
const trendTone = computed(() => {
  if (direction.value === 0) return 'text-muted-foreground';
  const isGood = props.isLowerBetter ? direction.value < 0 : direction.value > 0;
  return isGood ? 'text-success-soft-foreground' : 'text-destructive-soft-foreground';
});
const trendReadout = computed(() => {
  const trend = props.trend;
  if (!trend) return '';
  if (trend.text !== undefined) return String(trend.text);
  return `${trend.value > 0 ? '+' : ''}${trend.value}%`;
});

/** The link target, kept only for a navigation scheme: a `javascript:` address makes no link. */
const safeHref = computed(() => UrlExtensions.safeNavigation(props.href));

const controlTag = computed(() => {
  if (safeHref.value !== undefined) return HtmlElement.Anchor;
  return hasClick.value ? HtmlElement.Button : undefined;
});

/* A clickable tile keeps its block content outside the control: the label is the control, stretched over the tile. */
const { classes, rest } = useRootAttrs(() => ['flex flex-col gap-1', controlTag.value && StatCardInteractiveClass]);

const trendClasses = computed(() => cn('inline-flex items-center gap-0.5 text-xs font-medium', trendTone.value));

/** Checks for the supporting line; read during render, since slot presence is not reactive. */
function hasHelper(): boolean {
  return props.helper !== undefined || Boolean(slots.helper);
}

defineExpose({ el });
</script>

<template>
  <div
    ref="el"
    :data-skeleton="skeleton.isSkeleton.value || undefined"
    :aria-busy="props.isSkeleton || undefined"
    :inert="props.isSkeleton || undefined"
    v-bind="rest"
    :class="classes"
  >
    <Text :size="Size.Sm" :tone="TextTone.Muted">
      <component
        :is="controlTag"
        v-if="controlTag"
        :href="safeHref"
        :type="controlTag === HtmlElement.Button ? ButtonType.Button : undefined"
        :aria-describedby="detailId"
        :class="StatCardControlClass"
        @click="emit('click', $event)"
        ><slot name="label">{{ props.label }}</slot></component
      ><slot v-else name="label">{{ props.label }}</slot>
    </Text>
    <div :id="detailId" class="flex flex-col gap-1">
      <Heading :level="3" :size="valueSize" :weight="FontWeight.Bold" :skeleton-width="valueSkeletonWidth">
        <slot name="value">{{ props.value }}</slot>
      </Heading>
      <span v-if="props.trend" :class="cn('mt-1', trendClasses)">
        <SkeletonStateLine :is-skeleton="skeleton.isSkeleton.value">
          <Icon :icon="trendIcon" :size="12" />
          {{ trendReadout }}
          <span v-if="props.trend.label" class="font-normal text-muted-foreground"> {{ props.trend.label }}</span>
        </SkeletonStateLine>
      </span>
      <Text v-if="hasHelper()" :size="Size.Xs" :tone="TextTone.Muted" :class="!props.trend && 'mt-1'">
        <slot name="helper">{{ props.helper }}</slot>
      </Text>
    </div>
  </div>
</template>

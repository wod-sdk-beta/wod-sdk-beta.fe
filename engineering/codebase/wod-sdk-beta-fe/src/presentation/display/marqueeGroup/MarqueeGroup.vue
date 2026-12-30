<script lang="ts">
import { Gap } from '../../../foundation/styles';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines the MarqueeGroup scroll direction. */
export const MarqueeGroupDirection = {
  /** Refers to leftward horizontal scroll. */
  Left: 'left',
  /** Refers to rightward horizontal scroll. */
  Right: 'right',
  /** Refers to upward vertical scroll. */
  Up: 'up',
  /** Refers to downward vertical scroll. */
  Down: 'down',
} as const;

export type MarqueeGroupDirection = (typeof MarqueeGroupDirection)[keyof typeof MarqueeGroupDirection];

/** Defines props for the marquee. */
export interface MarqueeGroupProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The scroll direction. Default `left`. */
  readonly direction?: MarqueeGroupDirection;

  /** How long one copy of the content takes to pass, in ms. Default `30000`. */
  readonly durationMs?: number;

  /** The pause-while-hovered behaviour. Default `true`. */
  readonly canPauseOnHover?: boolean;

  /** The localized name of the pause button. It stays the same while paused; `aria-pressed` carries the state. */
  readonly pauseLabel?: string;

  /** The space between repeated items, a step of the spacing scale. Default `Gap.Step12`, 3rem. */
  readonly gap?: Gap;
}

/** @internal The two copies of the track; the second is the hidden one that closes the loop at -50%. */
const CopyIndexes = [0, 1] as const;

/** @internal A row that starts at the left in every page direction, as the keyframes move it by its left edge. */
const RowClass = 'flex rtl:flex-row-reverse';
</script>

<script setup lang="ts">
import { computed, normalizeStyle, ref, useAttrs, useTemplateRef } from 'vue';
import { useReducedMotion } from '../../../foundation/device';
import { useLocaleDefaults } from '../../../foundation/i18n';
import { cn, useRootAttrs } from '../../../foundation/styles';
import MotionPauseButton from '../MotionPauseButton.vue';

/** Renders children scrolling continuously, duplicated once for a seamless loop. */
defineOptions({ name: 'MarqueeGroup', inheritAttrs: false });

/** The scrolled content, rendered once per copy. */
defineSlots<{ default(): unknown }>();

const componentProps = withDefaults(defineProps<MarqueeGroupProps>(), {
  direction: MarqueeGroupDirection.Left,
  durationMs: 30_000,
  canPauseOnHover: true,
  gap: Gap.Step12,
});
const props = useLocaleDefaults(componentProps, 'MarqueeGroup', {
  pauseLabel: 'Pause animation',
});

const attrs = useAttrs();
const el = useTemplateRef<HTMLDivElement>('el');
const reducedMotion = useReducedMotion();
const isPaused = ref(false);

const isHorizontal = computed(
  () => props.direction === MarqueeGroupDirection.Left || props.direction === MarqueeGroupDirection.Right,
);
const isReversed = computed(
  () => props.direction === MarqueeGroupDirection.Right || props.direction === MarqueeGroupDirection.Down,
);
const animationName = computed(() => (isHorizontal.value ? 'marquee-x' : 'marquee-y'));

const { classes, rest } = useRootAttrs(
  () => ['group/marquee relative overflow-hidden', isHorizontal.value ? RowClass : 'flex flex-col'],
  ['style'],
);

/** The gap as a length of the spacing token. */
const gapLength = computed(() => `calc(var(--spacing) * ${props.gap})`);

/** The gap token, then the caller's `style`, which wins. */
const styles = computed(() => normalizeStyle([{ '--marquee-gap': gapLength.value }, attrs.style]));

const trackClasses = computed(() =>
  cn(
    'flex shrink-0',
    isHorizontal.value ? 'items-center' : 'flex-col items-center',
    props.canPauseOnHover && 'group-hover/marquee:[animation-play-state:paused]',
    'group-focus-within/marquee:[animation-play-state:paused]',
  ),
);

/* An empty play state drops the shorthand's own, so the hover and focus classes can pause the track. */
const trackStyle = computed(() => ({
  animation: reducedMotion.value
    ? undefined
    : `${animationName.value} ${props.durationMs}ms linear infinite ${isReversed.value ? 'reverse' : 'normal'}`,
  animationPlayState: isPaused.value ? ('paused' as const) : undefined,
}));

const copyClasses = computed(() =>
  cn('shrink-0', isHorizontal.value ? 'flex items-center' : 'flex flex-col items-center'),
);

/** The gap between items, and half of it at each end so the seam between the copies measures the same. */
const copyStyle = computed(() => {
  const halfGap = `calc(var(--spacing) * ${props.gap} / 2)`;
  return {
    gap: gapLength.value,
    paddingInline: isHorizontal.value ? halfGap : '0px',
    paddingBlock: isHorizontal.value ? '0px' : halfGap,
  };
});

defineExpose({ el });
</script>

<template>
  <div ref="el" role="marquee" :data-direction="props.direction" v-bind="rest" :class="classes" :style="styles">
    <!-- Each copy is half of the one animated track, so the -50% keyframes loop seamlessly. -->
    <div :class="trackClasses" :style="trackStyle">
      <div
        v-for="copy in CopyIndexes"
        :key="copy"
        :aria-hidden="copy === 1"
        :inert="copy === 1"
        :class="copyClasses"
        :style="copyStyle"
      >
        <slot />
      </div>
    </div>
    <!-- Sticks to the end of the box, since the track before it is longer than the box. -->
    <MotionPauseButton
      v-if="!reducedMotion"
      v-model="isPaused"
      :label="props.pauseLabel"
      class="sticky right-0 bottom-0 z-10 shrink-0 bg-background"
    />
  </div>
</template>

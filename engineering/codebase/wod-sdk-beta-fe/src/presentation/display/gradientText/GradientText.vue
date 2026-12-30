<script lang="ts">
import { HtmlElement } from '../../../foundation/dom';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines the gradient sweep direction. */
export const GradientTextDirection = {
  /** Refers to a left-to-right sweep. */
  Right: 'right',
  /** Refers to a right-to-left sweep. */
  Left: 'left',
  /** Refers to a bottom-to-top sweep. */
  Top: 'top',
  /** Refers to a top-to-bottom sweep. */
  Bottom: 'bottom',
  /** Refers to a bottom-left-to-top-right sweep. */
  TopRight: 'topRight',
  /** Refers to a top-left-to-bottom-right sweep. */
  BottomRight: 'bottomRight',
  /** Refers to a top-right-to-bottom-left sweep. */
  TopLeft: 'topLeft',
  /** Refers to a bottom-right-to-top-left sweep. */
  BottomLeft: 'bottomLeft',
} as const;

export type GradientTextDirection = (typeof GradientTextDirection)[keyof typeof GradientTextDirection];

/** Defines props for the gradient text. */
export interface GradientTextProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The first color stop. Default `var(--color-primary)`. */
  readonly from?: string;

  /** The optional middle color stop. */
  readonly via?: string;

  /** The last color stop. Default `var(--color-accent, var(--color-primary))`. */
  readonly to?: string;

  /** The sweep direction. Default `right`. */
  readonly direction?: GradientTextDirection;

  /** The gradient-pan animation, skipped under `prefers-reduced-motion`. */
  readonly isAnimated?: boolean;

  /** The localized name of the pause button. It stays the same while paused; `aria-pressed` carries the state. */
  readonly pauseLabel?: string;

  /** The rendered tag. Default `span`. */
  readonly as?: HtmlElement;
}

/** @internal The CSS angle of each sweep direction. */
const DirectionDegrees: Readonly<Record<GradientTextDirection, number>> = {
  [GradientTextDirection.Right]: 90,
  [GradientTextDirection.Left]: 270,
  [GradientTextDirection.Top]: 0,
  [GradientTextDirection.Bottom]: 180,
  [GradientTextDirection.TopRight]: 45,
  [GradientTextDirection.BottomRight]: 135,
  [GradientTextDirection.BottomLeft]: 225,
  [GradientTextDirection.TopLeft]: 315,
};
</script>

<script setup lang="ts">
import { computed, normalizeStyle, ref, useAttrs, useTemplateRef } from 'vue';
import { useLocaleDefaults } from '../../../foundation/i18n';
import { useRootAttrs } from '../../../foundation/styles';
import MotionPauseButton from '../MotionPauseButton.vue';

/** Renders text filled with a gradient, which `isAnimated` pans; reduced motion holds it still. */
defineOptions({ name: 'GradientText', inheritAttrs: false });

/** The gradient-filled copy. */
defineSlots<{ default(): unknown }>();

const componentProps = withDefaults(defineProps<GradientTextProps>(), {
  from: 'var(--color-primary)',
  via: undefined,
  to: 'var(--color-accent, var(--color-primary))',
  direction: GradientTextDirection.Right,
  isAnimated: undefined,
  as: HtmlElement.Span,
});
const props = useLocaleDefaults(componentProps, 'GradientText', {
  pauseLabel: 'Pause animation',
});

const isPaused = ref(false);
const attrs = useAttrs();
const el = useTemplateRef<HTMLElement>('el');

const stops = computed(() => (props.via ? `${props.from}, ${props.via}, ${props.to}` : `${props.from}, ${props.to}`));

/** Twice the box along the sweep, which is the room the pan moves in. */
const panSize = computed(() =>
  props.direction === GradientTextDirection.Top || props.direction === GradientTextDirection.Bottom
    ? '100% 200%'
    : '200% 100%',
);

const { classes, rest } = useRootAttrs(
  () => [
    'inline-block bg-clip-text text-transparent',
    props.isAnimated && 'motion-safe:animate-[gradient-shift_4s_ease-in-out_infinite]',
  ],
  ['style'],
);

/** The gradient, then the caller's `style`, which wins; the reader's pause outranks both. */
const styles = computed(() =>
  normalizeStyle([
    {
      backgroundImage: `linear-gradient(${DirectionDegrees[props.direction]}deg, ${stops.value})`,
      backgroundSize: props.isAnimated ? panSize.value : undefined,
    },
    attrs.style,
    { animationPlayState: isPaused.value ? 'paused' : undefined },
  ]),
);

defineExpose({ el });
</script>

<template>
  <component :is="props.as" ref="el" v-bind="rest" :class="classes" :style="styles">
    <slot />
  </component>
  <MotionPauseButton v-if="isAnimated" v-model="isPaused" :label="props.pauseLabel" class="ms-2 motion-reduce:hidden" />
</template>

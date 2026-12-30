<script lang="ts">
import { AbsolutePositionPreset, type AbsolutePosition, type SizeValue } from '../../../foundation/styles';
import type { PresenceAnimationDurationProp } from '../../../foundation/animation';
import { AnchorLayoutTransition, AnchorLayoutVisibilityMode } from './AnchorLayout.variants';

/** Defines where an `AnchorLayout` sits: a corner, an edge or the center, or raw insets. */
export type AnchorLayoutPosition = AbsolutePosition;

/** Defines what reveals an `AnchorLayout` while it is mounted. */
export const AnchorLayoutAppearOn = {
  /** Refers to an always-visible overlay. */
  Always: AnchorLayoutVisibilityMode.Always,
  /** Refers to reveal on hover, and on focus within. */
  Hover: AnchorLayoutVisibilityMode.Hover,
  /** Refers to reveal on focus within. */
  FocusWithin: AnchorLayoutVisibilityMode.FocusWithin,
} as const;

export type AnchorLayoutAppearOn = (typeof AnchorLayoutAppearOn)[keyof typeof AnchorLayoutAppearOn];

export { AnchorLayoutTransition };
export type AnchorLayoutDuration = PresenceAnimationDurationProp;

/** Defines props for an `AnchorLayout`; of the fallthrough attributes only `class` and `style` reach the overlay. */
export interface AnchorLayoutProps {
  /** A preset corner, edge or center by writing direction, or raw inset offsets. Default `top-end`. */
  readonly position?: AnchorLayoutPosition;

  /** The distance from the edge for a preset position, unused with raw insets. Default `0.5rem`. */
  readonly inset?: SizeValue;

  /** The stacking order. Default 10. */
  readonly zIndex?: number | string;

  /** What reveals it while mounted; `hover` and `focusWithin` need `class="group"` on the parent. Default `always`. */
  readonly appearOn?: AnchorLayoutAppearOn;

  /** Whether it is mounted; it unmounts after its exit transition. Unset, it stays mounted. */
  readonly isOpen?: boolean;

  /** The show and hide effect. Default `fade` when anything reveals or mounts it, else `none`. */
  readonly transition?: AnchorLayoutTransition;

  /** The duration in ms: one number, or enter and exit apart. Default 200. */
  readonly transitionDurationMs?: AnchorLayoutDuration;

  /** The CSS timing function. Default `ease-out`. */
  readonly transitionEasing?: string;

  /** Whether the overlay merges into its single child instead of wrapping it. Default `true`. */
  readonly asChild?: boolean;
}
</script>

<script setup lang="ts">
import { computed, normalizeStyle, useAttrs } from 'vue';
import { TransitionExtensions } from '../../../foundation/animation';
import { HtmlElement } from '../../../foundation/dom';
import { Presence, Primitive } from '../../../foundation/primitives';
import { CssExtensions, useRootAttrs, type AbsoluteInsetOverrides } from '../../../foundation/styles';
import { CustomPosition, overlayVariants } from './AnchorLayout.variants';

/** Renders an overlay anchored to its nearest positioned ancestor, such as a corner control on an image. */
defineOptions({ name: 'AnchorLayout', inheritAttrs: false });

defineSlots<{
  /** A single element when `asChild`, else any content. */
  default(): unknown;
}>();

/* `isOpen` owns an `undefined` default: an absent `Boolean` prop otherwise arrives as `false`, which unmounts. */
const props = withDefaults(defineProps<AnchorLayoutProps>(), {
  position: AbsolutePositionPreset.TopEnd,
  zIndex: 10,
  appearOn: AnchorLayoutAppearOn.Always,
  asChild: true,
  isOpen: undefined,
  transition: undefined,
  transitionDurationMs: undefined,
  transitionEasing: undefined,
  inset: undefined,
});

const attrs = useAttrs();

const isPresenceMode = computed(() => props.isOpen !== undefined);
const isCustomPosition = computed(() => typeof props.position === 'object' && props.position !== null);

const effectiveTransition = computed<AnchorLayoutTransition>(
  () =>
    props.transition ??
    (isPresenceMode.value || props.appearOn !== AnchorLayoutAppearOn.Always
      ? AnchorLayoutTransition.Fade
      : AnchorLayoutTransition.None),
);

const { classes } = useRootAttrs(() =>
  overlayVariants({
    position: isCustomPosition.value ? CustomPosition : (props.position as AbsolutePositionPreset),
    visibilityMode: isPresenceMode.value ? AnchorLayoutVisibilityMode.Presence : props.appearOn,
    transition: effectiveTransition.value,
  }),
);

/** The caller's `style` first, so the declarations below win. */
const inlineStyle = computed(() => {
  const { enter, exit } = TransitionExtensions.resolveDuration(props.transitionDurationMs);

  const own: Record<string, string | number> = {
    zIndex: props.zIndex,
    // Exit is the resting duration; the reveal states switch to enter.
    '--ui-overlay-enter': `${enter}ms`,
    '--ui-overlay-exit': `${exit}ms`,
  };

  if (props.inset !== undefined) {
    own['--ui-overlay-inset'] = CssExtensions.toCss(props.inset);
  }

  if (props.transitionEasing) {
    own.transitionTimingFunction = props.transitionEasing;
  }

  if (isCustomPosition.value) {
    const p = props.position as AbsoluteInsetOverrides;
    if (p.top !== undefined) own.top = CssExtensions.toCss(p.top);
    if (p.end !== undefined) own.insetInlineEnd = CssExtensions.toCss(p.end);
    if (p.bottom !== undefined) own.bottom = CssExtensions.toCss(p.bottom);
    if (p.start !== undefined) own.insetInlineStart = CssExtensions.toCss(p.start);
  }

  return normalizeStyle([attrs.style, own]);
});
</script>

<template>
  <Presence v-if="isPresenceMode" :is-present="props.isOpen === true">
    <Primitive :as="HtmlElement.Div" :as-child="props.asChild" :class="classes" :style="inlineStyle">
      <slot />
    </Primitive>
  </Presence>

  <Primitive v-else :as="HtmlElement.Div" :as-child="props.asChild" :class="classes" :style="inlineStyle">
    <slot />
  </Primitive>
</template>

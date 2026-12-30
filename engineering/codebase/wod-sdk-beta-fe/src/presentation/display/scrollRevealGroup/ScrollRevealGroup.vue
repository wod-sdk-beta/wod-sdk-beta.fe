<script lang="ts">
import { HtmlElement } from '../../../foundation/dom';
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines the ScrollRevealGroup enter-viewport animation. */
export const ScrollRevealGroupEffect = {
  /** Refers to a plain opacity fade. */
  Fade: 'fade',
  /** Refers to a fade + upward slide. */
  SlideUp: 'slideUp',
  /** Refers to a fade + downward slide. */
  SlideDown: 'slideDown',
  /** Refers to a fade + leftward slide. */
  SlideLeft: 'slideLeft',
  /** Refers to a fade + rightward slide. */
  SlideRight: 'slideRight',
  /** Refers to a fade + scale-in zoom. */
  Zoom: 'zoom',
} as const;

export type ScrollRevealGroupEffect = (typeof ScrollRevealGroupEffect)[keyof typeof ScrollRevealGroupEffect];

/** Defines props for the scroll reveal group. */
export interface ScrollRevealGroupProps extends /* @vue-ignore */ NativeElementAttributes {
  /** The enter animation. Default `fade`. */
  readonly effect?: ScrollRevealGroupEffect;

  /** The transition length in ms. Default `600`. */
  readonly durationMs?: number;

  /** The transition delay in ms. Default `0`. */
  readonly delayMs?: number;

  /** The visible fraction that counts as revealed; content too large for it reveals at once. Default `0.1`. */
  readonly threshold?: number;

  /** The reveal-once flag; `false` hides the content again when it scrolls out. Default `true`. */
  readonly isOnce?: boolean;

  /** The rendered tag. Default `div`. */
  readonly as?: HtmlElement;
}

/** @internal The transform each effect starts from. */
const HiddenTransforms: Readonly<Record<ScrollRevealGroupEffect, string>> = {
  [ScrollRevealGroupEffect.Fade]: '',
  [ScrollRevealGroupEffect.SlideUp]: 'translateY(20px)',
  [ScrollRevealGroupEffect.SlideDown]: 'translateY(-20px)',
  [ScrollRevealGroupEffect.SlideLeft]: 'translateX(20px)',
  [ScrollRevealGroupEffect.SlideRight]: 'translateX(-20px)',
  [ScrollRevealGroupEffect.Zoom]: 'scale(0.95)',
};
</script>

<script setup lang="ts">
import { computed, normalizeStyle, onBeforeUnmount, ref, useAttrs, useTemplateRef, watch } from 'vue';
import { useReducedMotion } from '../../../foundation/device';
import { observeIntersection, supportsIntersectionObserver, type Disposer } from '../../../foundation/observers';
import { useRootAttrs } from '../../../foundation/styles';

/** Renders its content hidden until it enters the viewport, then fades it in; reduced motion shows it at once. */
defineOptions({ name: 'ScrollRevealGroup', inheritAttrs: false });

defineSlots<{
  /** The revealed content. */
  default(): unknown;
}>();

const props = withDefaults(defineProps<ScrollRevealGroupProps>(), {
  effect: ScrollRevealGroupEffect.Fade,
  durationMs: 600,
  delayMs: 0,
  threshold: 0.1,
  isOnce: true,
  as: HtmlElement.Div,
});

const attrs = useAttrs();
const el = useTemplateRef<HTMLElement>('el');
const reducedMotion = useReducedMotion();

const isRevealed = ref(false);
let disconnect: Disposer | undefined;

function stopWatching(): void {
  disconnect?.();
  disconnect = undefined;
}

/** Watches the element, or reveals it at once where motion is off or nothing can watch it. */
function observe(): void {
  stopWatching();
  if (reducedMotion.value || !supportsIntersectionObserver()) {
    isRevealed.value = true;
    return;
  }

  const node = el.value;
  if (!node || (isRevealed.value && props.isOnce)) return;
  disconnect = observeIntersection(
    node,
    (entry) => {
      if (isInView(entry)) {
        isRevealed.value = true;
        if (props.isOnce) stopWatching();
      } else if (!props.isOnce) {
        isRevealed.value = false;
      }
    },
    // Zero too, so content that never fits its threshold still reports its first pixel.
    { threshold: [0, props.threshold] },
  );
}

/** Whether `threshold` of the content is on screen, or any of it where the screen cannot hold that much. */
function isInView({
  isIntersecting,
  intersectionRatio,
  boundingClientRect,
  rootBounds,
}: IntersectionObserverEntry): boolean {
  if (!isIntersecting) return false;
  const { width, height } = rootBounds ?? { width: window.innerWidth, height: window.innerHeight };
  const mostVisible = Math.min(1, width / boundingClientRect.width) * Math.min(1, height / boundingClientRect.height);
  // Browsers keep thresholds and ratios in single precision.
  return Math.fround(intersectionRatio) >= Math.fround(props.threshold) || mostVisible < props.threshold;
}

watch([el, reducedMotion, () => props.threshold, () => props.isOnce], observe, { flush: 'post' });

onBeforeUnmount(stopWatching);

const { classes, rest } = useRootAttrs(undefined, ['style']);

/** The caller's `style` comes last, so it wins. */
const styles = computed(() => {
  const isShown = isRevealed.value || reducedMotion.value;
  const timing = `${props.durationMs}ms ease-out ${props.delayMs}ms`;
  return normalizeStyle([
    {
      opacity: isShown ? 1 : 0,
      transform: isShown ? 'none' : HiddenTransforms[props.effect],
      transition: reducedMotion.value ? undefined : `opacity ${timing}, transform ${timing}`,
    },
    attrs.style,
  ]);
});

defineExpose({ el });
</script>

<template>
  <component
    :is="props.as"
    ref="el"
    :data-revealed="isRevealed || undefined"
    v-bind="rest"
    :class="classes"
    :style="styles"
  >
    <slot />
  </component>
</template>

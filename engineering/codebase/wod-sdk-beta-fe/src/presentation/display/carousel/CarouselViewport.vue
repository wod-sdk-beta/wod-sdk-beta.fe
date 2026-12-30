<script lang="ts">
import type { NativeElementAttributes } from '../../forms/NativeElementAttributes';

/** Defines props for the clipping frame; `aria-label` stays a fallthrough attribute. */
export interface CarouselViewportProps extends /* @vue-ignore */ NativeElementAttributes {
  /** Lets a horizontal touch or pen swipe step one slide, unless a slide owns such drags. Default `true`. */
  readonly canSwipe?: boolean;
}

/** @internal The horizontal travel, in CSS pixels, that turns a touch drag into a swipe. */
const SwipeDistance = 48;

/** @internal Presses that start on these keep their own horizontal drag: a range, a caret, a selection. */
const SwipeExempt = 'input, textarea, select, [contenteditable]:not([contenteditable="false"])';
</script>

<script setup lang="ts">
import { computed, onBeforeUnmount, useAttrs, useTemplateRef } from 'vue';
import { AriaAttribute, isRightToLeft, KeyExtensions, PointerKind } from '../../../foundation/dom';
import { useLocale } from '../../../foundation/i18n';
import { useRootAttrs } from '../../../foundation/styles';
import { useCarouselContext } from './CarouselContext';
import { CarouselViewportClass } from './Carousel.variants';

/** Renders the clipping frame and owns the arrow keys and the swipe; the swipe never captures the pointer. */
defineOptions({ name: 'CarouselViewport', inheritAttrs: false });

/** The `CarouselSlides` content. */
defineSlots<{ default(): unknown }>();

const props = withDefaults(defineProps<CarouselViewportProps>(), { canSwipe: true });

const locale = useLocale();
const attrs = useAttrs();
const el = useTemplateRef<HTMLDivElement>('el');
const carousel = useCarouselContext();

/** A swipe needs somewhere to go; until then the frame keeps the page's own touch handling. */
const isSwipeable = computed(() => props.canSwipe && carousel.count > 1);

/** The accessible label of the frame. Default `'Carousel'`. */
const ariaLabel = computed(
  () => (attrs[AriaAttribute.Label] as string | undefined) ?? locale.t('CarouselViewport.label', undefined, 'Carousel'),
);

/** Runs after the caller's `keydown`, which `rest` binds first; a prevented default holds the slide. */
function onKeydown(event: KeyboardEvent): void {
  if (event.defaultPrevented || KeyExtensions.isComposing(event) || event.target !== event.currentTarget) return;
  const { next, previous } = KeyExtensions.inlineKeys(isRightToLeft(el.value));
  if (event.key !== next && event.key !== previous) return;
  event.preventDefault();
  if (event.key === next) carousel.next();
  else carousel.prev();
}

/** Where the press began; `null` between gestures and after a second finger lands. */
let swipe: { readonly x: number; readonly y: number; readonly pointerId: number } | null = null;
/** Set by a swipe's release, so the click a pen fires on the element it lifted from does not also activate it. */
let isClickSwallowed = false;
let swallowTimer: number | undefined;

/** Records the press without capturing it, so a tap still clicks the link or button it pressed. */
function onPointerdown(event: PointerEvent): void {
  if (swipe !== null && swipe.pointerId !== event.pointerId) {
    swipe = null; // A second finger: a pinch, not a swipe.
    return;
  }
  const target = event.target instanceof Element ? event.target : null;
  if (
    event.defaultPrevented ||
    !isSwipeable.value ||
    event.pointerType === PointerKind.Mouse ||
    !event.isPrimary ||
    target?.closest(SwipeExempt)
  )
    return;
  swipe = { x: event.clientX, y: event.clientY, pointerId: event.pointerId };
}

/** Steps one slide when the release travelled far enough, and further across than down. */
function onPointerup(event: PointerEvent): void {
  const start = swipe;
  swipe = null;
  if (event.defaultPrevented || start === null || start.pointerId !== event.pointerId) return;
  const travel = event.clientX - start.x;
  if (Math.abs(travel) < SwipeDistance || Math.abs(travel) < Math.abs(event.clientY - start.y)) return;
  if (travel < 0 !== isRightToLeft(el.value)) carousel.next();
  else carousel.prev();
  isClickSwallowed = true;
  window.clearTimeout(swallowTimer);
  /* The release's own click arrives in the same task; anything later is a new activation. */
  swallowTimer = window.setTimeout(() => {
    isClickSwallowed = false;
  });
}

/** Drops the press the browser took: a vertical scroll, or a lost contact. */
function onPointercancel(): void {
  swipe = null;
}

function onClickCapture(event: MouseEvent): void {
  if (!isClickSwallowed) return;
  isClickSwallowed = false;
  event.preventDefault();
  event.stopPropagation();
}

onBeforeUnmount(() => {
  swipe = null;
  window.clearTimeout(swallowTimer);
});

const { classes, rest } = useRootAttrs(
  () => [CarouselViewportClass.Root, isSwipeable.value && CarouselViewportClass.Swipeable],
  [AriaAttribute.Label],
);

defineExpose({ el });
</script>

<template>
  <div
    ref="el"
    role="group"
    :aria-roledescription="locale.t('CarouselViewport.carousel', undefined, 'carousel')"
    :aria-label="ariaLabel"
    :tabindex="0"
    v-bind="rest"
    :class="classes"
    @keydown="onKeydown"
    @pointerdown="onPointerdown"
    @pointerup="onPointerup"
    @pointercancel="onPointercancel"
    @click.capture="onClickCapture"
  >
    <slot />
  </div>
</template>

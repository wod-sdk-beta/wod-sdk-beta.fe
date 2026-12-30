<script lang="ts">
import type { ButtonHTMLAttributes } from 'vue';
import { AriaAttribute, ButtonType } from '../../../foundation/dom';
import { FloatingCorner } from '../../../foundation/styles';

/** Defines props for the back-to-top button. */
export interface BackToTopButtonProps extends /* @vue-ignore */ ButtonHTMLAttributes {
  /** The scroll distance (px) before the button appears. Default 400. */
  readonly threshold?: number;

  /** The scrollable element to scope to. Defaults to the window. */
  readonly scrollContainer?: HTMLElement | null;

  /** The anchor position on the viewport, named by the writing direction. Default `bottom-end`. */
  readonly position?: FloatingCorner;

  /** The visible label. Omit for icon-only. Prefer the `label` slot. */
  readonly label?: string | number;

  /** A CSS selector for the element that takes focus after the scroll. Default `main`, then the first focusable. */
  readonly focusTarget?: string;

  /** The button type. Default `ButtonType.Button`. */
  readonly type?: ButtonType;
}

/** @internal The first control of a page without a `main`. */
const FirstControlSelector = 'a[href], button:not([disabled]), input:not([disabled]), [tabindex]';

/** @internal An element that takes focus as it is. */
const FocusableSelector = 'a[href], button, input, select, textarea, [tabindex]';
</script>

<script setup lang="ts">
import { computed, shallowRef, useAttrs, useTemplateRef, watchPostEffect } from 'vue';
import { ArrowUp } from 'lucide-vue-next';
import { useReducedMotion } from '../../../foundation/device';
import { useHasSlot } from '../../../foundation/dom';
import { useLocale } from '../../../foundation/i18n';
import { Icon } from '../../../foundation/icons';
import { FloatingCornerClass, useRootAttrs } from '../../../foundation/styles';
import { BackToTopButtonClass } from './BackToTopButton.variants';

/** Renders a floating button that appears past a scroll threshold and returns the page to the top. */
defineOptions({ name: 'BackToTopButton', inheritAttrs: false });

const props = withDefaults(defineProps<BackToTopButtonProps>(), {
  threshold: 400,
  position: FloatingCorner.BottomEnd,
  type: ButtonType.Button,
  scrollContainer: null,
  focusTarget: undefined,
});

defineSlots<{
  /** The visible label beside the arrow. Falls back to the `label` prop, then to icon-only. */
  label?(): unknown;
}>();

const attrs = useAttrs();
const locale = useLocale();
const reducedMotion = useReducedMotion();

const isVisible = shallowRef(false);
const root = useTemplateRef<HTMLButtonElement>('root');

const hasLabelSlot = useHasSlot('label');
const hasLabel = computed(() => props.label !== undefined || hasLabelSlot.value);

/** The caller's `aria-label`; an icon-only button without one takes the locale's. */
const ariaLabel = computed(
  () =>
    (attrs[AriaAttribute.Label] as string | undefined) ??
    (hasLabel.value ? undefined : locale.t('BackToTopButton.label', undefined, 'Back to top')),
);

const { classes: rootClass, rest: passthroughAttrs } = useRootAttrs(
  () => [
    BackToTopButtonClass.Root,
    hasLabel.value ? BackToTopButtonClass.Labelled : BackToTopButtonClass.IconOnly,
    FloatingCornerClass[props.position],
  ],
  [AriaAttribute.Label],
);

/** Follows the scroll offset of the container, or of the window. */
watchPostEffect((onCleanup) => {
  if (typeof window === 'undefined') return;
  const element: HTMLElement | Window = props.scrollContainer ?? window;
  const read = (): void => {
    const offset = 'scrollY' in element ? (element as Window).scrollY : (element as HTMLElement).scrollTop;
    isVisible.value = offset >= props.threshold;
  };
  read();
  const target = element as EventTarget;
  target.addEventListener('scroll', read, { passive: true });
  onCleanup(() => target.removeEventListener('scroll', read));
});

/** Scrolls to the top, unless the caller's own click cancelled it. */
function handleClick(event: MouseEvent): void {
  if (event.defaultPrevented) return;
  const target = props.scrollContainer ?? window;
  if ('scrollTo' in target) {
    target.scrollTo({ top: 0, behavior: reducedMotion.value ? 'auto' : 'smooth' });
  }
  moveFocusOff();
}

/** Moves focus to the content, so it does not fall to the body when the button leaves. */
function moveFocusOff(): void {
  const doc = root.value?.ownerDocument;
  const next =
    (props.focusTarget ? doc?.querySelector<HTMLElement>(props.focusTarget) : null) ??
    doc?.querySelector<HTMLElement>('main') ??
    doc?.querySelector<HTMLElement>(FirstControlSelector);
  if (!next || next === root.value) return;
  if (!next.matches(FocusableSelector)) next.tabIndex = -1;
  next.focus({ preventScroll: true });
}

defineExpose({ el: root });
</script>

<template>
  <button
    v-if="isVisible"
    ref="root"
    :type="type"
    :aria-label="ariaLabel"
    :class="rootClass"
    v-bind="passthroughAttrs"
    @click="handleClick"
  >
    <Icon :icon="ArrowUp" :size="16" />
    <slot name="label">{{ label }}</slot>
  </button>
</template>

import { computed, onBeforeUnmount, watch, type ComponentPublicInstance, type ComputedRef, type Ref } from 'vue';
import { resolveElement } from '../../foundation/dom';
import type { OverlayContext } from './UseOverlayRoot';

/** Registers the rendered trigger with its root while it is mounted, as anchor and focus-return target. */
export function useOverlayTrigger(
  context: Pick<OverlayContext, 'triggerEl'>,
  inner: Readonly<Ref<ComponentPublicInstance | null>>,
): ComputedRef<HTMLElement | null> {
  const el = computed(() => resolveElement(inner.value));
  watch(
    el,
    (element) => {
      context.triggerEl.value = element;
    },
    { immediate: true, flush: 'post' },
  );

  // A panel that outlives its trigger stays where it stood, instead of following a detached element to the corner.
  onBeforeUnmount(() => {
    if (context.triggerEl.value === el.value) context.triggerEl.value = null;
  });
  return el;
}

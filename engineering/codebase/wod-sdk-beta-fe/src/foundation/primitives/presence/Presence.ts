import { cloneVNode, defineComponent, inject, onMounted, provide, shallowRef, watch, type VNode } from 'vue';
import { OpenState } from '../../dom/OpenState';
import { renderableChildren } from '../../dom/RenderableChildren';
import { resolveElement } from '../../dom/ResolveElement';
import { PresenceKey } from './PresenceContext';

/** Defines props for a child that plays its exit before it unmounts. */
export interface PresenceProps {
  /** Whether the child is present; false starts the exit. */
  readonly isPresent: boolean;
}

/** Reads a computed duration or delay list in ms. */
function parseTimes(value: string): ReadonlyArray<number> {
  return value.split(',').map((part) => {
    const trimmed = part.trim();
    const ms = trimmed.endsWith('ms') ? parseFloat(trimmed) : parseFloat(trimmed) * 1000;
    return Number.isFinite(ms) ? ms : 0;
  });
}

/** Returns the longest computed transition or animation, delay included, in ms. */
function getTotalDurationMs(node: HTMLElement): number {
  const cs = getComputedStyle(node);
  const maxOf = (durations: ReadonlyArray<number>, delays: ReadonlyArray<number>) =>
    durations.reduce((max, duration, i) => Math.max(max, duration + (delays[i % delays.length] ?? 0)), 0);
  return Math.max(
    maxOf(parseTimes(cs.transitionDuration), parseTimes(cs.transitionDelay)),
    maxOf(parseTimes(cs.animationDuration), parseTimes(cs.animationDelay)),
  );
}

/** Flushes the styles of the node and its subtree, so a change made right after starts a transition from them. */
function commitStyles(node: HTMLElement): void {
  void node.getBoundingClientRect();
}

/** @internal The time that stands in for two frames where none is painted (ms). */
const TwoFramesMs = 32;

/** @internal The time past the exit's own duration after which the child unmounts anyway (ms). */
const ExitMarginMs = 100;

/** Runs `cb` once, after two frames or `TwoFramesMs`, whichever lands first; returns a cancel function. */
function afterTwoFrames(cb: () => void): () => void {
  let settled = false;
  let raf1 = 0;
  let raf2 = 0;

  const clear = (): void => {
    if (typeof cancelAnimationFrame !== 'undefined') {
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
    }
    clearTimeout(timer);
  };

  const run = (): void => {
    if (settled) return;
    settled = true;
    clear();
    cb();
  };

  if (typeof requestAnimationFrame !== 'undefined') {
    raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(run);
    });
  }
  const timer = setTimeout(run, TwoFramesMs);

  return (): void => {
    settled = true;
    clear();
  };
}

/** Renders its child with a `data-state`, and keeps it mounted until its own exit animation or transition ends. */
export const Presence = defineComponent({
  name: 'Presence',
  props: {
    isPresent: { type: Boolean, required: true },
  },
  setup(props, { slots }) {
    const isOwnerPresent = inject(PresenceKey, () => true);
    provide(PresenceKey, () => props.isPresent && isOwnerPresent());

    const rendered = shallowRef(props.isPresent);
    const dataState = shallowRef<OpenState>(OpenState.Closed);
    const node = shallowRef<HTMLElement | null>(null);

    const setNode = (value: unknown): void => {
      node.value = resolveElement(value);
    };

    const isMounted = shallowRef(false);
    onMounted(() => {
      isMounted.value = true;
    });

    /** Mounts the child closed, commits that style and flips it open in the same task, before any paint. */
    watch(
      [() => props.isPresent, rendered, dataState, node, isMounted],
      ([isPresent]) => {
        if (!isPresent) return;
        if (!rendered.value) {
          rendered.value = true;
          return;
        }
        if (dataState.value === OpenState.Open) return;
        // An immediate watcher also runs on the server, which must render the closed state the client starts from.
        if (typeof window === 'undefined') return;
        const el = node.value;
        // Wait for the closed child's node; one that never resolves to an element opens once mounted.
        if (!el && !isMounted.value) return;
        if (el) {
          commitStyles(el);
          el.setAttribute('data-state', OpenState.Open);
        }
        dataState.value = OpenState.Open;
      },
      { immediate: true, flush: 'post' },
    );

    /** Flips the child closed, then unmounts it when its exit ends, or at once when none starts. */
    watch(
      () => props.isPresent,
      (isPresent, _previous, onCleanup) => {
        if (isPresent) return;
        const el = node.value;
        if (!el) {
          rendered.value = false;
          return;
        }
        let started = false;
        const startedAt = performance.now();
        let duration = 0;
        const onStart = (event: Event) => {
          if (event.target === el) started = true;
        };
        const onEnd = (event: Event) => {
          if (event.target !== el) return;
          // One element may animate several properties; the first completed property does not end presence.
          if (el.getAnimations) {
            if (el.getAnimations().some((animation) => animation.playState === 'running' || animation.pending)) return;
          } else if (performance.now() - startedAt < duration) return;
          rendered.value = false;
        };
        el.addEventListener('animationstart', onStart);
        el.addEventListener('transitionrun', onStart);
        el.addEventListener('animationend', onEnd);
        el.addEventListener('transitionend', onEnd);
        // Flip the DOM now, not at the next render, so the detection below sees what the closed state starts.
        el.setAttribute('data-state', OpenState.Closed);
        dataState.value = OpenState.Closed;
        duration = getTotalDurationMs(el);

        // Armed outside the frame callback: a page that is never painted must still unmount the child.
        const safety = setTimeout(() => {
          rendered.value = false;
        }, duration + ExitMarginMs);

        const cancelFrames = afterTwoFrames(() => {
          const animating = started || (el.getAnimations?.().length ?? 0) > 0;
          if (!animating) rendered.value = false;
        });

        onCleanup(() => {
          el.removeEventListener('animationstart', onStart);
          el.removeEventListener('transitionrun', onStart);
          el.removeEventListener('animationend', onEnd);
          el.removeEventListener('transitionend', onEnd);
          cancelFrames();
          clearTimeout(safety);
        });
      },
      { immediate: true, flush: 'post' },
    );

    return (): VNode | null => {
      if (!rendered.value) return null;
      const child = renderableChildren(slots.default?.())[0];
      if (!child) return null;
      // `mergeRef` keeps a ref the caller already put on the child.
      return cloneVNode(child, { 'data-state': dataState.value, ref: setNode }, true);
    };
  },
});

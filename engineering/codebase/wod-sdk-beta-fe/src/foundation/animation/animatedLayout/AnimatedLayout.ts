// A container that FLIP-animates its children to new positions when their order or count changes.

import {
  cloneVNode,
  defineComponent,
  h,
  onMounted,
  onScopeDispose,
  onUpdated,
  ref,
  type PropType,
  type SlotsType,
  type StyleValue,
  type VNode,
} from 'vue';

import { useReducedMotion } from '../../device';
import { renderableChildren } from '../../dom/RenderableChildren';

import type { AnimationHandle } from '../Animate';
import { addRunOffset, measurePageRect, playFlipBetween, type FlipOptions, type RectLike } from '../Flip';

/** The attribute carrying each child's Vue key onto its DOM node, so rects survive a reorder. */
const FlipKeyAttribute = 'data-flip-key';
/** How long the viewport holds still before the kept boxes are read again, in milliseconds. */
const ResizeSettleMs = 100;

/** The re-read of each mounted group; one viewport listener serves them all. */
const rereads = new Set<() => void>();
/** The wait for the viewport to hold still, set while it resizes. */
let settling: ReturnType<typeof setTimeout> | undefined;

function handleViewportResize(): void {
  clearTimeout(settling);
  settling = setTimeout(() => {
    settling = undefined;
    for (const reread of rereads) reread();
  }, ResizeSettleMs);
}

/** Calls `reread` each time the viewport has stopped resizing, until the returned stop is called. */
function followViewport(reread: () => void): () => void {
  if (rereads.size === 0) window.addEventListener('resize', handleViewportResize, { passive: true });
  rereads.add(reread);
  return () => {
    rereads.delete(reread);
    if (rereads.size > 0) return;
    window.removeEventListener('resize', handleViewportResize);
    clearTimeout(settling);
    settling = undefined;
  };
}

/** Represents one keyed child with the box it was measured at. */
interface TrackedChild {
  readonly element: Element;
  readonly rect: RectLike;
}

/** Defines props for `AnimatedLayout`. */
export interface AnimatedLayoutProps extends FlipOptions {
  /** Whether layout animation is active. Defaults to `true`. */
  readonly isEnabled?: boolean;
  /** Class for the container element. */
  readonly class?: unknown;

  /** Inline styles for the container element. */
  readonly style?: StyleValue;
}

/**
 * FLIP-animates keyed children inside one `<div>` when they reorder, filter or resize.
 * @remarks A child must pass attributes to its root; reduced motion or `isEnabled: false` moves it at once.
 */
export const AnimatedLayout = defineComponent({
  name: 'AnimatedLayout',

  props: {
    /** Whether layout animation is active. Defaults to `true`. */
    isEnabled: { type: Boolean, default: undefined },
    /** Animation duration in milliseconds. Falls through to `playFlip`. */
    durationMs: { type: Number, default: undefined },
    /** Timing function. Falls through to `playFlip`. */
    easing: { type: String, default: undefined },
    /** Forces the reduced-motion branch either way, overriding the media query. */
    isReducedMotion: { type: Boolean as PropType<boolean | undefined>, default: undefined },
  },

  slots: Object as SlotsType<{ default?: () => Array<VNode> }>,

  setup(props, { slots }) {
    const container = ref<HTMLDivElement | null>(null);
    const prefersReducedMotion = useReducedMotion();

    /** Where each child stood at the last commit, in page coordinates, by its key. */
    let committed: ReadonlyMap<string, TrackedChild> = new Map();
    let handles: Array<AnimationHandle> = [];
    let stopFollowing: (() => void) | null = null;

    function cancel(): void {
      for (const handle of handles) handle.cancel();
      handles = [];
    }

    /** Measures every tracked child where it shows now. */
    function measure(): ReadonlyMap<string, TrackedChild> {
      const measured = new Map<string, TrackedChild>();
      if (!container.value) return measured;
      for (const element of container.value.children) {
        const key = element.getAttribute(FlipKeyAttribute);
        const rect = key === null ? null : measurePageRect(element);
        // A box nothing renders (`display: none`, detached) is no place to move from.
        if (key !== null && rect && (rect.width > 0 || rect.height > 0)) measured.set(key, { element, rect });
      }
      return measured;
    }

    /** Keeps where each child stands now; call it with no run on them. */
    function commit(): void {
      committed = measure();
    }

    /** Reads the boxes again after a viewport resize, which moves children that no update names. */
    function reread(): void {
      if (handles.length === 0) commit();
      // A run shows its child off its box, so no box is kept until the runs end.
      else committed = new Map();
    }

    /** Moves each child that was here before from its old place; every box is measured before the first run starts. */
    function play(): void {
      // A run under way shows its child off its box, and the next move starts from what is on screen.
      const shown = handles.length > 0 ? measure() : null;
      cancel();
      const previous = committed;
      commit();
      // The boxes kept before a resize still under way are no place to move from.
      if (props.isEnabled === false || settling !== undefined) return;
      const options: FlipOptions = {
        durationMs: props.durationMs,
        easing: props.easing,
        isReducedMotion: props.isReducedMotion ?? prefersReducedMotion.value,
      };
      for (const [key, { element, rect }] of committed) {
        const kept = previous.get(key);
        if (!kept) continue;
        const run = shown?.get(key);
        const first = run?.element === element ? addRunOffset(kept.rect, run.rect, rect) : kept.rect;
        handles.push(playFlipBetween(element, first, rect, options));
      }
      const started = handles;
      void Promise.all(started.map((handle) => handle.finished)).then(() => {
        if (handles !== started) return;
        handles = [];
        if (committed.size === 0) commit();
      });
    }

    onMounted(() => {
      commit();
      stopFollowing = followViewport(reread);
    });
    onUpdated(play);
    onScopeDispose(() => {
      stopFollowing?.();
      cancel();
    });

    return () => {
      // Flattened, since a `v-for` hands its children over in one fragment.
      const children = renderableChildren(slots.default?.());
      return h(
        'div',
        { ref: container },
        children.map((child, index) => cloneVNode(child, { [FlipKeyAttribute]: String(child.key ?? index) })),
      );
    };
  },
});

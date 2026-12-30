import { nextTick, ref, shallowRef, watch, type Ref, type ShallowRef } from 'vue';
import { DomEvent } from '../../../foundation/dom';
import type { TourPopoverStep } from './TourPopoverStep';

/** Defines the viewport box of a spotlighted target (px). */
export interface TourRect {
  readonly top: number;
  readonly left: number;
  readonly width: number;
  readonly height: number;
}

/** @internal The frames a step waits for its target to mount before it gives up. */
const TargetFrames = 12;

/** @internal The elements a task step focuses in place of the panel. */
const FocusableTarget = 'button,a,input,select,textarea,[tabindex]';

/** Returns the element a step points at, or null while there is none. */
export function findTourTarget(target: TourPopoverStep['target']): HTMLElement | null {
  return typeof target === 'string' ? document.querySelector<HTMLElement>(target) : target.value;
}

function readRect(element: HTMLElement): TourRect {
  const { top, left, width, height } = element.getBoundingClientRect();
  return { top, left, width, height };
}

/** Defines what `useTourTarget` follows. */
export interface TourTargetOptions {
  readonly isOpen: Readonly<Ref<boolean>>;
  readonly stepIndex: Readonly<Ref<number>>;
  readonly step: Readonly<Ref<TourPopoverStep | undefined>>;

  /** The panel that takes focus once the target is in view. */
  readonly panel: Readonly<Ref<HTMLElement | null>>;

  readonly isMotionReduced: Readonly<Ref<boolean>>;
}

/** Defines the measured target of the current step. */
export interface TourTarget {
  /** The target's box, or null before the first measure and while the target is missing. */
  readonly rect: Readonly<ShallowRef<TourRect | null>>;

  /** Whether the step gave up on its target, or lost it. */
  readonly isMissing: Readonly<Ref<boolean>>;
}

/** Measures the step's target on scroll and resize; scrolls it into view and takes focus once per step. */
export function useTourTarget(options: TourTargetOptions): TourTarget {
  const rect = shallowRef<TourRect | null>(null);
  const isMissing = ref(false);

  function measure(element: HTMLElement | null): void {
    rect.value = element ? readRect(element) : null;
    isMissing.value = !element;
  }

  // Keyed on the index, not the step object: an equal fresh `steps` array must not scroll or move focus again.
  watch(
    [options.isOpen, options.stepIndex, () => options.step.value !== undefined],
    ([isOpen], _previous, onCleanup) => {
      // The server has no frames and no target to measure.
      if (!isOpen || !options.step.value || typeof requestAnimationFrame === 'undefined') return;

      isMissing.value = false;
      let handle = 0;
      let attempts = 0;
      let isSettled = false;

      const follow = () => {
        const target = options.step.value?.target;
        if (isSettled) measure(target ? findTourTarget(target) : null);
      };
      const settle = () => {
        const current = options.step.value;
        if (!current) return;
        const target = findTourTarget(current.target);
        if (!target && attempts++ < TargetFrames) {
          handle = requestAnimationFrame(settle);
          return;
        }
        isSettled = true;
        measure(target);
        const behavior = options.isMotionReduced.value ? 'auto' : 'smooth';
        target?.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior });
        void nextTick(() => {
          const isTaskControl = current.isCompletedByTargetClick && target?.matches(FocusableTarget);
          (isTaskControl ? target : options.panel.value)?.focus({ preventScroll: true });
        });
      };
      // The next frame, so the target can mount.
      handle = requestAnimationFrame(settle);

      window.addEventListener('resize', follow, { passive: true });
      window.addEventListener('scroll', follow, { passive: true, capture: true });
      onCleanup(() => {
        cancelAnimationFrame(handle);
        window.removeEventListener('resize', follow);
        window.removeEventListener('scroll', follow, true);
      });
    },
    { immediate: true, flush: 'post' },
  );

  return { rect, isMissing };
}

/** Calls `onComplete` when the reader clicks inside the target of a task step; the cutout keeps it clickable. */
export function useTourTaskClick(
  options: Pick<TourTargetOptions, 'isOpen' | 'stepIndex' | 'step'> & {
    readonly onComplete: (index: number) => void;
  },
): void {
  watch(
    [options.isOpen, options.step, options.stepIndex],
    ([isOpen, step, index], _previous, onCleanup) => {
      if (!isOpen || !step?.isCompletedByTargetClick) return;
      const onClick = (event: MouseEvent) => {
        if (findTourTarget(step.target)?.contains(event.target as Node)) options.onComplete(index);
      };
      document.addEventListener(DomEvent.Click, onClick, true);
      onCleanup(() => document.removeEventListener(DomEvent.Click, onClick, true));
    },
    { immediate: true, flush: 'post' },
  );
}

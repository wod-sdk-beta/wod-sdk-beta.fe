// `useSheetDrag` — the one drag engine of every bottom-docked sheet, on the gestures slice's `useDrag`. It works in px
// and knows no snap vocabulary: a host resolves its rests to px and renders the live `height` and `offset`.
//
// ONE RELEASE RULE: a release more than `min(SheetDismissDistance, lowest rest / 3)` below the lowest rest closes the
// panel when the host allows it; anything else settles at the rest nearest the live height, and a `pointercancel`
// returns to the rest the drag started from. Above the lowest rest a drag changes the height; below it the panel
// translates down, so its content is never squashed.
//
// NOTHING HERE ANIMATES (the slice's house rule): a host owns its transitions and keeps them behind `motion-safe:`.

import { shallowRef, type MaybeRefOrGetter, type Ref } from 'vue';
import { GestureAxis, useDrag } from '../../foundation/gestures';

/** The farthest a released panel may sit below its lowest rest and still spring back, in px; a third if shorter. */
export const SheetDismissDistance = 96;

/** What drags a bottom-docked panel: its handle, its rests, and what a release or a key may do. */
export interface SheetDragOptions {
  /** The handle a drag starts on; the host gives it `touch-action: none`. */
  readonly handle: MaybeRefOrGetter<HTMLElement | null | undefined>;
  /**
   * The heights the panel rests at in px, lowest first, read when a drag starts. One entry: the panel keeps its
   * height and only moves down.
   */
  readonly restHeights: () => ReadonlyArray<number>;
  /** The index in `restHeights` the panel rests at now. */
  readonly restIndex: () => number;
  /** Whether a release past the dismiss distance, or ArrowDown at the lowest rest, closes the panel. */
  readonly canDismiss: () => boolean;
  /** Whether the handle is inert: the panel is closed or draws no handle. */
  readonly isDisabled: () => boolean;
  /** Moves the panel to the rest at `index`. */
  readonly onSettle: (index: number) => void;
  /** Closes the panel. */
  readonly onDismiss: () => void;
}

/** The live drag a host renders: a height between rests, an offset below the lowest. */
export interface SheetDrag {
  /** The panel height while a drag holds it between rests, in px; `null` at rest and below the lowest rest. */
  readonly height: Readonly<Ref<number | null>>;
  /** How far a drag has pulled the panel below its lowest rest, in px; 0 at rest. */
  readonly offset: Readonly<Ref<number>>;
  readonly isDragging: Readonly<Ref<boolean>>;
  /** ArrowUp moves one rest up; ArrowDown one down, then closes from the lowest if allowed. Bind on a stepper. */
  readonly onKeydown: (event: KeyboardEvent) => void;
  /** Clears the live drag; the host calls it when the panel opens. */
  readonly reset: () => void;
}

/** Returns the index of the rest nearest `live`; the first of two equally near ones. */
function nearestRest(rests: ReadonlyArray<number>, live: number): number {
  let best = 0;
  let bestDistance = Number.POSITIVE_INFINITY;
  rests.forEach((rest, index) => {
    const distance = Math.abs(rest - live);
    if (distance < bestDistance) {
      bestDistance = distance;
      best = index;
    }
  });
  return best;
}

/**
 * Drags a bottom-docked panel by its handle between its rests, and below the lowest to close it.
 *
 * @param options The handle, the rests in px and the host callbacks; every getter is read live.
 */
export function useSheetDrag(options: SheetDragOptions): SheetDrag {
  const height = shallowRef<number | null>(null);
  const offset = shallowRef(0);
  const isDragging = shallowRef(false);

  /* Snapshot at the drag start, so a rest list that changes mid-drag cannot move the goalposts. */
  let rests: ReadonlyArray<number> = [];
  let start = 0;
  let lowest = 0;

  function reset(): void {
    height.value = null;
    offset.value = 0;
    isDragging.value = false;
  }

  useDrag(
    options.handle,
    {
      onDragStart: () => {
        rests = [...options.restHeights()];
        start = rests[options.restIndex()] ?? rests[0] ?? 0;
        lowest = rests[0] ?? 0;
        isDragging.value = true;
      },
      onDragMove: ({ dy }) => {
        const visible = start - dy;
        if (visible >= lowest) {
          height.value = rests.length > 1 ? Math.min(visible, rests[rests.length - 1] ?? visible) : null;
          offset.value = 0;
          return;
        }
        height.value = rests.length > 1 ? lowest : null;
        offset.value = lowest - visible;
      },
      onDragEnd: ({ event }) => {
        isDragging.value = false;
        if (event.type === 'pointercancel') {
          reset();
          return;
        }
        if (offset.value > Math.min(SheetDismissDistance, lowest / 3) && options.canDismiss()) {
          options.onDismiss();
          height.value = null;
          return;
        }
        const live = height.value ?? (offset.value > 0 ? lowest - offset.value : start);
        options.onSettle(nearestRest(rests, live));
        height.value = null;
        offset.value = 0;
      },
    },
    () => ({ axis: GestureAxis.Y, disabled: options.isDisabled() }),
  );

  function onKeydown(event: KeyboardEvent): void {
    const index = options.restIndex();
    if (event.key === 'ArrowUp') {
      if (index >= options.restHeights().length - 1) return;
      event.preventDefault();
      options.onSettle(index + 1);
    } else if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (index > 0) options.onSettle(index - 1);
      else if (options.canDismiss()) options.onDismiss();
    }
  }

  return { height, offset, isDragging, onKeydown, reset };
}

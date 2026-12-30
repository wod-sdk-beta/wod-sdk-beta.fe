import { nextTick, shallowRef, watch, type MaybeRefOrGetter, type Ref } from 'vue';
import { DomEvent, Key } from '../../foundation/dom';
import { GestureAxis, useDrag } from '../../foundation/gestures';

/** The farthest below its lowest rest a released panel still springs back (px); a third of that rest if shorter. */
export const SheetDismissDistance = 96;

/** Defines what drags a bottom sheet and what a release or a key may do. */
export interface SheetDragOptions {
  /** The handle a drag starts on; it needs `touch-action: none`. */
  readonly handle: MaybeRefOrGetter<HTMLElement | null | undefined>;

  /** Whether the panel is open; it takes a drag only then, and opens with none. */
  readonly isOpen: () => boolean;

  /** The heights the panel rests at, lowest first (px); with one it keeps its height and only moves down. */
  readonly restHeights: () => ReadonlyArray<number>;

  /** The index in `restHeights` the panel rests at now. Default the first. */
  readonly restIndex?: () => number;

  /** Whether a release past the dismiss distance, or ArrowDown at the lowest rest, closes the panel. */
  readonly canDismiss: () => boolean;

  /** Moves the panel to the rest at `index`. */
  readonly onSettle?: (index: number) => void;

  /** Closes the panel. */
  readonly onDismiss: () => void;
}

/** Defines the live drag a sheet renders. */
export interface SheetDrag {
  /** The panel height while a drag holds it between rests (px); `null` at rest. */
  readonly height: Readonly<Ref<number | null>>;

  /** The distance a drag has pulled the panel below its lowest rest (px); 0 at rest. */
  readonly offset: Readonly<Ref<number>>;

  /** Whether a drag is in progress. */
  readonly isDragging: Readonly<Ref<boolean>>;

  /** Steps one rest up or down with the arrows; ArrowDown closes from the lowest where it may. */
  readonly onKeydown: (event: KeyboardEvent) => void;
}

/** @internal Returns the index of the rest nearest `live`, the first of two equally near ones. */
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

/** Drags a bottom sheet by its handle between its rests, and below the lowest to close it. */
export function useSheetDrag(options: SheetDragOptions): SheetDrag {
  const height = shallowRef<number | null>(null);
  const offset = shallowRef(0);
  const isDragging = shallowRef(false);

  // Read once at the start of a drag, so rests that change meanwhile do not move its targets.
  let rests: ReadonlyArray<number> = [];
  let start = 0;
  let lowest = 0;

  const restIndex = (): number => options.restIndex?.() ?? 0;

  function reset(): void {
    height.value = null;
    offset.value = 0;
    isDragging.value = false;
  }

  watch(options.isOpen, (isOpen) => {
    if (isOpen) reset();
  });

  useDrag(
    options.handle,
    {
      onDragStart: () => {
        rests = [...options.restHeights()];
        start = rests[restIndex()] ?? rests[0] ?? 0;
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
        if (event.type === DomEvent.PointerCancel) {
          reset();
          return;
        }
        if (offset.value > Math.min(SheetDismissDistance, lowest / 3) && options.canDismiss()) {
          options.onDismiss();
          height.value = null;
          // The exit leaves from the offset; an owner that keeps the panel open gets it back at rest.
          void nextTick(() => {
            if (options.isOpen()) reset();
          });
          return;
        }
        const live = height.value ?? (offset.value > 0 ? lowest - offset.value : start);
        options.onSettle?.(nearestRest(rests, live));
        height.value = null;
        offset.value = 0;
      },
    },
    () => ({ axis: GestureAxis.Y, isEnabled: options.isOpen() }),
  );

  function onKeydown(event: KeyboardEvent): void {
    const index = restIndex();
    if (event.key === Key.ArrowUp) {
      if (index >= options.restHeights().length - 1) return;
      event.preventDefault();
      options.onSettle?.(index + 1);
    } else if (event.key === Key.ArrowDown) {
      event.preventDefault();
      if (index > 0) options.onSettle?.(index - 1);
      else if (options.canDismiss()) options.onDismiss();
    }
  }

  return { height, offset, isDragging, onKeydown };
}

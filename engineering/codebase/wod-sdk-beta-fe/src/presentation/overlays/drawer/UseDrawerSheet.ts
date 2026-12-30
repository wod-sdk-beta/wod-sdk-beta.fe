import { computed, watch, watchEffect, type ComputedRef, type Ref } from 'vue';
import { IsDevelopment } from '../../../foundation/config';
import { useControlled } from '../../../foundation/state';
import { Side } from '../../../foundation/styles';
import type { OverlaySize } from '../OverlaySize';
import { useSheetDrag, type SheetDrag } from '../UseSheetDrag';
import type { DrawerSide } from './DrawerSide';
import { DrawerSnap } from './DrawerSnap';

/** Defines the panel props a bottom sheet reads. */
export interface DrawerSheetProps {
  readonly size?: OverlaySize;
  readonly snapPoints?: ReadonlyArray<DrawerSnap>;
  readonly snap?: DrawerSnap;
  readonly defaultSnap?: DrawerSnap;
  readonly canDragToDismiss?: boolean;
}

/** Defines the panel a bottom sheet lives in. */
export interface DrawerSheetOptions {
  readonly side: Readonly<Ref<DrawerSide>>;
  readonly isOpen: Readonly<Ref<boolean>>;

  /** The grab handle. */
  readonly handle: () => HTMLElement | null | undefined;

  /** The panel element. */
  readonly panel: () => HTMLElement | null;

  /** The element that scrolls the content under the handle. */
  readonly scroller: () => HTMLElement | null;

  /** Reports the rest the sheet moves to. */
  readonly onSnap: (snap: DrawerSnap) => void;

  /** Closes the drawer. */
  readonly close: () => void;
}

/** Defines the rests and the drag of a bottom sheet. */
export interface DrawerSheet {
  /** The rest the sheet sits at; absent when the drawer is no sheet. */
  readonly currentSnap: ComputedRef<DrawerSnap | undefined>;

  /** The position of the current rest, from 0. */
  readonly restIndex: ComputedRef<number>;

  /** The number of rests. */
  readonly restCount: ComputedRef<number>;

  /** Whether the panel draws a grab handle. */
  readonly hasHandle: ComputedRef<boolean>;

  /** Whether the keyboard steps the handle between rests. */
  readonly isAdjustable: ComputedRef<boolean>;

  readonly drag: SheetDrag;
}

/** @internal The share of the window each fixed rest takes. */
const SnapShare: Partial<Record<DrawerSnap, number>> = { peek: 0.25, half: 0.5, tall: 0.75 };

/** @internal The strip of the page above a `full` sheet (rem). */
const PageStripRem = 3;

/** @internal The root font size a browser starts from (px). */
const DefaultRemPx = 16;

/** Owns the rests, the handle and the drag of a bottom drawer. */
export function useDrawerSheet(props: DrawerSheetProps, options: DrawerSheetOptions): DrawerSheet {
  const snapPoints = computed(() => props.snapPoints ?? []);
  const firstSnap = (): DrawerSnap | undefined => props.defaultSnap ?? snapPoints.value[0];

  const snapState = useControlled<DrawerSnap | undefined>({
    controlled: () => props.snap,
    default: firstSnap,
    onChange: (snap) => {
      if (snap) options.onSnap(snap);
    },
  });

  const isBottom = computed(() => options.side.value === Side.Bottom);
  const isSheet = computed(() => isBottom.value && snapPoints.value.length > 0);
  const canDrag = computed(() => isBottom.value && (props.canDragToDismiss ?? isSheet.value));
  const hasHandle = computed(() => isSheet.value || canDrag.value);
  const restCount = computed(() => (isSheet.value ? snapPoints.value.length : 1));
  const isAdjustable = computed(() => restCount.value > 1);

  const currentSnap = computed(() => {
    if (!isSheet.value) return undefined;
    const snap = snapState.value.value;
    return snap !== undefined && snapPoints.value.includes(snap) ? snap : snapPoints.value[0];
  });
  const restIndex = computed(() => (currentSnap.value === undefined ? 0 : snapPoints.value.indexOf(currentSnap.value)));

  /** Resolves a rest to the height it takes now (px). */
  function heightOf(snap: DrawerSnap): number {
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || DefaultRemPx;
    const full = window.innerHeight - PageStripRem * rem;
    const share = SnapShare[snap];
    if (share !== undefined) return window.innerHeight * share;
    const panel = options.panel();
    const scroller = options.scroller();
    if (snap === DrawerSnap.Full || !panel || !scroller) return full;
    // The panel's own chrome and the whole of the content, whatever part of it shows now.
    return Math.min(panel.offsetHeight - scroller.clientHeight + scroller.scrollHeight, full);
  }

  const drag = useSheetDrag({
    handle: options.handle,
    isOpen: () => options.isOpen.value,
    restHeights: () => (isSheet.value ? snapPoints.value.map(heightOf) : [options.panel()?.offsetHeight ?? 0]),
    restIndex: () => restIndex.value,
    canDismiss: () => canDrag.value,
    onSettle: (index) => {
      const snap = snapPoints.value[index];
      if (snap !== undefined) snapState.setValue(snap);
    },
    onDismiss: options.close,
  });

  // An uncontrolled sheet opens at its first rest every time; the props are read again, as they may have changed.
  watch(options.isOpen, (isOpen) => {
    if (isOpen && !snapState.isControlled) snapState.setValue(firstSnap());
  });

  if (IsDevelopment) warnOfIgnoredProps(props, { isBottom, isSheet });

  return { currentSnap, restIndex, restCount, hasHandle, isAdjustable, drag };
}

/** @internal Warns once per rule about the props a drawer leaves unread. */
function warnOfIgnoredProps(
  props: DrawerSheetProps,
  { isBottom, isSheet }: { readonly isBottom: Readonly<Ref<boolean>>; readonly isSheet: Readonly<Ref<boolean>> },
): void {
  const warned = new Set<string>();

  function warnOnce(message: string): void {
    if (warned.has(message)) return;
    warned.add(message);
    console.warn(`[DrawerContent] ${message}`);
  }

  watchEffect(() => {
    if (!isBottom.value && (props.snapPoints !== undefined || props.canDragToDismiss !== undefined)) {
      warnOnce('`snapPoints` and `canDragToDismiss` apply to `side="bottom"` only; ignored on other sides.');
    }
    if (isSheet.value && props.size !== undefined) {
      warnOnce('`size` is ignored while `snapPoints` is set; a sheet takes the height of its rest.');
    }
  });
}

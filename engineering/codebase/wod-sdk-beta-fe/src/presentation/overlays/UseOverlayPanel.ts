import { computed, provide, shallowRef, type ComputedRef } from 'vue';
import { AriaAttribute } from '../../foundation/dom';
import { overlayChromeContextKey } from './OverlayChrome';
import type { OverlayRootWithIds } from './UseOverlayRoot';

/** Defines what a dialog panel binds. */
export interface OverlayPanel {
  /** The attributes that name and describe the panel by the title and description mounted in it. */
  readonly names: ComputedRef<Record<string, string | undefined>>;

  /** The listeners of the element around the panel, which close the overlay on a click outside the panel. */
  readonly outside: {
    readonly pointerdown: (event: Event) => void;
    readonly click: (event: Event) => void;
  };

  /** Notes a press outside the panel that no overlay above it took: only its click may close this one. */
  readonly handleOutsidePress: (event: Event) => void;

  /** Closes the overlay. */
  readonly close: () => void;
}

/** Wires a dialog panel to its root: the names, the close of its parts and the click outside it. */
export function useOverlayPanel(context: OverlayRootWithIds, panel: () => HTMLElement | null): OverlayPanel {
  const labelledBy = shallowRef<string>();
  const describedBy = shallowRef<string>();

  const names = computed(() => ({
    [AriaAttribute.LabelledBy]: labelledBy.value,
    [AriaAttribute.DescribedBy]: describedBy.value,
  }));

  function close(): void {
    context.setOpen(false);
  }

  provide(overlayChromeContextKey, {
    titleId: context.titleId,
    descriptionId: context.descriptionId,
    labelledBy,
    describedBy,
    open: context.open,
    close,
  });

  /** Checks the path the event took, since its target may have left the panel while it was handled. */
  function isInside(event: Event): boolean {
    const element = panel();
    return element !== null && event.composedPath().includes(element);
  }

  /** The last press that reached this overlay from outside its panel. */
  let reachedPress: Event | null = null;

  /** Whether the next click may close: not one whose press began inside, or closed an overlay above this one. */
  let canCloseOnClick = true;

  function handleOutsidePress(event: Event): void {
    reachedPress = event;
  }

  const outside: OverlayPanel['outside'] = {
    pointerdown: (event) => {
      canCloseOnClick = event === reachedPress;
    },
    click: (event) => {
      const isOutside = canCloseOnClick && !isInside(event);
      canCloseOnClick = true;
      if (isOutside && context.dismissOnOutsideClick.value) close();
    },
  };

  return { names, outside, handleOutsidePress, close };
}

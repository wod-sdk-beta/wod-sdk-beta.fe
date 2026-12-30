import { onScopeDispose, readonly, shallowRef, toValue, type MaybeRefOrGetter, type Ref } from 'vue';
import { PointerKind } from '../../foundation/dom';

/** Defines what can hold a hover panel open. */
export const HoverChannel = {
  /** Refers to the pointer on the trigger. */
  Pointer: 'pointer',
  /** Refers to focus on the trigger. */
  Focus: 'focus',
  /** Refers to the pointer on the panel itself, which keeps it hoverable (WCAG 1.4.13). */
  Panel: 'panel',
} as const;

export type HoverChannel = (typeof HoverChannel)[keyof typeof HoverChannel];

/** Defines the delays of a hover panel and what runs when one of them is over. */
export interface HoverIntentOptions {
  /** The dwell before `onOpen` (ms). */
  readonly openDelayMs: MaybeRefOrGetter<number>;

  /** The grace before `onClose` (ms). */
  readonly closeDelayMs: MaybeRefOrGetter<number>;

  readonly onOpen: () => void;
  readonly onClose: () => void;
}

/** Defines the channels and the two timers of a hover panel. */
export interface HoverIntent {
  /** Records one channel and returns whether any channel holds the panel now. */
  readonly set: (channel: HoverChannel, isActive: boolean) => boolean;

  /** Starts the open delay unless one is running. */
  readonly scheduleOpen: () => void;

  /** Starts the close delay unless one is running. */
  readonly scheduleClose: () => void;

  readonly cancelOpen: () => void;
  readonly cancelClose: () => void;

  /** Whether the close delay is running: nothing holds the panel, so it is no longer a layer that Escape closes. */
  readonly isClosing: Readonly<Ref<boolean>>;

  /** Checks whether an open delay is running. */
  readonly isOpenPending: () => boolean;

  /** Cancels both delays and forgets every channel. */
  readonly reset: () => void;
}

/**
 * Checks whether a focus on the trigger holds its panel: not one a mouse left there, which the pointer holds already.
 * @param lastPointer - The kind of pointer last seen on the trigger; a tap has no hover, so its focus holds the panel.
 */
export function isHoldingFocus(event: FocusEvent, lastPointer: string | undefined): boolean {
  const trigger = event.target as HTMLElement;
  const isVirtual = trigger.ownerDocument.activeElement !== trigger;
  return isVirtual || lastPointer === PointerKind.Touch || trigger.matches(':focus-visible');
}

/** Keeps the channels holding a hover panel and one pending open and close; the caller decides which to run. */
export function useHoverIntent(options: HoverIntentOptions): HoverIntent {
  const channels = new Set<HoverChannel>();
  let openTimer: ReturnType<typeof setTimeout> | undefined;
  let closeTimer: ReturnType<typeof setTimeout> | undefined;
  const isClosing = shallowRef(false);

  function cancelOpen(): void {
    clearTimeout(openTimer);
    openTimer = undefined;
  }

  function cancelClose(): void {
    clearTimeout(closeTimer);
    closeTimer = undefined;
    isClosing.value = false;
  }

  function reset(): void {
    cancelOpen();
    cancelClose();
    channels.clear();
  }

  onScopeDispose(reset);

  return {
    set: (channel, isActive) => {
      if (isActive) channels.add(channel);
      else channels.delete(channel);
      return channels.size > 0;
    },
    scheduleOpen: () => {
      if (openTimer !== undefined) return;
      openTimer = setTimeout(() => {
        openTimer = undefined;
        options.onOpen();
      }, toValue(options.openDelayMs));
    },
    scheduleClose: () => {
      if (closeTimer !== undefined) return;
      isClosing.value = true;
      closeTimer = setTimeout(() => {
        cancelClose();
        options.onClose();
      }, toValue(options.closeDelayMs));
    },
    cancelOpen,
    cancelClose,
    isClosing: readonly(isClosing),
    isOpenPending: () => openTimer !== undefined,
    reset,
  };
}

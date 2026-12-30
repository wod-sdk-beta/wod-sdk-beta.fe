/** Defines a press: a pointer or keyboard activation of an element. */
export type PressEvent<T extends HTMLElement = HTMLElement> = (PointerEvent | KeyboardEvent) & {
  /** The pressed element. */
  readonly currentTarget: T;
};

/** Extends a press with the reads and limits interactive components share. */
export const PressExtensions = {
  /** Checks for an unhandled plain left click, which asks for no new tab, window or download. */
  isPlainClick(event: MouseEvent): boolean {
    return (
      event.button === 0 &&
      !event.defaultPrevented &&
      !event.metaKey &&
      !event.ctrlKey &&
      !event.shiftKey &&
      !event.altKey
    );
  },

  /** The bounds and default of `longPressDelayMs` props (ms). */
  longPressDelayMs: {
    min: 200,
    max: 300_000,
    default: 500,
  },
} as const;

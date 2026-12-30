/** Defines a keyboard key value from `KeyboardEvent.key`. */
export const Key = {
  /** Refers to the space bar. */
  Space: ' ',
  /** Refers to the Enter / Return key. */
  Enter: 'Enter',
  /** Refers to the Escape key. */
  Escape: 'Escape',
  /** Refers to the Tab key. */
  Tab: 'Tab',
  /** Refers to the Backspace key. */
  Backspace: 'Backspace',
  /** Refers to the Delete key. */
  Delete: 'Delete',
  /** Refers to the Home key. */
  Home: 'Home',
  /** Refers to the End key. */
  End: 'End',
  /** Refers to the Page Up key. */
  PageUp: 'PageUp',
  /** Refers to the Page Down key. */
  PageDown: 'PageDown',
  /** Refers to the up-arrow key. */
  ArrowUp: 'ArrowUp',
  /** Refers to the down-arrow key. */
  ArrowDown: 'ArrowDown',
  /** Refers to the left-arrow key. */
  ArrowLeft: 'ArrowLeft',
  /** Refers to the right-arrow key. */
  ArrowRight: 'ArrowRight',
  /** Refers to F2, which starts editing or renaming in place. */
  F2: 'F2',
  /** Refers to F10, which opens a menu bar, or a context menu with Shift. */
  F10: 'F10',
  /** Refers to the context-menu key. */
  ContextMenu: 'ContextMenu',
  /** Refers to the Alt / Option modifier key. */
  Alt: 'Alt',
  /** Refers to the Shift modifier key. */
  Shift: 'Shift',
  /** Refers to the Control modifier key. */
  Control: 'Control',
  /** Refers to the Meta modifier key: Command on Apple platforms, the Windows key elsewhere. */
  Meta: 'Meta',
} as const;

export type Key = (typeof Key)[keyof typeof Key];

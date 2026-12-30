/** Defines the `data-state` an element that opens and closes carries. */
export const OpenState = {
  /** Refers to an element that is open, or is opening. */
  Open: 'open',
  /** Refers to an element that is closed, or is closing. */
  Closed: 'closed',
} as const;

export type OpenState = (typeof OpenState)[keyof typeof OpenState];

/** Returns the `data-state` for an open flag. */
export function openState(isOpen: boolean): OpenState {
  return isOpen ? OpenState.Open : OpenState.Closed;
}

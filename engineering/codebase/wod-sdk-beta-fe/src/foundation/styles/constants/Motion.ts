/* Provides the motion of surfaces that open and close under `Presence`. */

/** Contains the pop-in and pop-out classes, read from the `data-state` of `Presence`; reduced motion skips both. */
export const PopMotion = {
  /** Plays on the element that carries the state itself. */
  Own:
    'motion-safe:data-[state=open]:animate-(--animate-pop-in) ' +
    'motion-safe:data-[state=closed]:animate-(--animate-pop-out)',
  /** Plays on an element inside the `group` that carries the state. */
  Group:
    'motion-safe:group-data-[state=open]:animate-(--animate-pop-in) ' +
    'motion-safe:group-data-[state=closed]:animate-(--animate-pop-out)',
} as const;

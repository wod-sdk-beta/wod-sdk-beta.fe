/** Defines a person's presence state. */
export const PresenceStatus = {
  /** Refers to actively available. */
  Online: 'online',
  /** Refers to present but inactive. */
  Idle: 'idle',
  /** Refers to present but do-not-disturb. */
  Busy: 'busy',
  /** Refers to not connected. */
  Offline: 'offline',
  /** Refers to connected but appearing offline. */
  Invisible: 'invisible',
} as const;

export type PresenceStatus = (typeof PresenceStatus)[keyof typeof PresenceStatus];

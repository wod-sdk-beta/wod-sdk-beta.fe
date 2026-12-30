// Kept in their own module, since Vue's prop-type resolver cannot read them from the same SFC.

/** Defines the visual form of the navigation indicator — a slim top bar or a pulsing heartbeat. */
export const NavigationProgressVariant = {
  /** Refers to a slim indeterminate top bar. */
  Bar: 'bar',
  /** Refers to a pulsing heartbeat dot. */
  Heartbeat: 'heartbeat',
} as const;

export type NavigationProgressVariant = (typeof NavigationProgressVariant)[keyof typeof NavigationProgressVariant];

/** Defines which busy sources drive the indicator — route navigation, manual spans, or both. */
export const NavigationProgressMode = {
  /** Refers to route-navigation busy state (vue-router). */
  Auto: 'auto',
  /** Refers to manual / backend busy spans. */
  Manual: 'manual',
  /** Refers to either busy source. */
  Both: 'both',
} as const;

export type NavigationProgressMode = (typeof NavigationProgressMode)[keyof typeof NavigationProgressMode];

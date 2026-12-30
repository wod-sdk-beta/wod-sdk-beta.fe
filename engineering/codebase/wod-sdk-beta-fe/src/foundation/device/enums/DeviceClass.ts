/** Defines the class of device a product serves a layout for. */
export const DeviceClass = {
  /** Refers to a narrow viewport, or a touch device with little height left. */
  Phone: 'phone',
  /** Refers to a mid-width screen. */
  Tablet: 'tablet',
  /** Refers to a wide screen, and the SSR answer. */
  Desktop: 'desktop',
} as const;

export type DeviceClass = (typeof DeviceClass)[keyof typeof DeviceClass];

/** The classes from narrowest to widest; a class's index is its rank. */
export const DeviceClassOrder: ReadonlyArray<DeviceClass> = [
  DeviceClass.Phone,
  DeviceClass.Tablet,
  DeviceClass.Desktop,
];

/** Defines the colour a meta item's icon and text take. */
export const MetaInlineItemTone = {
  /** Refers to the surrounding text colour. */
  Default: 'default',
  /** Refers to a live, positive state, such as an event that is on now. */
  Success: 'success',
  /** Refers to a past or inactive state, such as an event that has ended. */
  Muted: 'muted',
} as const;

export type MetaInlineItemTone = (typeof MetaInlineItemTone)[keyof typeof MetaInlineItemTone];

/** Contains the colour per tone, on text tokens that hold AA on page surfaces and on a dark media panel. */
export const MetaInlineItemToneClass: Readonly<Record<MetaInlineItemTone, string>> = {
  [MetaInlineItemTone.Default]: '',
  [MetaInlineItemTone.Success]: 'text-success-soft-foreground',
  [MetaInlineItemTone.Muted]: 'text-muted-foreground',
};

/** Contains the pixel size of the `icon` prop's glyph (px). */
export const MetaInlineItemIconSize = 14;

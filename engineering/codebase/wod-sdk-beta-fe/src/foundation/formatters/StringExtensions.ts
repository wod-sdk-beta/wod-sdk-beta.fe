/** Extends `string` for display labels. */
export const StringExtensions = {
  /** Trims and lower-cases a label; `undefined` when it is missing or blank. */
  toLowerCase(value: string | null | undefined): string | undefined {
    if (value == null) return undefined;

    const label = value.trim();

    return label.length > 0 ? label.toLowerCase() : undefined;
  },
} as const;

/*
 * A browser serializes a computed colour its own way: `rgb()`, `rgba()` or `color(srgb …)`, by engine and by how the
 * colour was written (`color-mix()` keeps the `color()` form in some engines). Style tests compare the colour, not the
 * serialization, so they read every colour through these helpers.
 */

const colorPattern = /color\(srgb ([^)]+)\)|rgba?\(([^)]+)\)/g;

/** Writes one colour as `rgb(r, g, b)`, `rgba(r, g, b, a)`, or `transparent` when its alpha is zero. */
function format(parts: ReadonlyArray<number>, scale: number): string {
  const [r = 0, g = 0, b = 0, a = 1] = parts;
  if (a === 0) return 'transparent';
  const rgb = [r, g, b].map((channel) => Math.round(channel * scale)).join(', ');
  const alpha = Math.round(a * 1000) / 1000;
  return alpha === 1 ? `rgb(${rgb})` : `rgba(${rgb}, ${alpha})`;
}

/** Rewrites every `rgb()`, `rgba()` and `color(srgb …)` colour inside `text` into the one `rgb(r, g, b[, a])` form. */
export function normalizeColors(text: string): string {
  return text.replace(colorPattern, (_match, srgb: string | undefined, legacy: string | undefined) => {
    const parts = (srgb ?? legacy ?? '')
      .split(/[\s,/]+/)
      .filter(Boolean)
      .map((part) => (part.endsWith('%') ? Number.parseFloat(part) / 100 : Number(part)));
    return format(parts, srgb === undefined ? 1 : 255);
  });
}

/** Reads one computed colour as `rgb(r, g, b)`, `rgba(r, g, b, a)`, or `transparent`. */
export function normalizeColor(value: string): string {
  return value === 'transparent' ? value : normalizeColors(value);
}

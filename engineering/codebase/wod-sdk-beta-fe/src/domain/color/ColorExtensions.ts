import { clamp } from '../../foundation/numbers/NumberExtensions';

/** Defines an sRGB color. */
export interface Rgb {
  /** The red channel, 0–255. */
  readonly r: number;

  /** The green channel, 0–255. */
  readonly g: number;

  /** The blue channel, 0–255. */
  readonly b: number;

  /** The opacity, 0–1. Default 1. */
  readonly a?: number;
}

/** Defines a color as hue, saturation and value. */
export interface Hsv {
  /** The hue in degrees, 0–360. */
  readonly h: number;

  /** The saturation, 0–1. */
  readonly s: number;

  /** The value (brightness), 0–1. */
  readonly v: number;

  /** The opacity, 0–1. Default 1. */
  readonly a?: number;
}

/** Defines a color as hue, saturation and lightness. */
export interface Hsl {
  /** The hue in degrees, 0–360. */
  readonly h: number;

  /** The saturation, 0–1. */
  readonly s: number;

  /** The lightness, 0–1. */
  readonly l: number;

  /** The opacity, 0–1. Default 1. */
  readonly a?: number;
}

/** Defines how a color is written as hex. */
export interface HexFormatOptions {
  /** Whether the alpha pair is written. Default only when the color is not opaque. */
  readonly hasAlpha?: boolean;
}

/** Extends color values with hex parsing, RGB / HSV / HSL conversion and CSS text. */
export const ColorExtensions = {
  /** @internal The digits of `#RGB`, `#RGBA`, `#RRGGBB` or `#RRGGBBAA`, without the `#`. */
  HexDigitsRegex: /^(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/i,

  /** Wraps a hue into `[0, 360)`. */
  clampHue(hue: number): number {
    const turned = hue % 360;
    /* Turned twice: a hair below zero plus 360 rounds to 360 itself. Adding zero drops a negative zero. */
    return turned < 0 ? (turned + 360) % 360 : turned + 0;
  },

  /** Rounds a channel to a whole number in `[0, 255]`. */
  clampByte(channel: number): number {
    return clamp(Math.round(channel), 0, 255);
  },

  /** Parses `#RGB`, `#RGBA`, `#RRGGBB` or `#RRGGBBAA`, the `#` optional; `null` for any other text. */
  parseHex(input: string | null | undefined): Rgb | null {
    const digits = input?.trim().replace(/^#/, '') ?? '';
    if (!ColorExtensions.HexDigitsRegex.test(digits)) return null;
    const pairs = digits.length < 6 ? digits.replace(/./g, '$&$&') : digits;
    const byteAt = (index: number): number => parseInt(pairs.slice(index, index + 2), 16);
    return { r: byteAt(0), g: byteAt(2), b: byteAt(4), a: pairs.length === 8 ? byteAt(6) / 255 : 1 };
  },

  /** Writes a color as `#rrggbb` or `#rrggbbaa`; `''` without a color. */
  formatHex(rgb: Rgb | null | undefined, options?: HexFormatOptions): string {
    if (!rgb) return '';
    const pair = (channel: number): string => ColorExtensions.clampByte(channel).toString(16).padStart(2, '0');
    const hasAlpha = options?.hasAlpha ?? (rgb.a !== undefined && rgb.a < 1);
    return `#${pair(rgb.r)}${pair(rgb.g)}${pair(rgb.b)}${hasAlpha ? pair((rgb.a ?? 1) * 255) : ''}`;
  },

  /** @internal Reads the hue, the largest channel and the channel spread of a color, each in `0–1`. */
  chromaOf({ r, g, b }: Rgb): { readonly hue: number; readonly max: number; readonly spread: number } {
    const red = r / 255;
    const green = g / 255;
    const blue = b / 255;
    const max = Math.max(red, green, blue);
    const spread = max - Math.min(red, green, blue);
    if (spread === 0) return { hue: 0, max, spread };
    const sector =
      max === red
        ? ((green - blue) / spread) % 6
        : max === green
          ? (blue - red) / spread + 2
          : (red - green) / spread + 4;
    return { hue: ColorExtensions.clampHue(sector * 60), max, spread };
  },

  /** @internal Builds a color from its hue, its chroma and the light added to every channel. */
  fromChroma(hue: number, chroma: number, lift: number, alpha: number): Rgb {
    const sector = ColorExtensions.clampHue(hue) / 60;
    const second = chroma * (1 - Math.abs((sector % 2) - 1));
    const [red, green, blue] =
      sector < 1
        ? [chroma, second, 0]
        : sector < 2
          ? [second, chroma, 0]
          : sector < 3
            ? [0, chroma, second]
            : sector < 4
              ? [0, second, chroma]
              : sector < 5
                ? [second, 0, chroma]
                : [chroma, 0, second];
    const byteOf = (part: number): number => Math.round((part + lift) * 255);
    return { r: byteOf(red), g: byteOf(green), b: byteOf(blue), a: alpha };
  },

  /** Converts RGB to HSV. */
  rgbToHsv(rgb: Rgb): Hsv {
    const { hue, max, spread } = ColorExtensions.chromaOf(rgb);
    return { h: hue, s: max === 0 ? 0 : spread / max, v: max, a: rgb.a ?? 1 };
  },

  /** Converts HSV to RGB, in whole channels. */
  hsvToRgb({ h, s, v, a = 1 }: Hsv): Rgb {
    const chroma = v * s;
    return ColorExtensions.fromChroma(h, chroma, v - chroma, a);
  },

  /** Converts RGB to HSL. */
  rgbToHsl(rgb: Rgb): Hsl {
    const { hue, max, spread } = ColorExtensions.chromaOf(rgb);
    const lightness = max - spread / 2;
    const saturation = spread === 0 ? 0 : spread / (1 - Math.abs(2 * lightness - 1));
    return { h: hue, s: saturation, l: lightness, a: rgb.a ?? 1 };
  },

  /** Converts HSL to RGB, in whole channels. */
  hslToRgb({ h, s, l, a = 1 }: Hsl): Rgb {
    const chroma = (1 - Math.abs(2 * l - 1)) * s;
    return ColorExtensions.fromChroma(h, chroma, l - chroma / 2, a);
  },

  /** Parses hex text straight to HSV; `null` for text that is no hex color. */
  parseColorToHsv(input: string | null | undefined): Hsv | null {
    const rgb = ColorExtensions.parseHex(input);
    return rgb ? ColorExtensions.rgbToHsv(rgb) : null;
  },

  /** Writes an HSV color as hex. */
  hsvToHex(hsv: Hsv, options?: HexFormatOptions): string {
    return ColorExtensions.formatHex(ColorExtensions.hsvToRgb(hsv), options);
  },

  /** Writes a color as CSS `rgb()`, or `rgba()` while it is not opaque. */
  formatRgbString({ r, g, b, a = 1 }: Rgb): string {
    const channels = [r, g, b].map((channel) => ColorExtensions.clampByte(channel)).join(', ');
    return a < 1 ? `rgba(${channels}, ${a.toFixed(2)})` : `rgb(${channels})`;
  },

  /** Writes a color as CSS `hsl()`, or `hsla()` while it is not opaque. */
  formatHslString({ h, s, l, a = 1 }: Hsl): string {
    const hue = Math.round(ColorExtensions.clampHue(h));
    const parts = `${hue}, ${Math.round(s * 100)}%, ${Math.round(l * 100)}%`;
    return a < 1 ? `hsla(${parts}, ${a.toFixed(2)})` : `hsl(${parts})`;
  },
} as const;

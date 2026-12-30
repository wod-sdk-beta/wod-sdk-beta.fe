import { describe, expect, it } from 'vitest';
import { AvatarAutoColorClass, AvatarHues } from '@src/presentation/display/avatar/Avatar.variants';

/** Converts OKLCH to sRGB with each channel clipped, on its own math, as `Contrast.test.ts` does. */
function srgb(lightness: number, chroma: number, hue: number): Array<number> {
  const angle = (hue * Math.PI) / 180;
  const a = chroma * Math.cos(angle);
  const b = chroma * Math.sin(angle);
  const l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ].map((value) => {
    const bounded = Math.min(1, Math.max(0, value));
    return bounded <= 0.0031308 ? 12.92 * bounded : 1.055 * bounded ** (1 / 2.4) - 0.055;
  });
}

function ratio(foreground: Array<number>, background: Array<number>): number {
  const luminance = (values: Array<number>): number =>
    values.reduce((sum, value, index) => {
      const linear = value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
      return sum + linear * [0.2126, 0.7152, 0.0722][index]!;
    }, 0);
  const a = luminance(foreground);
  const b = luminance(background);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

/** The lightness and chroma one class of the auto colour sets, such as `dark:bg`. */
function channels(utility: string): [number, number] {
  const found = AvatarAutoColorClass.split(' ').find((name) => name.startsWith(`${utility}-[oklch(`));
  const [, lightness, chroma] = /oklch\(([\d.]+)_([\d.]+)_var\(--avatar-hue\)\)/.exec(found ?? '') ?? [];
  expect(lightness, `no ${utility} class over --avatar-hue`).toBeDefined();
  return [Number(lightness), Number(chroma)];
}

describe('avatar auto colour contrast', () => {
  it('has one hue for each of the seventeen colours', () => {
    expect(new Set(AvatarHues).size).toBe(17);
  });

  it.each([
    ['light', 'bg', 'text'],
    ['dark', 'dark:bg', 'dark:text'],
  ])('holds the initials of every hue to 4.5:1 in %s mode', (_mode, background, foreground) => {
    const fill = channels(background);
    const ink = channels(foreground);
    for (const hue of AvatarHues) {
      expect(ratio(srgb(...ink, hue), srgb(...fill, hue)), `hue ${hue}`).toBeGreaterThanOrEqual(4.5);
    }
  });
});

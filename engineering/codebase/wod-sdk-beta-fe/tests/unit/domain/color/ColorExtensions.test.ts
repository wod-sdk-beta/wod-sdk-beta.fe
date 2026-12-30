import { describe, expect, it } from 'vitest';
import { ColorExtensions } from '@src/domain/color';

const red = { r: 255, g: 0, b: 0 };

describe('ColorExtensions hex text', () => {
  it('parses three, four, six and eight digits, the hash optional', () => {
    expect(ColorExtensions.parseHex('#f00')).toEqual({ ...red, a: 1 });
    expect(ColorExtensions.parseHex('f008')).toEqual({ ...red, a: 0x88 / 255 });
    expect(ColorExtensions.parseHex(' #A1B2C3 ')).toEqual({ r: 161, g: 178, b: 195, a: 1 });
    expect(ColorExtensions.parseHex('#a1b2c380')?.a).toBeCloseTo(128 / 255);
  });

  it('refuses any other text', () => {
    for (const text of ['', '#12', '#12345', '#1234567', 'red', '#ggg', '##fff', null, undefined])
      expect(ColorExtensions.parseHex(text), String(text)).toBeNull();
  });

  it('writes the alpha pair only for a color that is not opaque, unless told', () => {
    expect(ColorExtensions.formatHex(red)).toBe('#ff0000');
    expect(ColorExtensions.formatHex({ ...red, a: 0.5 })).toBe('#ff000080');
    expect(ColorExtensions.formatHex({ ...red, a: 0.5 }, { hasAlpha: false })).toBe('#ff0000');
    expect(ColorExtensions.formatHex(red, { hasAlpha: true })).toBe('#ff0000ff');
    expect(ColorExtensions.formatHex({ r: 300, g: -4, b: 0.6 })).toBe('#ff0001');
    expect(ColorExtensions.formatHex(null)).toBe('');
  });
});

describe('ColorExtensions conversions', () => {
  it('turns RGB into HSV and HSL and back', () => {
    const teal = { r: 0, g: 128, b: 128, a: 1 };
    const hsv = ColorExtensions.rgbToHsv(teal);
    const hsl = ColorExtensions.rgbToHsl(teal);
    expect([hsv.h, hsv.s, hsl.h, hsl.s]).toEqual([180, 1, 180, 1]);
    expect(hsv.v).toBeCloseTo(128 / 255);
    expect(hsl.l).toBeCloseTo(64 / 255);
    expect(ColorExtensions.hsvToRgb(hsv)).toEqual(teal);
    expect(ColorExtensions.hslToRgb(hsl)).toEqual(teal);
  });

  it('keeps a grey at hue zero with no saturation', () => {
    expect(ColorExtensions.rgbToHsv({ r: 0, g: 0, b: 0 })).toEqual({ h: 0, s: 0, v: 0, a: 1 });
    expect(ColorExtensions.rgbToHsl({ r: 255, g: 255, b: 255 })).toEqual({ h: 0, s: 0, l: 1, a: 1 });
  });

  it('gives back the hex it was given through HSV and HSL, with and without alpha', () => {
    const steps = [0, 1, 17, 64, 101, 127, 128, 200, 254, 255];
    const lost: Array<string> = [];
    for (const r of steps)
      for (const g of steps)
        for (const b of steps) {
          const hex = ColorExtensions.formatHex({ r, g, b, a: r / 255 }, { hasAlpha: true });
          const rgb = ColorExtensions.parseHex(hex)!;
          const viaHsv = ColorExtensions.hsvToHex(ColorExtensions.rgbToHsv(rgb), { hasAlpha: true });
          const viaHsl = ColorExtensions.formatHex(ColorExtensions.hslToRgb(ColorExtensions.rgbToHsl(rgb)), {
            hasAlpha: true,
          });
          if (viaHsv !== hex || viaHsl !== hex) lost.push(`${hex} ${viaHsv} ${viaHsl}`);
        }
    expect(lost).toEqual([]);
  });

  it('wraps a hue a hair below zero to one below 360, never to 360 itself', () => {
    expect(ColorExtensions.clampHue(-1e-20)).toBeLessThan(360);
    expect(Object.is(ColorExtensions.clampHue(-360), 0)).toBe(true);
  });

  it('wraps a hue past either end of the circle', () => {
    expect([360, -30, 725].map((hue) => ColorExtensions.clampHue(hue))).toEqual([0, 330, 5]);
    expect(ColorExtensions.hsvToHex({ h: 360, s: 1, v: 1 })).toBe('#ff0000');
    expect(ColorExtensions.parseColorToHsv('#00ff00')?.h).toBe(120);
    expect(ColorExtensions.parseColorToHsv('nope')).toBeNull();
  });
});

describe('ColorExtensions CSS text', () => {
  it('writes rgb and hsl, with the alpha form only while not opaque', () => {
    expect(ColorExtensions.formatRgbString(red)).toBe('rgb(255, 0, 0)');
    expect(ColorExtensions.formatRgbString({ ...red, a: 0.5 })).toBe('rgba(255, 0, 0, 0.50)');
    expect(ColorExtensions.formatHslString({ h: 360, s: 1, l: 0.5 })).toBe('hsl(0, 100%, 50%)');
    expect(ColorExtensions.formatHslString({ h: 120, s: 0.5, l: 0.25, a: 0.25 })).toBe('hsla(120, 50%, 25%, 0.25)');
  });
});

import { describe, expect, it } from 'vitest';
import * as styles from '@src/foundation/styles';
import { CssExtensions } from '@src/foundation/styles';

describe('CssExtensions.toCss', () => {
  it('appends px to a number and leaves a CSS string alone', () => {
    expect(CssExtensions.toCss(12)).toBe('12px');
    expect(CssExtensions.toCss('2rem')).toBe('2rem');
  });
});

describe('foundation/styles keeps no restyle resolver', () => {
  it('the CssExtensions namespace is toCss alone', () => {
    expect(Object.keys(CssExtensions)).toEqual(['toCss']);
  });

  it.each(['ColorExtensions', 'RadiusToken'])('does not export %s', (name) => {
    expect(name in styles).toBe(false);
  });

  it('keeps ColorTone and SizePreset', () => {
    expect(styles.ColorTone.Primary).toBe('primary');
    expect(styles.SizePreset.Xxl).toBe('2xl');
  });
});

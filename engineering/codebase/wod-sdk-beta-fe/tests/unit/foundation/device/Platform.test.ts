import { afterEach, describe, expect, it, vi } from 'vitest';
import { getPlatform, isApplePlatform, Platform } from '@src/foundation/device';

afterEach(() => vi.unstubAllGlobals());

describe('isApplePlatform', () => {
  it.each(['MacIntel', 'iPhone', 'iPad', 'iPod touch'])('reads %s as Apple', (hint) => {
    expect(isApplePlatform(hint)).toBe(true);
    expect(getPlatform(hint)).toBe(Platform.Apple);
  });

  it.each(['Win32', 'Linux x86_64', 'Android 15', ''])('reads "%s" as not Apple', (hint) => {
    expect(isApplePlatform(hint)).toBe(false);
  });

  it('prefers the client hints platform over navigator.platform', () => {
    vi.stubGlobal('navigator', { userAgentData: { platform: 'macOS' }, platform: 'Win32' });
    expect(isApplePlatform()).toBe(true);
  });

  it('is false without a navigator', () => {
    vi.stubGlobal('navigator', undefined);
    expect(isApplePlatform()).toBe(false);
  });
});

describe('getPlatform', () => {
  it.each([
    ['Windows', Platform.Windows],
    ['Win32', Platform.Windows],
    ['Android', Platform.Android],
    ['Mozilla/5.0 (Linux; Android 15; Pixel 9)', Platform.Android],
    ['Linux x86_64', Platform.Linux],
    ['Chrome OS', Platform.Linux],
    ['Chromium OS', Platform.Linux],
    ['Mozilla/5.0 (X11; CrOS x86_64 14541.0.0)', Platform.Linux],
    ['PlayStation', Platform.Unknown],
    ['', Platform.Unknown],
  ])('reads "%s" as %s', (hint, platform) => {
    expect(getPlatform(hint)).toBe(platform);
  });
});

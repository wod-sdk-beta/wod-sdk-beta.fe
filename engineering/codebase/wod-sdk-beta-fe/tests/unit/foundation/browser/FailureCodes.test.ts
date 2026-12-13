import { afterEach, describe, expect, it, vi } from 'vitest';
import { copyText } from '@src/foundation/clipboard';
import { getCurrentPosition } from '@src/foundation/geolocation';
import { enterFullscreen, lockOrientation, requestWakeLock } from '@src/foundation/screen';
import { share, ShareFailureCode } from '@src/foundation/share';

/*
 * FE1-15: clipboard, geolocation and share name a failure by `code` (as speech, media and commands do), and a user
 * cancel is `cancelled` everywhere. `unit` project (node): every platform object is a stub.
 */

afterEach(() => vi.unstubAllGlobals());

describe('capability failures carry a code', () => {
  it('share maps a dismissed sheet to code cancelled', async () => {
    vi.stubGlobal('navigator', {
      share: vi.fn().mockRejectedValue(Object.assign(new Error('closed'), { name: 'AbortError' })),
      canShare: () => true,
    });
    const result = await share({ text: 'x' });
    expect(result).toEqual({ ok: false, failure: { code: 'cancelled' } });
    expect(ShareFailureCode.Cancelled).toBe('cancelled');
  });

  it('clipboard denial carries code denied', async () => {
    const denied = Object.assign(new Error('blocked'), { name: 'NotAllowedError' });
    vi.stubGlobal('navigator', { clipboard: { writeText: vi.fn().mockRejectedValue(denied) } });
    expect(await copyText('x')).toEqual({ ok: false, failure: { code: 'denied', error: denied } });
  });

  it('geolocation denial carries code denied', async () => {
    vi.stubGlobal('navigator', {
      geolocation: {
        getCurrentPosition: (_ok: unknown, fail: (error: unknown) => void) => fail({ code: 1, message: 'denied' }),
        watchPosition: vi.fn(),
        clearWatch: vi.fn(),
      },
    });
    expect(await getCurrentPosition()).toEqual({ ok: false, failure: { code: 'denied' } });
  });

  it('fullscreen rejection with a gesture message carries code requires-gesture', async () => {
    vi.stubGlobal('document', {});
    const refused = new TypeError('Fullscreen request denied: requires transient activation');
    const element = { requestFullscreen: vi.fn().mockRejectedValue(refused) } as unknown as Element;
    expect(await enterFullscreen(element)).toEqual({
      ok: false,
      failure: { code: 'requires-gesture', error: refused },
    });
  });

  it('orientation lock without fullscreen carries code requires-fullscreen', async () => {
    const refused = Object.assign(new Error('The page needs to be fullscreen'), { name: 'SecurityError' });
    vi.stubGlobal('screen', { orientation: { lock: vi.fn().mockRejectedValue(refused) } });
    expect(await lockOrientation('landscape')).toEqual({
      ok: false,
      failure: { code: 'requires-fullscreen', error: refused },
    });
  });

  it('wake lock NotAllowedError carries code denied', async () => {
    const denied = Object.assign(new Error('hidden document'), { name: 'NotAllowedError' });
    vi.stubGlobal('navigator', { wakeLock: { request: vi.fn().mockRejectedValue(denied) } });
    expect(await requestWakeLock()).toEqual({ ok: false, failure: { code: 'denied', error: denied } });
  });
});

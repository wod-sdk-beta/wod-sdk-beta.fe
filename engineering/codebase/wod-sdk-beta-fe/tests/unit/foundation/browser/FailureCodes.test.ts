import { afterEach, describe, expect, it, vi } from 'vitest';
import { copyText } from '@src/foundation/clipboard';
import { getCurrentPosition } from '@src/foundation/geolocation';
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
});

import { effectScope } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { copyText, readText, useClipboardCopy } from '@src/foundation/clipboard';
import { share, shareOrCopy, useShare } from '@src/foundation/share';
import { enterFullscreen, requestWakeLock, lockOrientation } from '@src/foundation/screen';
import { getCurrentPosition, watchPosition } from '@src/foundation/geolocation';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((accept) => {
    resolve = accept;
  });
  return { promise, resolve };
}

describe('browser operation results', () => {
  it('reports unsupported capabilities without DOM globals', async () => {
    expect(await copyText('x')).toEqual({ ok: false, failure: { status: 'unsupported' } });
    expect(await readText()).toEqual({ ok: false, failure: { status: 'unsupported' } });
    expect(await share({ text: 'x' })).toEqual({ ok: false, failure: { status: 'unsupported' } });
    expect(await enterFullscreen()).toEqual({ ok: false, failure: { status: 'unsupported' } });
    expect(await requestWakeLock()).toEqual({ ok: false, failure: { status: 'unsupported' } });
    expect(await lockOrientation('portrait')).toEqual({ ok: false, failure: { status: 'unsupported' } });
    expect(await getCurrentPosition()).toEqual({ ok: false, failure: { status: 'unsupported' } });
  });

  it('keeps an empty clipboard read successful and classifies permission refusal', async () => {
    const denied = Object.assign(new Error('diagnostic only'), { name: 'NotAllowedError' });
    const reporter = vi.fn(() => {
      throw new Error('reporter failure');
    });
    vi.stubGlobal('navigator', {
      clipboard: { readText: vi.fn().mockResolvedValue(''), writeText: vi.fn().mockRejectedValue(denied) },
    });
    expect(await readText()).toEqual({ ok: true, value: '' });
    expect(await copyText('x', { onError: reporter })).toEqual({
      ok: false,
      failure: { status: 'denied', error: denied },
    });
    expect(reporter).toHaveBeenCalledOnce();
  });

  it('does not copy when the user dismisses sharing', async () => {
    const writeText = vi.fn();
    vi.stubGlobal('navigator', {
      share: vi.fn().mockRejectedValue(Object.assign(new Error('cancelled'), { name: 'AbortError' })),
      canShare: () => true,
      clipboard: { writeText },
    });
    expect(await shareOrCopy({ text: 'x' })).toEqual({ ok: false, failure: { status: 'dismissed' } });
    expect(writeText).not.toHaveBeenCalled();
  });

  it('copies when native sharing is unsupported', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal('navigator', { clipboard: { writeText } });
    expect(await shareOrCopy({ text: 'x' })).toEqual({ ok: true, value: 'copied' });
    expect(writeText).toHaveBeenCalledWith('x');
  });

  it('preserves reset while a clipboard operation is pending', async () => {
    const pending = deferred<void>();
    vi.stubGlobal('navigator', { clipboard: { writeText: () => pending.promise } });
    const scope = effectScope();
    const clipboard = scope.run(() => useClipboardCopy())!;
    try {
      const copy = clipboard.copy('x');
      clipboard.reset();
      pending.resolve();
      expect(await copy).toEqual({ ok: true, value: undefined });
      expect(clipboard.status.value).toBe('idle');
    } finally {
      scope.stop();
    }
  });

  it('keeps sharing pending until overlapping operations settle', async () => {
    const first = deferred<void>();
    const second = deferred<void>();
    vi.stubGlobal('navigator', {
      share: vi.fn().mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise),
    });
    const scope = effectScope();
    const sharing = scope.run(() => useShare())!;
    try {
      const old = sharing.share({ text: 'first' });
      const current = sharing.share({ text: 'second' });
      second.resolve();
      await current;
      expect(sharing.sharing.value).toBe(true);
      sharing.reset();
      first.resolve();
      await old;
      expect(sharing.result.value).toBeNull();
      expect(sharing.sharing.value).toBe(false);
    } finally {
      scope.stop();
    }
  });

  it('returns geolocation values and ignores watch events after disposal', async () => {
    const raw = {
      coords: {
        latitude: 41,
        longitude: 69,
        accuracy: 1,
        altitude: null,
        altitudeAccuracy: null,
        heading: null,
        speed: null,
      },
      timestamp: 10,
    };
    let emit!: (value: unknown) => void;
    const clearWatch = vi.fn();
    vi.stubGlobal('navigator', {
      geolocation: {
        getCurrentPosition: (success: (value: unknown) => void) => success(raw),
        watchPosition: (success: (value: unknown) => void) => {
          emit = success;
          return 7;
        },
        clearWatch,
      },
    });
    const position = await getCurrentPosition();
    expect(position.ok).toBe(true);
    if (position.ok) expect(position.value.latitude).toBe(41);
    const listener = vi.fn();
    const stop = watchPosition(listener);
    emit(raw);
    stop();
    emit(raw);
    expect(listener).toHaveBeenCalledOnce();
    expect(clearWatch).toHaveBeenCalledWith(7);
  });
});

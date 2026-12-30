import { effectScope } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { copyText, readText } from '@src/foundation/clipboard';
import { share, shareOrCopy, useShare } from '@src/foundation/share';
import { enterFullscreen, requestWakeLock, lockOrientation } from '@src/foundation/screen';
import { getCurrentPosition, useGeolocation, watchPosition } from '@src/foundation/geolocation';
import { deferred } from '../../../support/Async';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('browser operation results', () => {
  it('reports unsupported capabilities without DOM globals', async () => {
    expect(await copyText('x')).toEqual({ ok: false, failure: { code: 'unsupported' } });
    expect(await readText()).toEqual({ ok: false, failure: { code: 'unsupported' } });
    expect(await share({ text: 'x' })).toEqual({ ok: false, failure: { code: 'unsupported' } });
    expect(await enterFullscreen()).toEqual({ ok: false, failure: { code: 'unsupported' } });
    expect(await requestWakeLock()).toEqual({ ok: false, failure: { code: 'unsupported' } });
    expect(await lockOrientation('portrait')).toEqual({ ok: false, failure: { code: 'unsupported' } });
    expect(await getCurrentPosition()).toEqual({ ok: false, failure: { code: 'unsupported' } });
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
      failure: { code: 'denied', error: denied },
    });
    expect(reporter).toHaveBeenCalledOnce();
  });

  it('does not copy when the user cancels sharing', async () => {
    const writeText = vi.fn();
    vi.stubGlobal('navigator', {
      share: vi.fn().mockRejectedValue(Object.assign(new Error('cancelled'), { name: 'AbortError' })),
      canShare: () => true,
      clipboard: { writeText },
    });
    expect(await shareOrCopy({ text: 'x' })).toEqual({ ok: false, failure: { code: 'cancelled' } });
    expect(writeText).not.toHaveBeenCalled();
  });

  it('copies when native sharing is unsupported', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal('navigator', { clipboard: { writeText } });
    expect(await shareOrCopy({ text: 'x' })).toEqual({ ok: true, value: 'copied' });
    expect(writeText).toHaveBeenCalledWith('x');
  });

  it('reports a refused clipboard write as denied, never as copied', async () => {
    const refused = new DOMException('no', 'NotAllowedError');
    const onError = vi.fn();
    vi.stubGlobal('navigator', { clipboard: { writeText: vi.fn().mockRejectedValue(refused) } });
    expect(await shareOrCopy({ text: 'x' }, { onError })).toEqual({
      ok: false,
      failure: { code: 'denied', error: refused },
    });
    expect(onError).toHaveBeenCalledWith(refused);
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
      expect(sharing.isSharing.value).toBe(true);
      sharing.reset();
      first.resolve();
      await old;
      expect(sharing.result.value).toBeNull();
      expect(sharing.isSharing.value).toBe(false);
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

  it('hands the request tuning to the platform under its own names', () => {
    const getPosition = vi.fn();
    const watch = vi.fn();
    vi.stubGlobal('navigator', { geolocation: { getCurrentPosition: getPosition, watchPosition: watch } });

    void getCurrentPosition({ enableHighAccuracy: true, timeoutMs: 5_000, maximumAgeMs: 60_000 });
    watchPosition(vi.fn(), { timeoutMs: 1_000 });

    expect(getPosition.mock.calls[0]?.[2]).toEqual({ enableHighAccuracy: true, timeout: 5_000, maximumAge: 60_000 });
    expect(watch.mock.calls[0]?.[2]).toEqual({ timeout: 1_000 });
  });

  it('raises isLocating while a position request is in flight', async () => {
    let answer!: (value: unknown) => void;
    vi.stubGlobal('navigator', {
      geolocation: { getCurrentPosition: (success: (value: unknown) => void) => (answer = success) },
    });
    const scope = effectScope();
    const geolocation = scope.run(() => useGeolocation())!;
    try {
      expect(geolocation.isLocating.value).toBe(false);
      const request = geolocation.request();
      expect(geolocation.isLocating.value).toBe(true);
      await vi.waitFor(() => expect(answer).toBeDefined());
      answer({ coords: { latitude: 41, longitude: 69, accuracy: 1 }, timestamp: 10 });
      await request;
      expect(geolocation.isLocating.value).toBe(false);
    } finally {
      scope.stop();
    }
  });
});

import { describe, expect, it, vi } from 'vitest';
import { animate } from '@src/foundation/animation';

/** An element whose `animate` hands back an animation the test settles by hand. */
function animated() {
  const element = document.createElement('div');
  const events = new EventTarget();
  const run = { finish: vi.fn(), cancel: vi.fn(), pause: vi.fn(), play: vi.fn() };
  const start = vi.fn(() => Object.assign(events, run) as unknown as Animation);
  element.animate = start as unknown as typeof element.animate;
  return { element, start, run, fire: (type: string) => events.dispatchEvent(new Event(type)) };
}

describe('animate', () => {
  it.each(['finish', 'cancel', 'remove'])('settles `finished` on %s and leaves no style behind', async (type) => {
    const { element, start, fire } = animated();
    const handle = animate(element, { opacity: ['0', '1'] }, { durationMs: 100 });
    expect(start).toHaveBeenCalledOnce();
    fire(type);
    await expect(handle.finished).resolves.toBeUndefined();
    expect(element.getAttribute('style')).toBeNull();
  });

  it('hands its `durationMs` and `delayMs` to the platform', () => {
    const { element, start } = animated();
    animate(element, { opacity: ['0', '1'] }, { durationMs: 100, delayMs: 40 });
    expect(start).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ duration: 100, delay: 40 }));
  });

  it.each([
    ['under reduced motion', { isReducedMotion: true }],
    ['at duration 0', { durationMs: 0 }],
  ])('commits the last frame at once %s', async (_when, options) => {
    const { element, start } = animated();
    const handle = animate(element, [{ opacity: '0' }, { opacity: '1', offset: 1, easing: 'linear' }], options);
    expect(start).not.toHaveBeenCalled();
    expect(element.getAttribute('style')).toBe('opacity: 1;');
    await expect(handle.finished).resolves.toBeUndefined();
  });

  it('survives `finish()` on an endless run, which the platform refuses', () => {
    const { element, run } = animated();
    run.finish.mockImplementation(() => {
      throw new DOMException('endless', 'InvalidStateError');
    });
    expect(() => animate(element, { opacity: ['0', '1'] }, { iterations: Infinity }).finish()).not.toThrow();
  });

  it('hands a working handle back for a missing element', async () => {
    const handle = animate(null, { opacity: ['0', '1'] });
    handle.cancel();
    await expect(handle.finished).resolves.toBeUndefined();
  });
});
